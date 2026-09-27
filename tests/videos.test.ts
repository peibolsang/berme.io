import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { fetchVideos } from "../lib/videos";

const video = {
  url: "https://www.youtube.com/watch?v=filewF7L8Ro",
  title: "A video",
  publicationDate: "2026-09-27",
  description: "A description.",
  articleUrl: "https://berme.io/article",
};

afterEach(() => mock.restoreAll());

function mockFiles(contents: string[]) {
  const requests: string[] = [];
  mock.method(globalThis, "fetch", async (input: string) => {
    requests.push(input);
    if (input.endsWith("/contents/videos")) {
      return Response.json([
        ...contents.map((_, index) => ({
          type: "file", name: `${index}.json`, path: `videos/${index}.json`, sha: `${index}`,
        })),
        { type: "file", name: "README.md" },
        { type: "dir", name: "nested.json" },
      ]);
    }
    const index = Number(input.split("/").pop());
    return Response.json({
      encoding: "base64",
      content: Buffer.from(contents[index]).toString("base64"),
    });
  });
  return requests;
}

test("loads JSON blobs, ignores other entries, preserves Unicode, and sorts newest first", async () => {
  const requests = mockFiles([
    JSON.stringify({ ...video, publicationDate: "2026-01-01" }),
    JSON.stringify({ ...video, title: "Ingeniería — mañana" }),
  ]);
  const result = await fetchVideos();
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "Ingeniería — mañana");
  assert.deepEqual(result.map((item) => item.publicationDate), ["2026-09-27", "2026-01-01"]);
  assert.equal(requests.length, 3);
  assert.ok(requests[1].endsWith("/git/blobs/0"));
});

test("a missing directory yields an empty collection", async () => {
  mock.method(globalThis, "fetch", async () => new Response("Not found", { status: 404 }));
  assert.deepEqual(await fetchVideos(), []);
});

test("GitHub errors propagate instead of returning an empty collection", async () => {
  mock.method(globalThis, "fetch", async () => new Response("Unavailable", { status: 503 }));
  await assert.rejects(fetchVideos, /GitHub API error 503/);
});

test("malformed JSON identifies the source file", async () => {
  mockFiles(["{"]);
  await assert.rejects(fetchVideos, /Invalid video JSON: videos\/0.json/);
});

test("invalid dates, URLs, and missing fields fail the refresh", async () => {
  for (const invalid of [
    { ...video, publicationDate: "2026-02-30" },
    { ...video, url: "not a URL" },
    { ...video, url: "https://example.com/watch?v=filewF7L8Ro" },
    { ...video, articleUrl: "javascript:alert(1)" },
    { ...video, title: undefined },
  ]) {
    mock.restoreAll();
    mockFiles([JSON.stringify(video), JSON.stringify(invalid)]);
    await assert.rejects(fetchVideos, /Invalid video metadata in videos\/1.json/);
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { markdownDestination, prefersMarkdown } from "../lib/markdown-routing";
import { searchContent } from "../lib/content-search";
import { toMarkdownUrl } from "../lib/markdown-exports";
import type { ContentIndexItem } from "../lib/content-index";

test("negotiation respects explicit weights, specificity and browser defaults", () => {
  for (const accept of [null, "*/*", "text/*", "text/html, text/markdown;q=0",
    "text/markdown;q=.1, text/html", "text/markdown;q=0, */*", "application/json"]) {
    assert.equal(prefersMarkdown(accept), false, String(accept));
  }
  for (const accept of ["Text/Markdown; charset=utf-8", "text/markdown, */*",
    "text/html;q=0.1, text/markdown;q=0.9"]) {
    assert.equal(prefersMarkdown(accept), true, accept);
  }
});

test("Markdown aliases and negotiated routes resolve to the same handler", () => {
  for (const path of ["/", "/now", "/posts", "/views", "/talks", "/books",
    "/2026/09/10/some-post", "/views/my-view", "/conferences/talk",
    "/stories", "/stories/the-ferry-bell", "/about", "/graph", "/videos"]) {
    const target = markdownDestination(path);
    assert.ok(target, path);
    assert.equal(markdownDestination(toMarkdownUrl(path)), target, path);
    assert.ok(!target.includes(".md"));
  }
  for (const path of ["/a/b/c/d", "/api/content-markdown/now", "/sitemap.md",
    "/views/topic.md.md", "/stories/the-ferry-bell/share-cover.jpg"]) {
    assert.equal(markdownDestination(path), null);
  }
});

test("title matches outrank metadata and the search accepts separate terms and accents", () => {
  const item: ContentIndexItem = {
    title: "The Ferry Bell", type: "story", id: "story:bell", labels: [], relatedLabels: [],
    htmlUrl: "/stories/bell", markdownUrl: "/stories/bell.md", summary: "Tomás",
  };
  const items = [{ ...item, title: "An essay", summary: "The ferry bell" }, item];
  assert.deepEqual(searchContent(items, "bell ferry", 1), [item]);
  assert.deepEqual(searchContent(items, "Tomas"), [item]);
  assert.deepEqual(searchContent(items, "unrelated"), []);
  assert.deepEqual(searchContent(items, "!"), []);
});

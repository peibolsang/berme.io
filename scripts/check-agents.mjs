import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000");
const local = ["127.0.0.1", "localhost"].includes(base.hostname);
const production = base.origin === "https://berme.io";
if (!local && !production && !(base.protocol === "https:" && base.hostname.endsWith(".vercel.app"))) {
  throw new Error("Expected localhost, berme.io or a Vercel deployment");
}

const md = "text/markdown";
async function get(path, accept = "*/*", status = 200) {
  const url = new URL(path, base);
  assert.equal(url.origin, base.origin);
  const headers = { accept };
  if (!local && !production && process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    headers["x-vercel-protection-bypass"] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }
  const response = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(30000) });
  const body = await response.text();
  assert.equal(response.status, status, `${url} (${accept}) returned ${response.status}`);
  const type = response.headers.get("content-type")?.split(";")[0];
  return { body, type, headers: response.headers };
}

const homepage = await get("/", "text/html");
assert.match(homepage.body, /name="agent:endpoint"/);
assert.match(homepage.body, /\.well-known\/search\?q=\{query\}/);
assert.match(homepage.headers.get("link") ?? "", /rel="api-catalog"/);
const catalog = await get("/.well-known/api-catalog");
assert.equal(catalog.type, "application/linkset+json");
const { linkset } = JSON.parse(catalog.body);
for (const path of ["/.well-known/search", "/sitemap.json"]) {
  const entry = linkset.find((item) => item.anchor === base.origin + path);
  assert.ok(entry, path);
  assert.match((await get(entry["service-doc"][0].href)).body, /search\?q=/);
}
const robots = (await get("/robots.txt")).body;
assert.match(robots, /ai-train=no/);
assert.match(robots, /ai-input=yes/);
await get("/.well-known/mcp/server-card.json", "*/*", 404);
await get("/views/missing-view-0000.md", md, 404);
await get("/.well-known/search?q=", md, 400);
assert.match((await get("/.well-known/search?q=zzzxxyynothing")).body, /No results/);
const search = await get("/.well-known/search?q=good%20agents", md);
assert.equal(search.type, md);
assert.match(search.body, /the-discipline-behind-good-agents/);
const ferry = await get("/.well-known/search?q=The%20Ferry%20Bell", md);
assert.match(ferry.body, /the-ferry-bell\.md/);
assert.match(ferry.body, /Original essay/);

const { skills } = JSON.parse((await get("/.well-known/agent-skills/index.json")).body);
assert.ok(skills.length);
for (const skill of skills) {
  const file = await get(skill.url, md);
  assert.equal(skill.digest, "sha256:" + createHash("sha256").update(file.body).digest("hex"));
}

const { items } = JSON.parse((await get("/sitemap.json")).body);
const xml = (await get("/sitemap.xml")).body;
const sitemap = (await get("/sitemap.md")).body;
assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]).sort(),
  items.map((item) => item.htmlUrl).sort());
for (const item of items) {
  assert.ok(sitemap.includes(item.markdownUrl), item.markdownUrl);
}
const sample = items.filter((item, index) => ["page", "story"].includes(item.type) ||
  index === items.findIndex((other) => other.type === item.type));
const targets = production && !process.argv.includes("--all") ? sample : items;

async function checkItem({ htmlUrl, markdownUrl }) {
  const negotiated = await get(htmlUrl, md);
  assert.equal(negotiated.type, md, htmlUrl);
  assert.match(negotiated.body, /^---\nagent:/);
  assert.match(negotiated.headers.get("vary") ?? "", /\baccept\b(?!-)/i, htmlUrl);
  for (const accept of ["*/*", md]) {
    const alias = await get(markdownUrl, accept);
    assert.equal(alias.type, md, markdownUrl);
    assert.ok(alias.body === negotiated.body, `Content differs at ${markdownUrl}`);
  }
  if (htmlUrl.endsWith("/the-ferry-bell")) {
    assert.match(negotiated.body, /Illustration —/);
    assert.match(negotiated.body, /borrowed a cart/);
  }
  const html = await get(htmlUrl, "text/html, text/markdown;q=0");
  assert.equal(html.type, "text/html", htmlUrl);
  // Next's standalone HTML renderer replaces Vary. The deployment appends Accept at the CDN.
  if (!local) assert.match(html.headers.get("vary") ?? "", /\baccept\b(?!-)/i, htmlUrl);
}
for (let i = 0; i < targets.length; i += 4) {
  await Promise.all(targets.slice(i, i + 4).map(checkItem));
}
console.log(`Verified ${targets.length} of ${items.length} URLs, ${skills.length} skills, discovery, search and sitemaps at ${base.origin}`);

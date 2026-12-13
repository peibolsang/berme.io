# Agent readiness audit for berme.io

13 December 2026 · [Production](https://berme.io/) · [Vercel deployment](https://vercel.com/pablo-bermejos-projects/berme-io/8omndhUPEc2Fpdnmny7SqNuRFKfP) · `main` at `d31eaa6`

**Fix the published Markdown links first.** An agent can follow the site's own instructions, request a listed Markdown URL and get a 404 for an article that exists. The homepage check misses this.

The goal assumed here is that an agent can discover public writing, find a relevant piece, retrieve it reliably and cite its canonical URL. Using that text to generate answers also depends on the publisher's content policy. The site has no apparent need for agent accounts or payments.

## Production baseline

I ran the two presets through [Is It Agent Ready?](https://isitagentready.com/)'s scan API, checked public responses on the verified Vercel domain and compared them with the Next.js routes. The latest ready production deployment matched the local commit. Uncommitted reader changes were outside the deployed baseline.

| Scanner preset | Result | Findings |
| --- | --- | --- |
| Content Site, 13:19 UTC | Level 5, Agent-Native | 5 passes, 3 failures. Missing useful Link relations, Search for Agents and DNS-AID. |
| All Checks, 13:20 UTC | Level 4, Agent-Integrated | 8 passes, 9 failures, 5 informational results across 22 enabled checks. The extra failures were API catalog, OAuth discovery, OAuth protected resource, Auth.md, ARD and Personal Agent Protocol. |

These are the scanner's reported levels. They are not percentages or guarantees of working integrations. The All Checks preset excluded A2A and AP2. Web Bot Auth and four commerce checks were informational. The scanner suggested Auth.md and an API catalog for the next level. Only the catalog fits the current product.

**Keep what works.** The scanner accepted [robots.txt](https://berme.io/robots.txt), the [XML sitemap](https://berme.io/sitemap.xml), wildcard crawler rules, Content Signals and homepage Markdown. It also found the MCP card, [three skills](https://berme.io/.well-known/agent-skills/index.json) and four browser WebMCP tools. I fetched all three skill files and verified their SHA-256 digests. Tool discovery does not verify execution. [llms.txt](https://berme.io/llms.txt), the [Markdown sitemap](https://berme.io/sitemap.md) and the [JSON index](https://berme.io/sitemap.json) are already available.

## Prioritized plan

### P0 · 1. Repair Markdown retrieval and negotiation

Production GETs returned the following results. Each sample came from a route family advertised by the site.

| URL | Canonical URL with Markdown requested | Explicit .md with default Accept | Explicit .md with Markdown requested |
| --- | --- | --- | --- |
| [Post](https://berme.io/2026/09/21/how-forward-deployed-engineering-turns-intelligence-into-lasting-value) | 200 Markdown | 200 Markdown | **404** |
| [View](https://berme.io/views/on-software-engineering-59) | 200 Markdown | 200 Markdown | **404** |
| [Talk](https://berme.io/conferences/invisible-design-decisions-that-enable-businesses-to-thrive) | 200 Markdown | 200 Markdown | **404** |

In `next.config.ts`, header-based slug rewrites run before the suffix-specific rules. They capture the literal `.md` as part of the slug. Make the rules mutually exclusive, resolve explicit aliases first and constrain the four-segment post matcher to dated paths. Preserve existing legacy redirects in `proxy.ts`.

The homepage also sent Markdown for `Accept: text/html, text/markdown;q=0`. Replace substring matching with [weighted Accept handling](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.4.2). Default to HTML for wildcard requests to canonical pages. Keep explicit Markdown URLs deterministic.

On Vercel, HTML for the homepage, a post and `/now` lacked `Accept` in `Vary`. The cached Markdown response for `/now` also lacked it. Preserve Next.js's existing variation fields and include `Accept` on both negotiated variants. Confirm this on the wire. The audit found inconsistent headers, with no observed cache mix-up.

**Done when** every published `markdownUrl` returns the same content as its negotiated canonical page with both default and Markdown requests. Unknown slugs still return 404. Alternating HTML and Markdown requests after a cache hit preserve the requested format.

### P0 · 2. Decide whether agents may use the writing in answers

`app/robots.txt/route.ts` currently publishes `search=yes, ai-input=no, ai-train=no`. [Content Signals](https://blog.cloudflare.com/content-signals-policy/) distinguishes search indexing from retrieval for generated answers. A conforming agent may index links and decline to use the article for an answer. The published research skill recommends summarization.

If cited AI answers are intended, approve `ai-input=yes` while keeping `ai-train=no` and `search=yes`. Otherwise retain the current signal and scope the research skill and documentation to discovery and linking. This is a publisher decision. No policy change is required to fix retrieval.

### P1 · 3. Stop advertising an unavailable MCP service

[The server card](https://berme.io/.well-known/mcp/server-card.json) explicitly says the transport is reserved. The scanner passes it anyway. [GET /mcp](https://berme.io/mcp) returned 501 and `app/mcp/route.ts` has no POST handler. Browser WebMCP is separate.

Withdraw `app/.well-known/mcp/server-card.json/route.ts` until a client needs remote MCP. Keep WebMCP and the skills available. The score may fall. If remote access becomes useful, reuse the search and retrieval functions below and verify initialization, tool listing, search and retrieval with an MCP client before republishing the card.

### P1 · 4. Make the catalog cover the site

The XML sitemap lists 82 unique URLs. The JSON index contains 67 items, all present in XML, covering 60 posts, 3 views and 4 talks. The other 15 are pages and sections, including all five illustrated stories. `components/WebMcpProvider.tsx` searches only that JSON index. The Markdown sitemap omits `/now` and `/graph`.

Extend `lib/content-index.ts` with story and page records, preserving existing IDs and versioning the schema for consumers. Use `lib/illustrated-stories.ts` to connect stories to their source essays. Generate the three inventories from shared records. Include canonical HTML links for citations and only advertise Markdown URLs that work.

The homepage, posts index, views index, books, talks and Now returned Markdown. About, Videos, Graph, Stories and [The Ferry Bell](https://berme.io/stories/the-ferry-bell) returned HTML when asked for Markdown. Add story text in reading order with descriptions of meaningful illustrations, then About and video summaries with companion links. For Graph, link to structured relationships if those cover the same information. Update `lib/markdown-exports.ts`, `app/llms.txt/route.ts` and `lib/agent-skills.ts` together.

**Done when** a search for “The Ferry Bell” returns the story, its readable text and a link to the original essay. Every public URL is represented or has a documented reason for exclusion.

### P1 · 5. Add search and advertise the public interfaces

1. Extract the browser search logic into a shared function. Improve exact substring matching with term matching and title weighting. Start with the existing data on Vercel. No external search service is needed for this inventory.
2. Implement `GET /.well-known/search?q=…` in the App Router. The scanner's `?q=about` probe returned 404. Return bounded Markdown results with a search-results heading, titles, excerpts and canonical links. Handle empty queries, no results and unavailable data distinctly. Use the same ranking in WebMCP.
3. Follow the [Search for Agents discovery format](https://developers.cloudflare.com/ai-search/how-to/search-for-agents/) in HTML metadata and Markdown front matter. Publish instructions in `/llms.txt`. Document only supported methods.
4. Publish an [RFC 9727 catalog](https://www.rfc-editor.org/rfc/rfc9727.html) at `/.well-known/api-catalog` as `application/linkset+json` describing public search and the content index. Add the following homepage response header alongside the existing sitemap link in `next.config.ts`. Check HTML and Markdown responses on Vercel.

   ```http
   Link: </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"
   ```

**Done when** a client starting from the homepage can discover search, find “good agents”, read the matching post and cite its HTML URL without downloading the whole catalog. Recheck that Link headers, API catalog and Search for Agents pass.

### P2 · 6. Keep the results correct after publishing

Add a small HTTP smoke check to the deployment workflow. On preview, test both variants, all advertised Markdown aliases, search, skill digests and catalog links. On production, repeat representative requests anonymously against `https://berme.io` and rerun both scanner presets. Keep the results with the deployed commit. Fail on broken retrieval or discovery promises, not on optional protocols.

Verify that an edit, publication or removal updates the indexes and search results. `app/api/revalidate/route.ts` already invalidates the aggregate sitemaps. Extend invalidation to any newly cached data, including video updates, and refresh the browser's cached index after failed requests. Test webhook behavior with fixtures or a preview.

### P3 · 7. Defer protocols without a consumer

DNS-AID failed. Revisit it at the authoritative DNS provider if a real service needs DNS discovery. Defer OAuth, protected-resource metadata and Auth.md until there is an account or protected API. Defer ARD, Personal Agent Protocol, A2A, bot authentication and commerce until matching capabilities exist.

## Reproduce the first failure

```sh
url='https://berme.io/2026/09/10/the-discipline-behind-good-agents'
curl -sS -D - -o /dev/null -H 'Accept: text/markdown' "$url"
curl -sS -D - -o /dev/null "$url.md"
curl -sS -D - -o /dev/null -H 'Accept: text/markdown' "$url.md"
```

At audit time the statuses were 200, 200 and 404. After the fix all three should return 200 with `Content-Type: text/markdown`.

## Release checks

The assessment above records the baseline before implementation. The release allows AI input for answers and retains the training opt-out. The remote MCP server card has been withdrawn. DNS-AID, identity and commerce remain deferred.

- Run `npm run test:agents` for the Node test runner with tsx. These fixtures cover weighted negotiation, routing and search ranking.
- Build and run the app with drafts disabled. Run `npm run check:agents -- http://127.0.0.1:3000` against the local production server. The script compares every published Markdown alias with its negotiated response, checks HTML, follows discovery links, verifies skill integrity and tests search.
- Run `npm run check:agents -- https://berme.io` to sample production or append `--all` for the complete inventory. Next.js 16.1 replaces the HTML Vary header during rendering, so the Vercel response transform and the deployed check cover this separately.
- The deployment workflow uses Node 22 and public, read-only requests. Protected previews require the project automation bypass secret in GitHub Actions as `VERCEL_AUTOMATION_BYPASS_SECRET`. Production is always checked anonymously. Scanner reports are attached to the workflow run under the deployment SHA. Optional protocol scores do not gate the release.
- The public indexes and search read the same tag-cached CMS data on every request. There is no separate search index to refresh. Signed issue events expire content tags, and default-branch pushes expire video metadata. Check publication, title changes and removal on a preview with CMS fixtures before changing invalidation logic.

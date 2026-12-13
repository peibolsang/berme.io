import { getBaseUrl } from "../../lib/site";

export async function GET() {
  const baseUrl = await getBaseUrl();
  const body = `# berme.io

> A personal site and technical blog by Pablo Bermejo, a product leader and technologist writing about enterprise software, product leadership, and software engineering.

## Core Resources
- [About me](${baseUrl}/about): Pablo’s background, interests, and an invitation to connect.
- [Posts](${baseUrl}/posts): Latest articles and writing.
- [Illustrated Stories](${baseUrl}/stories): Scroll through illustrated stories.
- [Views](${baseUrl}/views): Post view collections.
- [Books](${baseUrl}/books): Reading list and recommendations.
- [Videos](${baseUrl}/videos): Videos and companion articles.
- [Conferences](${baseUrl}/talks): Conference talks and seminar presentations.

## Reading and search
- [Search](${baseUrl}/.well-known/search?q=about) accepts GET with a URL-encoded q of 1–200 characters. It returns up to five Markdown results ranked by title and metadata. Empty or invalid terms return 400, no matches return 200 and a temporary outage returns 503.
- [API catalog](${baseUrl}/.well-known/api-catalog) lists public read-only endpoints. No authentication is needed.
- [Agent Skills](${baseUrl}/.well-known/agent-skills/index.json) describes site navigation and research.
- [Now](${baseUrl}/now) gives the author's current focus. [Graph](${baseUrl}/graph) connects posts and talks by topic.
- Request Accept: text/markdown on any indexed page or fetch its markdownUrl. Cite htmlUrl. Stories link to their originalArticle.
- GET /sitemap.json returns schemaVersion 2.0 with items of type post, view, conference, story and page. Each includes id, title, htmlUrl, markdownUrl and labels.
- You may use the writing to answer questions with citations. Model training is disallowed.

## Optional
- [RSS Feed](${baseUrl}/feed.xml): Syndicated posts feed.
- [Sitemap](${baseUrl}/sitemap.md): All site URLs in Markdown.
- [Structured Sitemap JSON](${baseUrl}/sitemap.json): Machine-readable content index with canonical and markdown URLs.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

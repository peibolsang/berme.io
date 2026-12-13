import { getContentIndex } from "@/lib/content-index";
import { searchContent } from "@/lib/content-search";
import { createMarkdownResponse } from "@/lib/markdown-exports";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length > 200 || !/[\p{L}\p{N}]/u.test(query)) {
    return new Response("Supply a search term of 1–200 characters in q.", { status: 400 });
  }

  try {
    const { items } = await getContentIndex();
    const results = searchContent(items, query);
    const heading = query.replace(/\s+/g, " ").replace(/[\\`*_[\]<>#()!|]/g, "\\$&");
    const body = results.map((item) => [
      `## [${item.title}](${item.htmlUrl})`,
      item.summary?.slice(0, 320),
      `[Read Markdown](${item.markdownUrl})`,
      item.originalArticle && `[Original essay](${item.originalArticle})`,
    ].filter(Boolean).join("\n\n")).join("\n\n");
    return createMarkdownResponse(`# Search results for: ${heading}\n\n${body || "No results found."}`, {
      includeDiscovery: false,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response("Content index unavailable", { status: 503 });
  }
}

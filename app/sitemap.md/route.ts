import { getContentIndex } from "../../lib/content-index";
import { createMarkdownResponse } from "../../lib/markdown-exports";

export async function GET() {
  const { items } = await getContentIndex();
  return createMarkdownResponse([
    "# Sitemap",
    "",
    "Cite the HTML URL. Use the Markdown link to read the content.",
    "",
    "| Title | Type | HTML | Markdown | Last modified |",
    "| --- | --- | --- | --- | --- |",
    ...items.map(({ title, type, htmlUrl, markdownUrl, updatedAt, publishedAt }) =>
      `| ${title.replace(/\|/g, "\\|")} | ${type} | ${htmlUrl} | ${markdownUrl} | ${updatedAt ?? publishedAt ?? ""} |`),
  ].join("\n"));
}

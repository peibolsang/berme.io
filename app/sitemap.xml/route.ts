import { getContentIndex } from "../../lib/content-index";

type SitemapEntry = {
  loc: string;
  lastmod?: string;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const renderEntry = (entry: SitemapEntry) => {
  const loc = escapeXml(entry.loc);
  const lastmod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
  return `<url><loc>${loc}</loc>${lastmod}</url>`;
};

export async function GET() {
  const { items } = await getContentIndex();
  const entries = items.map((item) => ({
    loc: item.htmlUrl,
    lastmod: item.updatedAt ?? item.publishedAt,
  }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(renderEntry).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

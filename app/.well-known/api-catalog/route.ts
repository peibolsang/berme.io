import { getBaseUrl } from "@/lib/site";

export async function GET() {
  const baseUrl = await getBaseUrl();
  return Response.json({
    linkset: ["/.well-known/search", "/sitemap.json"].map((path) => ({
      anchor: baseUrl + path,
      "service-doc": [{ href: baseUrl + "/llms.txt", type: "text/plain" }],
    })),
  }, { headers: { "Content-Type": "application/linkset+json" } });
}

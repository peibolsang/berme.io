import { getContentIndex } from "../../lib/content-index";

export async function GET() {
  // The underlying CMS reads are tag-cached. Avoid a second stale copy at the edge.
  return Response.json(await getContentIndex(), {
    headers: { "Cache-Control": "no-store" },
  });
}

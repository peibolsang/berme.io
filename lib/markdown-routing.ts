// Canonical pages prefer HTML on ties unless Markdown was the more specific request.
export function prefersMarkdown(accept: string | null) {
  const qualities = new Map<string, number>();
  for (const range of (accept ?? "").toLowerCase().split(",")) {
    const [type, ...parameters] = range.split(";").map((value) => value.trim());
    const q = parameters.find((value) => /^q\s*=/.test(value));
    const weight = q ? Number(q.split("=")[1]) : 1;
    qualities.set(type, weight >= 0 && weight <= 1 ? weight : 0);
  }
  const wildcard = qualities.get("text/*") ?? qualities.get("*/*") ?? 0;
  const html = qualities.get("text/html") ?? wildcard;
  const markdown = qualities.get("text/markdown") ?? wildcard;
  return markdown > html || (markdown > 0 && markdown === html &&
    qualities.has("text/markdown") && !qualities.has("text/html"));
}

export function markdownDestination(path: string) {
  const page = path === "/index.md" ? "/" : path.replace(/\.md$/, "");
  if (page === "/") return "/api/content-markdown/home";
  if (["/posts", "/views", "/books", "/talks"].includes(page)) {
    return "/api/content-markdown/home?view=" + (page === "/talks" ? "conferences" : page.slice(1));
  }
  if (page === "/now") return "/api/content-markdown/now";
  if (["/stories", "/about", "/videos", "/graph"].includes(page)) {
    return "/api/content-markdown/page" + page;
  }
  if (/^\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+$/.test(page)) {
    return "/api/content-markdown/post" + page;
  }
  const match = /^\/(views|conferences|stories)\/([a-z0-9-]+)$/.exec(page);
  if (!match) return null;
  const kind = match[1] === "stories" ? "story" : match[1].slice(0, -1);
  return `/api/content-markdown/${kind}/${match[2]}`;
}

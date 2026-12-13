import { markdownDestination, prefersMarkdown } from "./lib/markdown-routing";
import { NextRequest, NextResponse } from "next/server";

const legacyViews = new Map([
  ["posts", "/posts"],
  ["views", "/views"],
  ["books", "/books"],
  ["conferences", "/talks"],
  ["talks", "/talks"],
  ["about", "/about"],
  ["about-me", "/about"],
]);

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const destination = pathname === "/" && legacyViews.get(searchParams.get("view") ?? "");
  if (destination) {
    const url = request.nextUrl.clone();
    url.pathname = destination;
    url.searchParams.delete("view");
    return NextResponse.redirect(url, 308);
  }

  const target = markdownDestination(pathname);
  if (!target || !["GET", "HEAD"].includes(request.method)) return NextResponse.next();

  const explicit = pathname.endsWith(".md");
  const markdown = explicit || prefersMarkdown(request.headers.get("accept"));
  const response = markdown
    ? NextResponse.rewrite(new URL(target, request.url))
    : NextResponse.next();
  if (!explicit) response.headers.append("Vary", "Accept");
  return response;
}

export const config = {
  matcher: [
    "/",
    "/:page(index|posts|views|books|talks|now|about|stories|videos|graph){.md}?",
    "/:section(views|conferences|stories)/:slug",
    "/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug",
  ],
};

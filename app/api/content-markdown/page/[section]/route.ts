import { getCachedContentGraph } from "@/lib/content-graph";
import { illustratedStories } from "@/lib/illustrated-stories";
import { createMarkdownResponse } from "@/lib/markdown-exports";
import { getVideos } from "@/lib/videos";

const about = `# About Pablo Bermejo

Hi, I’m Pablo.

I’ve spent fifteen years leading platform products in vertical SaaS. That work has made me curious about what happens when new technology meets the people, habits, and constraints of a real team.

I study new technologies from first principles, connect ideas, and test them in practice. Software architecture leads me into organizational design, and AI sends me back to the economics of building products.

That’s what’s drawing me toward a more humanist view of technology. I want better tools to give us more room to exercise judgment, develop taste, and build the trust that lets people do good work together.

Writing helps me develop my own perspective. Here I [share what I’m learning](/posts) as the technology changes.

If you’re working through a technological change, I’d like to hear from you on [X](https://x.com/peibolsang) or [LinkedIn](https://www.linkedin.com/in/pablobermejo/).`;

export async function GET(_request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  switch (section) {
    case "about":
      return createMarkdownResponse(about);
    case "stories":
      return createMarkdownResponse([
        "# Illustrated stories",
        ...illustratedStories.map((story) =>
          `- [${story.title}](${story.href}) — ${story.subtitle}. [Original essay](${story.originalArticle})`),
      ].join("\n\n"));
    case "videos":
      return createMarkdownResponse([
        "# Videos",
        ...(await getVideos()).flatMap((video) => [
          `## [${video.title}](${video.url})`,
          video.publicationDate, video.description,
          `[Companion article](${video.articleUrl})`,
        ]),
      ].join("\n\n"));
    case "graph": {
      const { nodes } = await getCachedContentGraph();
      const topics = new Map<string, string[]>();
      for (const node of nodes) {
        for (const label of node.labels ?? []) {
          if (!topics.has(label)) topics.set(label, []);
          topics.get(label)?.push(`- [${node.title}](${node.url})`);
        }
      }
      return createMarkdownResponse([
        "# Posts and talks by shared topic",
        "[Structured content index](/sitemap.json)",
        ...Array.from(topics).sort(([a], [b]) => a.localeCompare(b))
          .map(([topic, links]) => `## ${topic}\n\n${links.join("\n")}`),
      ].join("\n\n"));
    }
    default:
      return new Response("Not found", { status: 404 });
  }
}

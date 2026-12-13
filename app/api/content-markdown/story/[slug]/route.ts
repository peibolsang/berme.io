import { illustratedStories } from "@/lib/illustrated-stories";
import { createMarkdownResponse } from "@/lib/markdown-exports";

type Scene = {
  caption: string;
  dateline?: string;
  text: string;
  body?: string;
  alt: string;
};

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = illustratedStories.find((item) => item.href === `/stories/${slug}`);
  if (!story) return new Response("Not found", { status: 404 });

  const scenes: readonly Scene[] = story.scenes;
  return createMarkdownResponse([
    `# ${story.title}`,
    `[Illustrated edition](${story.href}) · [Original essay](${story.originalArticle})`,
    ...scenes.flatMap((scene, index) => [
      index ? `## ${scene.caption}` : null,
      scene.dateline,
      index ? scene.text : null,
      scene.body,
      `*Illustration — ${scene.alt}*`,
    ]),
  ].filter(Boolean).join("\n\n"));
}

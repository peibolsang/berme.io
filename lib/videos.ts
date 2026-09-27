import { unstable_cache } from "next/cache";
import { z } from "zod";
import { config } from "./config";
import { fetchVideoFiles } from "./github";

const videoSchema = z.object({
  url: z.url().refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        ["www.youtube.com", "youtube.com"].includes(url.hostname) &&
        url.pathname === "/watch" &&
        /^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get("v") ?? "")
      );
    } catch {
      return false;
    }
  }, "Expected a YouTube watch URL with a video ID"),
  title: z.string().trim().min(1),
  publicationDate: z.iso.date(),
  description: z.string().trim().min(1),
  articleUrl: z.url().refine((value) => value.startsWith("https://"), {
    message: "Expected an HTTPS article URL",
  }),
});

export type Video = z.infer<typeof videoSchema>;

export const fetchVideos = async (): Promise<Video[]> => {
  const files = await fetchVideoFiles();
  const videos = files.map(({ path, data }) => {
    const result = videoSchema.safeParse(data);
    if (!result.success) {
      // Fail regeneration rather than replacing valid cached content with a partial list.
      throw new Error(`Invalid video metadata in ${path}: ${result.error.message}`);
    }
    return result.data;
  });
  return videos.sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));
};

export const getVideos = unstable_cache(
  fetchVideos,
  ["videos", config.github.owner, config.github.repo],
  { revalidate: config.revalidateSeconds, tags: ["videos"] },
);

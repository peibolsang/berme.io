import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Playfair_Display } from "next/font/google";
import { ArrowRightIcon } from "@radix-ui/react-icons";
import { ContentIndexShell } from "../../components/ContentIndexShell";
import { illustratedStories } from "../../lib/illustrated-stories";

const display = Playfair_Display({ subsets: ["latin"], weight: "600" });
const description = "Illustrated stories by Pablo Bermejo about technology and the people who work with it.";

export const metadata: Metadata = {
  title: "Illustrated Stories",
  description,
  alternates: { canonical: "/stories" },
  openGraph: { title: "Illustrated Stories | Pablo Bermejo", description, url: "/stories" },
};

export default function StoriesPage() {
  return (
    <ContentIndexShell activeView="stories">
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {illustratedStories.map((story, index) => (
          <li key={story.href} className="min-w-0">
            <Link
              href={story.href}
              prefetch={false}
              aria-label={story.title}
              className="group block overflow-hidden rounded-2xl border border-[var(--index-border)] bg-[var(--berme-color-content-band)]"
            >
              <div className="@container relative flex aspect-video items-center">
                <Image
                  src={story.cover}
                  alt=""
                  fill
                  unoptimized
                  placeholder="blur"
                  loading={index === 0 ? "eager" : "lazy"}
                  className="object-cover"
                />
                <h2 className={`${display.className} relative ml-[5.6%] w-[39%] text-[7cqw] leading-[1.02] font-semibold tracking-[-.045em] text-[#241e19]`}>
                  {story.title}
                </h2>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[var(--index-border)] p-4 text-sm text-[var(--index-body)]">
                <span className="underline-offset-4 group-hover:underline group-focus-visible:underline">{story.subtitle}</span>
                <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </ContentIndexShell>
  );
}

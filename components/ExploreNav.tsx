import Link from "next/link";
import styles from "./ExploreNav.module.css";

export type ContentView = "posts" | "views" | "books" | "conferences" | "videos";
export type ExploreView = ContentView | "stories" | "about";

const destinations: Array<{
  view: ExploreView;
  label: string;
  href: string;
}> = [
  { view: "posts", label: "Writing", href: "/posts" },
  { view: "stories", label: "Stories", href: "/stories" },
  { view: "books", label: "Books", href: "/books" },
  { view: "conferences", label: "Talks", href: "/talks" },
  { view: "videos", label: "Videos", href: "/videos" },
  { view: "about", label: "About me", href: "/about" },
];

export function ExploreNav({
  activeView,
  showPrompt = true,
}: {
  activeView?: ExploreView;
  showPrompt?: boolean;
}) {
  return (
    <section
      className={styles.bar}
      data-prompt={showPrompt}
      aria-label="Explore Pablo's work"
    >
      {showPrompt ? <p>Start anywhere. The paths connect.</p> : null}
      <nav>
        <Link href="/">
          <span className={styles.label}>Home</span>
          <span className={styles.arrow} aria-hidden="true">↗</span>
        </Link>
        {destinations.map((destination) => (
          <Link
            key={destination.view}
            href={destination.href}
            aria-current={activeView === destination.view ? "page" : undefined}
          >
            <span className={styles.label}>{destination.label}</span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

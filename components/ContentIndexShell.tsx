import type { ReactNode } from "react";
import Link from "next/link";
import { ExploreHeader, type ExploreView } from "./ExploreHeader";
import { HomeIdentity } from "./HomeIdentity";
import styles from "./ContentIndexShell.module.css";

const titles: Record<ExploreView, string> = {
  posts: "Writing",
  stories: "Illustrated Stories",
  views: "Views",
  books: "Books",
  videos: "Videos",
  conferences: "Talks",
  about: "About me",
};

export function ContentIndexShell({
  activeView,
  children,
}: {
  activeView: ExploreView;
  children: ReactNode;
}) {
  return (
    <div className={styles.page} id="content-index" data-view={activeView}>
      <ExploreHeader className={styles.header} activeView={activeView}>
        <HomeIdentity />
      </ExploreHeader>

      <main className={styles.main}>
        {activeView === "posts" ? (
          <Link href="/graph" className={styles.readingPaths}>
            <span>Explore reading paths</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
        <h1>{titles[activeView]}</h1>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}

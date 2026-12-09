import Link, { type LinkProps } from "next/link";
import type { ReactNode } from "react";
import styles from "./ExploreHeader.module.css";

export type ContentView = "posts" | "views" | "books" | "conferences" | "videos";
export type ExploreView = ContentView | "stories" | "about";

const exploreDestinations: Array<{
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

export function ExploreHeader({
  activeView,
  children,
  className,
  departTo,
}: {
  activeView?: ExploreView;
  children: ReactNode;
  className: string;
  departTo?: (href: string) => NonNullable<LinkProps["onNavigate"]>;
}) {
  return (
    <header className={`${styles.header} ${className}`}>
      {children}
      <nav className={styles.nav} aria-label="Main navigation">
        {exploreDestinations.map(({ view, href, label }) => (
          <Link
            key={view}
            href={href}
            onNavigate={departTo?.(href)}
            aria-current={activeView === view ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

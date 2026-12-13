import { ArrowLeftIcon } from "@radix-ui/react-icons";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./illustrated-story/reader.module.css";

export function ReaderMasthead({ article = false, children }: {
  article?: boolean;
  children?: ReactNode;
}) {
  const backHref = article ? "/posts" : "/stories";
  const backLabel = article ? "Back to writing" : "Illustrated stories";
  const navigationLabel = article ? "Article navigation" : "Story navigation";

  return (
    <header className={`${styles.masthead} ${article ? styles.articleMasthead : ""}`}>
      <nav className={styles.storyNav} aria-label={navigationLabel}>
        <Link href="/" className={styles.wordmark} aria-label="berme.io home">
          <Image src="/pblogo.png" width={34} height={34} alt="" />
          <span>berme.io</span>
        </Link>
        <Link href={backHref} className={styles.storiesLink}>
          <ArrowLeftIcon aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </nav>
      {children}
    </header>
  );
}

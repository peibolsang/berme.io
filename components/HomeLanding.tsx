import Image from "next/image";
import Link from "next/link";
import {
  FeaturedWritingStack,
  type FeaturedWriting,
} from "./FeaturedWritingStack";
import { ExploreNav } from "./ExploreNav";
import { HomeHeadline } from "./HomeHeadline";
import styles from "./HomeLanding.module.css";

const Mark = () => (
  <span className={styles.logoFrame} aria-hidden="true">
    <Image
      className={`${styles.logoImage} ${styles.logoLight}`}
      src="/pblogoblack.png"
      alt=""
      fill
      sizes="80px"
    />
    <Image
      className={`${styles.logoImage} ${styles.logoDark}`}
      src="/pblogo.png"
      alt=""
      fill
      sizes="80px"
    />
  </span>
);

const StudioLink = ({ className }: { className: string }) => (
  <Link className={`${styles.currentLink} ${className}`} href="/now">
    In the studio now <span aria-hidden="true">→</span>
  </Link>
);

export function HomeIdentity({ className = "" }: { className?: string }) {
  return (
    <Link
      className={`${styles.identity} ${className}`}
      href="/"
      aria-label="Pablo Bermejo, home"
    >
      <Mark />
      <span className={styles.name}>
        <span>Pablo</span>
        <span>Bermejo</span>
      </span>
    </Link>
  );
}

export function HomeLanding({ featuredPosts }: { featuredPosts: FeaturedWriting[] }) {
  return (
    <main className={styles.landing} id="landing-home">
      <header className={styles.header}>
        <HomeIdentity />
        <StudioLink className={styles.mobileCurrentLink} />
      </header>

      <section className={styles.hero}>
        <div className={styles.copy}>
          <p className={styles.kicker}>Product leader · writer · builder</p>
          <HomeHeadline />
          <p className={styles.lead}>
            I make sense of technological change in the software industry by
            starting from first principles, connecting ideas, and testing them in
            practice. Here I
            share what I learn and what it means for people building new software
            products.
          </p>
        </div>
        <div className={styles.featureColumn}>
          <StudioLink className={styles.desktopCurrentLink} />
          <FeaturedWritingStack entries={featuredPosts} />
        </div>
      </section>

      <ExploreNav />
    </main>
  );
}

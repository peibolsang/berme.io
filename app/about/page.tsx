import type { Metadata } from "next";
import Link from "next/link";
import { ContentIndexShell } from "../../components/ContentIndexShell";
import styles from "./page.module.css";

const description =
  "A letter from Pablo Bermejo on technology, people, and exploring agency as the software industry transitions to AI.";

export const metadata: Metadata = {
  title: "About me",
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About me | Pablo Bermejo",
    description,
    url: "/about",
    type: "website",
    images: [{ url: "/og-image.png", width: 638, height: 304 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "About me | Pablo Bermejo",
    description,
    images: ["/og-image.png"],
  },
};

export default function AboutPage() {
  return (
    <ContentIndexShell activeView="about">
      <article className={styles.letter} aria-label="A letter from Pablo">
        <p className={styles.greeting}>Hi, I’m Pablo.</p>

        <p>
          I make sense of technological change and explain what it means
          for people and the way we work. Fifteen years leading platform products
          in vertical SaaS have shaped how I approach those questions.
        </p>

        <p>
          Curiosity, rigor, and the pursuit of excellence guide my work. I study
          new technologies from first principles, connect ideas, and test them in
          practice. Software architecture leads me into organizational design, and
          AI sends me back to the economics of building products.
        </p>

        <p>
          Writing helps me develop my own perspective and explain it in my own words.
          Here I <Link href="/posts">share what I’m learning</Link> and the
          questions I’m still working through, looking for ideas that remain
          useful as the technology changes.
        </p>

        <p>
          If you’re facing a technological change and could use a thoughtful
          partner to work through its implications, write me on{" "}
          <a href="https://x.com/peibolsang">X</a> or{" "}
          <a href="https://www.linkedin.com/in/pablobermejo/">LinkedIn</a>
          . I’d like to hear what you’re trying to figure out.
        </p>
      </article>
    </ContentIndexShell>
  );
}

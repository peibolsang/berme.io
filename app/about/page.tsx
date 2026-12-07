import type { Metadata } from "next";
import Link from "next/link";
import { ContentIndexShell } from "../../components/ContentIndexShell";
import styles from "./page.module.css";

const description =
  "Pablo Bermejo on taking a humanist view of technological change in software and what it means for how we work together.";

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
          I’ve spent fifteen years leading platform products in vertical SaaS.
          That work has made me curious about what happens when new technology
          meets the people, habits, and constraints of a real team.
        </p>

        <p>
          I study new technologies from first principles, connect ideas, and
          test them in practice. Software architecture leads me into organizational
          design, and AI sends me back to the economics of building products.
        </p>

        <p>
          That’s what’s drawing me toward a more humanist view of technology.
          I want better tools to give us more room to exercise judgment, develop
          taste, and build the trust that lets people do good work together.
        </p>

        <p>
          Writing helps me develop my own perspective. Here I{" "}
          <Link href="/posts">share what I’m learning</Link> as the technology
          changes.
        </p>

        <p>
          If you’re working through a technological change, I’d like to hear
          from you on{" "}
          <a href="https://x.com/peibolsang">X</a> or{" "}
          <a href="https://www.linkedin.com/in/pablobermejo/">LinkedIn</a>.
        </p>
      </article>
    </ContentIndexShell>
  );
}

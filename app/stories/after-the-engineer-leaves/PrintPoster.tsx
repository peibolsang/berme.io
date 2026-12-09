import Image from "next/image";
import type { CSSProperties } from "react";
import { deskInset } from "./shared-desk";
import styles from "@/components/illustrated-story/reader.module.css";

export function PrintPoster({
  id,
  alt,
  cover,
}: {
  id: string;
  alt: string;
  cover: boolean;
}) {
  const base = `/illustrations/after-the-engineer-leaves/${id}`;
  return (
    <div
      className={styles.artwork}
      style={
        id === "effort" || id === "choice"
          ? ({ "--desk-inset": `${100 * deskInset}%` } as CSSProperties)
          : undefined
      }
    >
      <picture>
        <source
          media="(max-aspect-ratio: 1/1)"
          srcSet={`${base}-portrait.webp`}
        />
        <Image
          src={`${base}.webp`}
          alt={alt}
          fill
          sizes="100vw"
          unoptimized
          loading={cover ? "eager" : "lazy"}
          fetchPriority={cover ? "high" : undefined}
        />
      </picture>
    </div>
  );
}

"use client";

import Image from "next/image";
import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import reader from "@/components/illustrated-story/reader.module.css";
import { riverFilm } from "./river-film";
import { scenes } from "./scenes";
import styles from "./story.module.css";

export function RiverStory({ titleFont, article }: { titleFont: string; article: string }) {
  return (
    <IllustratedReader
      className={styles.river}
      fontClass={titleFont}
      originalArticle={article}
      essayLinkLabel="How to evaluate an agent"
      plates={scenes}
      film={riverFilm}
      date={{ iso: "2026-09-10", label: "September 2026" }}
      renderPoster={(scene, index) => (
        <>
          <div className={reader.artwork}>
            <Image
              src={scene.image}
              alt={scene.alt}
              fill
              unoptimized
              sizes="100vw"
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
              style={{ objectPosition: `${scene.focus[0]}% ${scene.focus[1]}%` }}
            />
          </div>
          <video
            className={styles.motionPrint}
            data-print-film={`/illustrations/the-weight-of-a-line/${scene.id}.mp4?edition=painted-hold&art=${encodeURIComponent(scene.image.src)}`}
            style={{ objectPosition: `${scene.focus[0]}% ${scene.focus[1]}%` }}
            muted
            playsInline
            loop
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
          />
        </>
      )}
    />
  );
}

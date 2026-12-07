"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import reader from "@/components/illustrated-story/reader.module.css";
import { riverFilm } from "./river-film";
import { scenes } from "./scenes";
import styles from "./story.module.css";
import { portraitFrames } from "./portrait-frames";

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
      renderPoster={(scene, index) => {
        const [left, top, width, height] = portraitFrames[scene.id];
        const framing = {
          "--scene-index": index,
          "--last-scene": scenes.length - 1,
          "--ink-left": `${-100 * left / width}%`,
          "--ink-top": `${-100 * top / height}%`,
          "--ink-width": `${100 * 768 / width}%`,
          "--ink-height": `${100 * 512 / height}%`,
          "--edge-paint": `url("/illustrations/the-weight-of-a-line/margins/${scene.id}.webp")`,
        } as CSSProperties;
        return (
          <div className={styles.illustration} style={framing}>
            <div className={styles.margins} aria-hidden="true" />
            <div className={styles.printWindow}>
              <div className={`${reader.artwork} ${styles.print}`}>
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
            </div>
          </div>
        );
      }}
    />
  );
}

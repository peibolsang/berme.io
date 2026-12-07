"use client";

import Image from "next/image";
import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import reader from "@/components/illustrated-story/reader.module.css";
import { scenes } from "./scenes";
import { solarFilm } from "./solar-film";
import styles from "./story.module.css";

export function SolarStory({ fontClass, article }: { fontClass: string; article: string }) {
  return (
    <IllustratedReader
      className={styles.book}
      fontClass={fontClass}
      plates={scenes}
      originalArticle={article}
      sourceLabel="Essay"
      essayLinkLabel="Read Own the Deterministic Core"
      date={{ iso: "2026-12-07", label: "December 2026" }}
      film={solarFilm}
      renderPoster={(scene, index) => {
        const movie = `/illustrations/a-spot-on-the-sun/${scene.art}`;
        return (
          <>
            <div className={reader.artwork}>
              <picture>
                <source media="(max-aspect-ratio: 1/1)" srcSet={scene.portrait.src} />
                <Image
                  src={scene.image}
                  alt={scene.alt}
                  fill
                  sizes="100vw"
                  unoptimized
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : undefined}
                />
              </picture>
            </div>
            <video
              className={styles.impression}
              data-print-film={`${movie}.mp4?v=2`}
              data-portrait-film={`${movie}-portrait.mp4?v=2`}
              muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1}
            />
          </>
        );
      }}
    />
  );
}

"use client";

import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import { PrintedPlate } from "@/components/illustrated-story/PrintedPlate";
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
          <PrintedPlate art={scene} cover={index === 0} movie={`${movie}.mp4?v=2`} portraitMovie={`${movie}-portrait.mp4?v=2`} />
        );
      }}
    />
  );
}

"use client";

import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import { PrintedPlate } from "@/components/illustrated-story/PrintedPlate";
import { createMatchedPrintFilm } from "@/components/illustrated-story/matchedPrintFilm";
import { matches } from "./matches";
import { scenes } from "./scenes";
import styles from "./story.module.css";

const film = createMatchedPrintFilm(scenes, matches);

export function PianoStory({ fontClass, article }: { fontClass: string; article: string }) {
  return (
    <IllustratedReader
      className={styles.book}
      fontClass={fontClass}
      plates={scenes}
      originalArticle={article}
      sourceLabel="Essay"
      date={{ iso: "2026-12-07", label: "December 2026" }}
      film={film}
      renderPoster={(scene, index) => {
        const movie = `/illustrations/the-other-end-of-the-room/${scene.id}`;
        return <PrintedPlate art={scene} cover={index === 0} movie={`${movie}.mp4`} portraitMovie={`${movie}-portrait.mp4`} />;
      }}
    />
  );
}

"use client";

import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import { PrintedPlate } from "@/components/illustrated-story/PrintedPlate";
import { brigadeFilm, portraitQuery } from "./brigade-film";
import { scenes } from "./scenes";
import styles from "./story.module.css";

export function BucketBrigadeStory({ fontClass, article }: { fontClass: string; article: string }) {
  return (
    <IllustratedReader
      className={styles.book}
      fontClass={fontClass}
      plates={scenes}
      originalArticle={article}
      film={brigadeFilm}
      date={{ iso: "2026-12-19", label: "December 2026" }}
      renderPoster={(scene) => {
        const path = `/illustrations/the-bucket-brigade/${scene.id}`;
        return (
          <div className={styles.print}>
            <PrintedPlate
              art={scene}
              cover={scene.id === "cover"}
              movie={`${path}.mp4`}
              portraitMovie={`${path}-portrait.mp4`}
              portraitQuery={portraitQuery}
            />
          </div>
        );
      }}
    />
  );
}

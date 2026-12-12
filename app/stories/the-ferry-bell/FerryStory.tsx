"use client";

import type { CSSProperties } from "react";
import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import { PrintedPlate } from "@/components/illustrated-story/PrintedPlate";
import { ferryFilm } from "./ferry-film";
import { printFocus } from "./shots";
import { printId, scenes } from "./scenes";
import styles from "./story.module.css";

export function FerryStory({ fontClass, article }: { fontClass: string; article: string }) {
  return (
    <IllustratedReader
      className={styles.book}
      fontClass={fontClass}
      plates={scenes}
      originalArticle={article}
      essayLinkLabel="The Infinite Product Manager"
      date={{ iso: "2026-12-12", label: "December 2026" }}
      film={ferryFilm}
      renderPoster={(scene, index) => {
        const id = printId(scene);
        const movie = `/illustrations/the-ferry-bell/${id}`;
        const [wideX, wideY] = printFocus(id, false);
        const [tallX, tallY] = printFocus(id, true);
        const focus = {
          "--wide": `${wideX * 100}% ${wideY * 100}%`,
          "--tall": `${tallX * 100}% ${tallY * 100}%`,
        } as CSSProperties;
        return (
          <div className={styles.print} style={focus}>
            <PrintedPlate
              art={scene}
              cover={index === 0}
              movie={`${movie}.mp4`}
              portraitMovie={`${movie}-portrait.mp4`}
            />
          </div>
        );
      }}
    />
  );
}

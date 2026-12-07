"use client";

import { IllustratedReader } from "@/components/illustrated-story/IllustratedReader";
import { plates, originalArticle } from "./essay";
import { connections, createProjection } from "./projection";
import { loadShot } from "./gestures";
import { PrintPoster } from "./PrintPoster";

const film = {
  connections,
  createProjection,
  loadShot: (index: number, portrait: boolean) => loadShot(plates[index].art, index, portrait),
};

export function IllustratedEssay({ fontClass }: { fontClass: string }) {
  return (
    <IllustratedReader
      fontClass={fontClass}
      originalArticle={originalArticle}
      date={{ iso: "2026-09-21", label: "September 2026" }}
      plates={plates}
      film={film}
      renderPoster={(plate, index) => <PrintPoster id={plate.art} alt={plate.alt} cover={index === 0} />}
    />
  );
}

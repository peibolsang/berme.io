"use client";

import { useEffect, useState } from "react";
import { scenes } from "./film";
import styles from "./studio-wall.module.css";

const headlineWords = ["work", "think", "build", "learn", "create"];

export function PaintedHeadline({ active, reduced }: { active: boolean; reduced: boolean }) {
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!active || reduced || paused) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(() => setTurn(n => n + 1), 3600);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [active, reduced, paused]);

  const current = reduced ? 0 : turn % headlineWords.length;
  const first = reduced || turn === 0;
  const previous = (current + headlineWords.length - 1) % headlineWords.length;
  const impressions = headlineWords.map((word, i) => {
    const stroke = i === current ? (first ? "set" : "enter") : !first && i === previous ? "leave" : undefined;
    // Both sides of the brush start a fresh pass when the roles exchange.
    return <span key={word + (stroke ?? "")} aria-hidden="true" className={styles.verb} data-stroke={stroke}>{word}.</span>;
  });
  const controlLabel = paused ? "Resume word rotation" : "Pause word rotation";
  return (
    <h1 aria-label={scenes[0].text}>
      Technology is changing{" "}
      <span className={styles.lastLine}>the way we{" "}
        {reduced ? <span className={styles.inkSlot}>{impressions}</span> : (
          <button type="button" className={styles.inkSlot} aria-label={controlLabel} title={controlLabel}
            onClick={() => setPaused(value => !value)}>
            {impressions}
          </button>
        )}
      </span>
    </h1>
  );
}

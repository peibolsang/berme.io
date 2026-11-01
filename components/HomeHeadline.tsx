"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./HomeLanding.module.css";

const WORDS = ["work", "think", "build", "learn", "create"];
const TIMING = { hold: 2400, deleting: 55, typing: 95, gap: 220 };
type Phase = "hold" | "deleting" | "typing" | "gap";

export function HomeHeadline() {
  const [frame, setFrame] = useState({
    text: WORDS[0],
    phase: "hold" as Phase,
  });
  const engine = useRef({ index: 0, length: WORDS[0].length, phase: "hold" as Phase });
  const heading = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = true;

    const schedule = () => {
      clearTimeout(timer);
      if (motion.matches || document.hidden || !visible) return;
      timer = setTimeout(tick, TIMING[engine.current.phase]);
    };

    const tick = () => {
      const state = engine.current;

      if (state.phase === "hold") {
        state.phase = "deleting";
        state.length -= 1;
      } else if (state.phase === "deleting") {
        state.length -= 1;
        if (state.length === 0) state.phase = "gap";
      } else if (state.phase === "gap") {
        state.index = (state.index + 1) % WORDS.length;
        state.length = 1;
        state.phase = "typing";
      } else {
        state.length += 1;
        if (state.length === WORDS[state.index].length) state.phase = "hold";
      }

      const word = WORDS[state.index];
      setFrame({ text: word.slice(0, state.length), phase: state.phase });
      schedule();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    if (heading.current) observer.observe(heading.current);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    schedule();

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div ref={heading}>
      <h1>
        <span className="sr-only">Technology is changing the way we work.</span>
        <span aria-hidden="true">
          Technology is changing the way we{" "}
          <span className={styles.headlineWord}>
            {WORDS.map((word) => (
              <span className={styles.headlineSizer} key={word}>
                {word}<span className={styles.headlineCursor} />
              </span>
            ))}
            <span className={styles.headlineStatic}>work</span>
            <span
              className={styles.headlineTyped}
              data-resting={frame.phase === "hold" || undefined}
            >
              {frame.text}
              <span className={styles.headlineCursor} />
            </span>
          </span>
        </span>
      </h1>
    </div>
  );
}

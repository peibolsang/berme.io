"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDownIcon, ArrowRightIcon, ArrowTopRightIcon, ArrowUpIcon, PauseIcon, PlayIcon } from "@radix-ui/react-icons";
import { useReaderFilm } from "./useReaderFilm";
import { originalArticle, plates } from "./essay";
import { PrintPoster } from "./PrintPoster";
import styles from "./essay.module.css";

const folio = (value: number) => String(value).padStart(2, "0");
const motionMedia = "(prefers-reduced-motion: reduce)";
function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(motionMedia);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function IllustratedEssay({ fontClass }: { fontClass: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const screenRef = useRef<HTMLCanvasElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPin, setCanPin] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => matchMedia(motionMedia).matches,
    () => true,
  );
  const { playing, togglePlayback } = useReaderFilm(sectionRef, screenRef, reducedMotion, canPin, setActiveIndex);
  const playbackLabel = playing ? "Pause auto-scroll" : "Play story with auto-scroll";

  useEffect(() => {
    const essay = sectionRef.current;
    if (!essay) return;
    const copies = Array.from(essay.querySelectorAll<HTMLElement>("[data-copy]"));

    // At large text sizes or in a short window, give every print its natural page height.
    const measure = () => {
      setCanPin(
        copies.every((copy) => {
          const { paddingTop, paddingBottom } = getComputedStyle(copy.parentElement!);
          return (
            copy.offsetHeight + parseFloat(paddingTop) + parseFloat(paddingBottom) <=
            document.documentElement.clientHeight
          );
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    copies.forEach((node) => observer.observe(node));
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [sectionRef]);

  const last = activeIndex === plates.length - 1;
  const advanceLabel = last ? "Back to cover" : activeIndex === 0 ? "Scroll to read" : "Continue";

  return (
    <main ref={sectionRef} className={`${styles.reader} ${fontClass}`} data-pinned={canPin}>
      <noscript>
        <style>{`.${styles.footer}, .${styles.motionControl} { display: none; }`}</style>
      </noscript>
      <header className={styles.masthead}>
        <Link href="/" className={styles.wordmark} aria-label="berme.io home">
          <Image src="/pblogo.png" width={34} height={34} alt="" />
          berme.io
        </Link>
        <div className={styles.tools}>
          <Link href={originalArticle} className={styles.source}>
            Read original <ArrowTopRightIcon aria-hidden="true" />
          </Link>
          <button
            type="button"
            className={styles.motionControl}
            onClick={togglePlayback}
            aria-label={playbackLabel}
            title={playbackLabel}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
        </div>
      </header>

      <canvas className={styles.film} ref={screenRef} aria-hidden="true" />
      {plates.map((plate, index) => (
        <section
          key={plate.id}
          id={plate.id}
          className={styles.sheet}
          data-current={index === activeIndex}
          data-kind={plate.kind}
          data-print={plate.art}
          aria-labelledby={`${plate.id}-title`}
          tabIndex={-1}
        >
          <div className={styles.frame}>
            <PrintPoster id={plate.art} alt={plate.alt} cover={index === 0} />
            <div className={styles.composition}>
              <div className={styles.copy} data-copy>
                {plate.kind === "cover" ? (
                  <h1 className={styles.title} id={`${plate.id}-title`}>
                    {plate.text}
                  </h1>
                ) : plate.kind === "quotation" ? (
                  <h2 className={styles.quote} id={`${plate.id}-title`}>
                    <q cite={originalArticle}>{plate.text}</q>
                  </h2>
                ) : (
                  <h2 className={styles.heading} id={`${plate.id}-title`}>
                    {plate.text}
                  </h2>
                )}
                {plate.body && <p className={styles.body}>{plate.body}</p>}
                {index === plates.length - 1 && (
                  <Link href={originalArticle} className={styles.fullEssay}>
                    Read the full essay <ArrowRightIcon aria-hidden="true" />
                  </Link>
                )}
                {plate.kind === "cover" && (
                  <div className={styles.byline}>
                    <span>Pablo Bermejo</span>
                    <time dateTime="2026-09-21">September 2026</time>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      <footer className={styles.footer}>
        <div className={styles.pagination}>
          <span className={styles.count} aria-hidden="true">
            {folio(activeIndex + 1)} <span>/ {folio(plates.length)}</span>
          </span>
          <nav aria-label="Scenes" className={styles.marks}>
            {plates.map((plate, index) => (
              <a
                key={plate.id}
                href={`#${plate.id}`}
                aria-label={`Scene ${index + 1}, ${plate.caption}`}
                aria-current={index === activeIndex ? "step" : undefined}
                title={plate.caption}
              />
            ))}
          </nav>
        </div>
        <a
          className={styles.advance}
          href={`#${plates[last ? 0 : activeIndex + 1].id}`}
          onClick={(event) => {
            if (reducedMotion || last || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const target = document.getElementById(plates[activeIndex + 1].id);
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
            target.scrollIntoView({ behavior: "smooth" });
            history.replaceState(null, "", `#${target.id}`);
          }}
        >
          {advanceLabel}
          {last ? <ArrowUpIcon aria-hidden="true" /> : <ArrowDownIcon aria-hidden="true" />}
        </a>
      </footer>
    </main>
  );
}

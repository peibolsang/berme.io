"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowTopRightIcon, ArrowUpIcon, PauseIcon, PlayIcon } from "@radix-ui/react-icons";
import { useReaderFilm, type FilmShot, type StoryFilm } from "./useReaderFilm";
import type { ReactNode } from "react";
import styles from "./reader.module.css";

const folio = (value: number) => String(value).padStart(2, "0");
const motionMedia = "(prefers-reduced-motion: reduce)";
function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(motionMedia);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

type ReaderPlate = {
  id: string;
  caption: string;
  dateline?: string;
  text: string;
  body?: string;
  art?: string;
  kind?: "cover" | "scene" | "quotation";
};

export function IllustratedReader<Plate extends ReaderPlate, Shot extends FilmShot>({
  fontClass, plates, originalArticle, date, film, renderPoster, className = "", essayLinkLabel = "Read the full essay", sourceLabel = "Read original",
}: {
  fontClass: string;
  className?: string;
  plates: readonly Plate[];
  originalArticle: string;
  essayLinkLabel?: string;
  sourceLabel?: string;
  date: { iso: string; label: string };
  film: StoryFilm<Shot>;
  renderPoster: (plate: Plate, index: number) => ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const screenRef = useRef<HTMLCanvasElement>(null);
  const alignedAnchor = useRef<{ section: HTMLElement; y: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPin, setCanPin] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => matchMedia(motionMedia).matches,
    () => true,
  );
  const { playing, togglePlayback, artPaused, toggleArt } = useReaderFilm(sectionRef, screenRef, reducedMotion, canPin, setActiveIndex, plates, film);
  const playbackLabel = canPin
    ? playing ? "Pause auto-scroll" : "Play story with auto-scroll"
    : playing ? "Pause scene animation" : "Play scene animation";
  const artLabel = artPaused ? "Resume art" : "Pause art";

  useEffect(() => {
    const essay = sectionRef.current;
    if (!essay) return;
    const copies = Array.from(essay.querySelectorAll<HTMLElement>("[data-copy]"));

    // At large text sizes or in a short window, give every print its natural page height.
    const measure = () => {
      const fits = copies.every((copy) => {
        const { paddingTop, paddingBottom } = getComputedStyle(copy.parentElement!);
        return copy.offsetHeight + parseFloat(paddingTop) + parseFloat(paddingBottom) <= document.documentElement.clientHeight;
      });
      if (essay.dataset.pinned !== String(fits) && location.hash) {
        // A fragment can land on the server-rendered page before the film adds its scroll distance.
        const section = document.getElementById(location.hash.slice(1));
        if (section?.matches("section[data-print]") && essay.contains(section) && Math.abs(section.getBoundingClientRect().top) < 2) {
          alignedAnchor.current = { section, y: window.scrollY };
        }
      }
      setCanPin(fits);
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

  useLayoutEffect(() => {
    const anchor = alignedAnchor.current;
    alignedAnchor.current = null;
    if (anchor && location.hash === "#" + anchor.section.id && Math.abs(window.scrollY - anchor.y) < 2) {
      anchor.section.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [canPin]);

  const last = activeIndex === plates.length - 1;
  const advanceLabel = last ? "Back to cover" : activeIndex === 0 ? "Scroll to read" : "Continue";

  return (
    <main ref={sectionRef} className={`${styles.reader} ${fontClass} ${className}`} data-pinned={canPin}>
      <noscript>
        <style>{`.${styles.footer}, .${styles.motionControl} { display: none; }`}</style>
      </noscript>
      <header className={styles.masthead}>
        <nav className={styles.storyNav} aria-label="Story navigation">
          <Link href="/" className={styles.wordmark} aria-label="berme.io home">
            <Image src="/pblogo.png" width={34} height={34} alt="" />
            <span>berme.io</span>
          </Link>
          <Link href="/stories" className={styles.storiesLink}>
            <ArrowLeftIcon aria-hidden="true" />
            <span>Illustrated stories</span>
          </Link>
        </nav>
        <div className={styles.tools}>
          <Link href={originalArticle} className={styles.source} title={sourceLabel}>
            <span className={styles.sourceLabel}>{sourceLabel}</span>
            <span className={styles.compactSource}>Essay</span>
            <ArrowTopRightIcon aria-hidden="true" />
          </Link>
          {film.nativeHolds && canPin && !reducedMotion && (
            <button type="button" className={styles.artControl} onClick={toggleArt} aria-label={artLabel} title={artLabel}>
              <span className={styles.artLabel}>{artLabel}</span>
              <span className={styles.compactArt} aria-hidden="true">
                {artPaused ? <PlayIcon /> : <PauseIcon />} Art
              </span>
            </button>
          )}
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
          data-kind={index === 0 ? "cover" : plate.kind ?? "scene"}
          data-print={plate.art ?? plate.id}
          aria-labelledby={`${plate.id}-title`}
          tabIndex={-1}
        >
          <div className={styles.frame}>
            {renderPoster(plate, index)}
            <div className={styles.composition}>
              <div className={styles.copy} data-copy>
                {plate.dateline && <span data-dateline>{plate.dateline}</span>}
                {index === 0 ? (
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
                {plate.body && plate.body.split("\n\n").map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className={styles.body}>{paragraph}</p>
                ))}
                {index === plates.length - 1 && (
                  <Link href={originalArticle} className={styles.fullEssay}>
                    {essayLinkLabel} <ArrowRightIcon aria-hidden="true" />
                  </Link>
                )}
                {index === 0 && (
                  <div className={styles.byline}>
                    <span>Pablo Bermejo</span>
                    <time dateTime={date.iso}>{date.label}</time>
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
          aria-label={advanceLabel}
          href={`#${plates[last ? 0 : activeIndex + 1].id}`}
          onClick={(event) => {
            if (event.defaultPrevented || reducedMotion || last || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const target = document.getElementById(plates[activeIndex + 1].id);
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
            target.scrollIntoView({ behavior: "smooth" });
            history.replaceState(null, "", `#${target.id}`);
          }}
        >
          <span>{advanceLabel}</span>
          {last ? <ArrowUpIcon aria-hidden="true" /> : <ArrowDownIcon aria-hidden="true" />}
        </a>
      </footer>
    </main>
  );
}

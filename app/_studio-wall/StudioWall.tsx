"use client";

import Link, { type LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import { GeistSerif } from "geist/font/serif/variable";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowDownIcon, ArrowRightIcon } from "@radix-ui/react-icons";
import { ExploreHeader } from "@/components/ExploreHeader";
import { HomeIdentity } from "@/components/HomeIdentity";
import { useReaderFilm } from "@/components/illustrated-story/useReaderFilm";
import { walkwayPositionX, film, prints, scenes } from "./film";
import { walkerAt } from "./walk";
import { doorwaySun } from "./registration";
import { skyWindows } from "./horizon";
import { navigateThroughSun } from "./sunNavigation";
import { PaintedHeadline } from "./PaintedHeadline";
import styles from "./studio-wall.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
const framing = {
  "--walkway-position-x": walkwayPositionX * 100 + "%",
  "--wide-sun-x": doorwaySun.wide[0] / 10 + "%", "--wide-sun-y": doorwaySun.wide[1] / 10 + "%",
  "--tall-sun-x": doorwaySun.tall[0] / 10 + "%", "--tall-sun-y": doorwaySun.tall[1] / 10 + "%",
} as CSSProperties;
const skyWindowsStyle = {
  "--wide-sky-window": skyWindows.wide,
  "--tall-sky-window": skyWindows.tall,
} as CSSProperties;

function subscribeMotion(notify: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function PaintedSky() {
  return (
    <div className={styles.skyMarks}>
      <div className={styles.nearSky}>
        <svg className={styles.birds} viewBox="0 0 280 80" focusable="false">
          <path opacity=".77" d="M75 45 Q81 46 86 52 L91 49 L99 48 L92 51 L87 55 L84 57 L85 54 Z" />
          <g transform="translate(144 18) rotate(-8)">
            <path opacity=".72" d="M14 9 Q20 2 26 2 L37 0 L27 5 Q21 5 17 10 Z" />
            <path d="M0 0 L9 3 L15 8 L19 7 L16 11 L10 15 L12 10 L8 7 Z" />
          </g>
        </svg>
      </div>
      <div className={styles.farSky}>
        <svg className={styles.birds} viewBox="0 0 98 59" focusable="false">
          <path opacity=".72" d="M31 25 Q36 25 40 29 L43 27 L50 18 Q48 26 43 29 L40 32 L38 33 L39 30 Z" />
        </svg>
      </div>
    </div>
  );
}

function PaintedFigures({ moving = false, scene = 0 }: { moving?: boolean; scene?: number }) {
  const [wideX, wideY] = walkerAt(false, scene);
  const [tallX, tallY] = walkerAt(true, scene);
  const feet = {
    "--wide-feet-x": wideX + "%", "--wide-feet-y": wideY + "%",
    "--tall-feet-x": tallX + "%", "--tall-feet-y": tallY + "%",
  } as CSSProperties;
  return (
    <div aria-hidden="true" data-walker={moving || undefined} style={feet}
      className={moving ? `${styles.marks} ${styles.movingMarks}` : styles.marks}>
      <div className={styles.printArea}>
        {(moving || scene !== 1) && <PaintedSky />}
        <div className={styles.skyWindow} style={skyWindowsStyle}>
          <div className={styles.sunPath}>
            <div className={styles.sun} data-painted-sun>
              <span className={styles.dayDisc} />
              <span className={styles.nightDisc} />
            </div>
          </div>
        </div>
        <div className={styles.figure}>
          <div className={styles.walkingFigure} />
        </div>
      </div>
    </div>
  );
}

export function StudioWall() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fits, setFits] = useState(false);
  const [active, setActive] = useState(0);
  const reduced = useSyncExternalStore(subscribeMotion, () => matchMedia(motionQuery).matches, () => true);
  const pinned = fits && !reduced;
  const router = useRouter();
  const departTo = (href: string): NonNullable<LinkProps["onNavigate"]> => event => {
    if (root.current && navigateThroughSun(root.current, () => router.push(href))) {
      event.preventDefault();
      router.prefetch(href);
    }
  };

  useEffect(() => {
    const wall = root.current;
    const header = wall?.querySelector("header");
    if (!wall || !header) return;
    // Let the saved edition settle before enabling the first sunset.
    const firstPaint = requestAnimationFrame(() => { wall.dataset.skyReady = "true"; });
    const copies = Array.from(wall.querySelectorAll<HTMLElement>("[data-copy]"));
    const sections = Array.from(wall.querySelectorAll<HTMLElement>("section[data-print]"));
    let offsets: number[] = [];
    const measure = () => {
      if (document.hidden) return;
      wall.style.setProperty("--mast", header.getBoundingClientRect().bottom + "px");
      // Keep a reader who followed a fragment on that print when the layout
      // switches between the scroll film and the full-height stills.
      const nextOffsets = sections.map(section => section.getBoundingClientRect().top + scrollY);
      const index = sections.findIndex(section => "#" + section.id === location.hash);
      if (index >= 0 && nextOffsets[index] !== offsets[index] && Math.abs(scrollY - offsets[index]) < 2) {
        sections[index].scrollIntoView({ behavior: "instant" });
      }
      offsets = nextOffsets;
      const height = document.documentElement.clientHeight;
      setFits(copies.every(copy => {
        const frame = getComputedStyle(copy.parentElement!);
        return copy.offsetHeight + parseFloat(frame.paddingTop) + parseFloat(frame.paddingBottom) <= height;
      }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(wall);
    observer.observe(header);
    copies.forEach(copy => observer.observe(copy));
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", measure);
    measure();
    return () => {
      cancelAnimationFrame(firstPaint);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", measure);
    };
  }, []);

  useReaderFilm(root, canvas, reduced, pinned, setActive, scenes, film);

  return (
    <main ref={root} className={`${styles.wall} ${GeistSerif.variable}`} data-studio-wall data-pinned={pinned} style={framing}>
      <ExploreHeader className={styles.header} departTo={departTo}>
        <a className={styles.skip} href="#selected-writing">Skip to the studio question</a>
        <HomeIdentity className={styles.homeIdentity} href="#studio" />
      </ExploreHeader>
      <canvas ref={canvas} className={styles.film} aria-hidden="true" />
      <PaintedFigures moving />
      {scenes.map(({ id, art, text, label, description }, i) => {
        const poster = {
          "--wide-light": `url("${prints.light[i].image.src}")`,
          "--wide-dark": `url("${prints.dark[i].image.src}")`,
          "--tall-light": `url("${prints.light[i].portrait.src}")`,
          "--tall-dark": `url("${prints.dark[i].portrait.src}")`,
        } as CSSProperties;
        return (
          <section key={id} id={id} className={styles.scene} data-print={art} data-current={active === i}
            tabIndex={-1} aria-label={label} aria-describedby={id + "-art"} style={poster}>
            <span id={id + "-art"} hidden>{description}</span>
            <div className={styles.frame} inert={pinned && active !== i}>
              <div className={styles.poster} aria-hidden="true"><PaintedFigures scene={i} /></div>
              <div className={styles.copy} data-copy>
                {i === 0 && (
                  <>
                    <PaintedHeadline active={active === 0} reduced={reduced} />
                    <span className={styles.scrollCue}>
                      Scroll to explore <ArrowDownIcon aria-hidden="true" />
                    </span>
                  </>
                )}
                {i === 1 && <p className={styles.lead}>{text}</p>}
                {i === 2 && (
                  <>
                    <h2 className={styles.lead}>{text}</h2>
                    <Link className={styles.studioLink} href="/stories" onNavigate={departTo("/stories")}>
                      Explore the stories{"\u00a0"}<ArrowRightIcon aria-hidden="true" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </main>
  );
}

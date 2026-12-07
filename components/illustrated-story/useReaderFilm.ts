"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { between, clamp } from "./progress";
import { mountPrintMovies } from "./printMovies";

export type FilmShot = { index: number; portrait: boolean };
type Viewport = { w: number; h: number };
export type StoryFilm<Shot extends FilmShot> = {
  connections: readonly string[];
  /** All movement in a held illustration comes from its native video. */
  nativeHolds?: boolean;
  /** Duration of an adjacent scene link's scroll through the match. */
  turnMs?: number;
  loadShot: (index: number, portrait: boolean) => Promise<Shot>;
  createProjection: (canvas: HTMLCanvasElement) => {
    maxSize: ArrayLike<number>;
    paint(view: Viewport, a: Shot, b: Shot, join: number, clock: number, ending: number, gesture: number): void;
    forget?(shot: Shot): void;
    dispose(): void;
  } | null;
};

const portraitQuery = "(max-aspect-ratio: 1/1)";
type Reader = RefObject<HTMLElement | null>;
type Captions = readonly { text: string; body?: string }[];
const transitionStart = 0.28;
const transitionMs = 3200;
const scrollStops = [0, transitionStart, .93, 1];
const turnStops = [0, .07, .94, 1];

// A reader who taps Continue has already read the hold. Spend the time on
// the moving print, in either direction, without jumping over any scroll positions.
function mapStops(position: number, from: number[], to: number[]) {
  const scene = Math.floor(position), local = position - scene;
  const i = local < from[1] ? 0 : local < from[2] ? 1 : 2;
  return scene + to[i] + (to[i + 1] - to[i]) * (local - from[i]) / (from[i + 1] - from[i]);
}

export function useReaderFilm<Shot extends FilmShot>(
  reader: Reader,
  canvas: RefObject<HTMLCanvasElement | null>,
  reducedMotion: boolean,
  pinned: boolean,
  select: (index: number) => void,
  plates: Captions,
  source: StoryFilm<Shot>,
) {
  const [playing, setPlaying] = useState(false);
  const [artPaused, setArtPaused] = useState(false);
  const pauseArt = useRef(false);
  const transport = useRef<ReturnType<typeof mountFilm> | null>(null);

  useEffect(() => {
    const root = reader.current,
      screen = canvas.current;
    if (!root || !screen) return;
    const film = mountFilm(root, screen, pinned, reducedMotion, select, setPlaying, plates, source, pauseArt);
    transport.current = film;
    return () => {
      transport.current = null;
      film.dispose();
    };
  }, [reader, canvas, pinned, reducedMotion, select, plates, source]);
  function toggleArt() {
    pauseArt.current = !pauseArt.current;
    setArtPaused(pauseArt.current);
    transport.current?.wake();
  }
  return { playing, togglePlayback: () => transport.current?.toggle(), artPaused, toggleArt };
}

function mountFilm<Shot extends FilmShot>(
  root: HTMLElement,
  screen: HTMLCanvasElement,
  pinned: boolean,
  reducedMotion: boolean,
  select: (index: number) => void,
  playbackChanged: (playing: boolean) => void,
  plates: Captions,
  { loadShot, createProjection, connections, nativeHolds, turnMs }: StoryFilm<Shot>,
  pauseArt: RefObject<boolean>,
) {
  const lastScene = plates.length - 1;
  const readingMs = plates.map(({ text, body }) =>
    Math.max(4000, 1000 + [text, body].filter(Boolean).join(" ").split(/\s+/).length * 300),
  );
  function visibleScene(position: number) {
    const scene = Math.floor(position);
    return Math.min(lastScene, scene + Number(position - scene > 0.61));
  }
  const sections = Array.from(root.querySelectorAll<HTMLElement>("section[data-print]"));
  const movies = mountPrintMovies(sections, wake);
  const ambientOnly = Boolean(movies && !pinned && !reducedMotion);
  if (ambientOnly) {
    root.dataset.ambient = "true";
    playbackChanged(true);
  }
  const media = matchMedia(portraitQuery);
  const loaded = new Map<string, Shot>();
  const pending = new Set<string>();
  const failed = new Set<string>();
  let projection: ReturnType<typeof createProjection> = null;
  let unavailable = false,
    lost = false,
    destroyed = false,
    ready = false;
  let playing = false;
  let turn: { start: number; end: number; elapsed: number; duration: number } | null = null;
  let frozen = false;
  // Keep fractional travel independently of the browser's rounded scroll pixels.
  let playhead = 0;
  let writtenY = NaN;
  let raf = 0,
    previous = 0,
    clock = 0,
    finalDwell = 0,
    active = -1;
  let position = NaN,
    target = 0,
    displayed = NaN;
  let offsets: number[] = [];
  let w = 0,
    h = 0;
  const copies = sections.map(() => -1);

  function wake() {
    if (!raf && !destroyed && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function key(index: number) {
    return index + (media.matches ? "/p" : "/w");
  }
  function fetchShot(index: number) {
    if (index < 0 || index >= plates.length) return;
    const id = key(index);
    if (loaded.has(id) || pending.has(id) || failed.has(id)) return;
    pending.add(id);
    loadShot(index, media.matches)
      .then((shot) => {
        if (!destroyed && key(index) === id && Math.abs(index - target) < 3.1) loaded.set(id, shot);
      })
      .catch(() => {
        failed.add(id);
      })
      .finally(() => {
        pending.delete(id);
        wake();
      });
  }

  function measureBuffer() {
    if (!projection) return;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      projection.maxSize[0] / w,
      projection.maxSize[1] / h,
    );
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (screen.width !== width) screen.width = width;
    if (screen.height !== height) screen.height = height;
  }
  function measurement() {
    offsets = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    w = screen.clientWidth || innerWidth;
    h = screen.clientHeight || innerHeight;
    measureBuffer();
    displayed = NaN;
    position = NaN;
    if (playing) seek(target);
    else track();
  }
  function track() {
    let i = 0;
    const y = scrollY;
    if ((playing || turn) && Math.abs(y - writtenY) <= 1) return;
    // A scroll event for the last painted frame can arrive after Pause.
    // Keep its exact progress instead of reading back rounded screen pixels.
    if (frozen && y === writtenY) {
      wake();
      return;
    }
    if (playing || turn) interrupt();
    if (y !== writtenY) writtenY = NaN;
    while (i + 1 < offsets.length && y >= offsets[i + 1] - 0.5) i++;
    const span = (offsets[i + 1] ?? offsets[i] + h) - offsets[i];
    target = Math.min(plates.length - 1, i + clamp((y - offsets[i]) / Math.max(1, span)));
    wake();
  }
  function seek(value: number) {
    const i = Math.floor(value);
    const span = (offsets[i + 1] ?? offsets[i]) - offsets[i];
    window.scrollTo({ top: offsets[i] + (value - i) * span, behavior: "instant" });
    writtenY = scrollY;
    target = value;
  }
  function halt(freeze: boolean) {
    if (!playing) return;
    playing = false;
    frozen = freeze;
    previous = 0;
    playbackChanged(false);
    wake();
  }
  function interrupt() {
    turn = null;
    halt(false);
  }
  function toggle() {
    if (ambientOnly) {
      frozen = !frozen;
      playbackChanged(!frozen);
      wake();
      return;
    }
    if (!pinned) return;
    if (playing) return halt(true);
    if (turn) { playhead = target; turn = null; }
    movies?.retryPlayback();
    track();
    if (target >= lastScene - 0.001) {
      playhead = 0;
      seek(0);
    } else if (Math.abs(scrollY - writtenY) > 1 || !Number.isFinite(writtenY)) {
      playhead = reducedMotion || unavailable || lost ? visibleScene(target) : target;
    }
    writtenY = scrollY;
    playing = true;
    frozen = false;
    previous = 0;
    playbackChanged(true);
    wake();
  }
  function advance(dt: number) {
    const i = Math.floor(playhead);
    const stills = reducedMotion || unavailable || lost;
    const next = Math.min(i + 1, lastScene);
    if (!stills && [i, next].some(index => !loaded.has(key(index)) && !failed.has(key(index)))) return;
    const local = playhead - i;
    const hold = readingMs[i];
    // Spend the first part of the scroll on the legible caption, then carry
    // the reader through the same transition they would scrub by hand.
    const elapsed = Math.min(dt, 250);
    const reading = Math.min(elapsed, hold * Math.max(0, 1 - local / transitionStart));
    const travel = elapsed - reading;
    playhead = Math.min(next, playhead + transitionStart * reading / hold + (1 - transitionStart) * travel / transitionMs);
    if (!stills || Math.floor(playhead) !== i || playhead === lastScene) {
      seek(stills ? Math.floor(playhead) : playhead);
    }
    if (playhead === lastScene) halt(false);
  }
  function filmReady(value: boolean) {
    if (ready === value) return;
    ready = value;
    root.dataset.film = String(value);
    if (!value) delete screen.dataset.connection;
  }
  function draw(now: number) {
    raf = 0;
    // A slow GPU can miss several refreshes. The breeze follows elapsed visible
    // time at every frame rate. Visibility and pause reset the time origin.
    const dt = previous ? now - previous : 0;
    previous = now;
    if (turn) {
      const { start, end, duration } = turn;
      fetchShot(end);
      const destination = key(end);
      if (failed.has(destination) || lost || unavailable) {
        playhead = end;
        seek(playhead);
        turn = null;
      } else if (loaded.has(destination)) {
        turn.elapsed += Math.min(dt, 120);
        const fraction = Math.min(1, turn.elapsed / duration);
        playhead = fraction === 1 ? end : mapStops(start + (end - start) * fraction, turnStops, scrollStops);
        seek(playhead);
        if (fraction === 1) turn = null;
        else wake();
      }
    }
    if (playing) {
      advance(dt);
      if (playing) wake();
    }
    const showPoster = !pinned || reducedMotion || unavailable || lost;
    if (!Number.isFinite(position) || playing || turn || showPoster || Math.abs(target - position) > 1.7) position = target;
    else position += (target - position) * (1 - Math.exp(-dt / 65));
    if (Math.abs(target - position) < 0.00015) position = target;
    const i = Math.floor(position),
      local = position - i,
      next = Math.min(i + 1, plates.length - 1);
    const selected = visibleScene(position);
    if (selected !== active) {
      active = selected;
      clock = 0; // Start the gesture as the reader arrives at its print.
      select(active);
    }
    if (position !== displayed) root.style.setProperty("--progress", String(position / (plates.length - 1)));
    const join = clamp((local - transitionStart) / 0.65);
    // Let a held shot keep moving through the time given to reading its words.
    // Register the original paper briefly on either side of the ink morph.
    const hold = join === 0 ? 1 - between(local, 0.25, transitionStart) : between(local, 0.93, 0.975);
    const animateArt = nativeHolds && pinned ? !pauseArt.current : !frozen;
    const presented = !reducedMotion && movies?.present(selected, showPoster ? 1 : hold, animateArt);
    if (showPoster) {
      filmReady(false);
      displayed = position;
      return;
    }
    if (!projection) {
      projection = createProjection(screen);
      if (!projection) {
        unavailable = true;
        if (movies) wake();
        return;
      }
      measureBuffer();
    }
    fetchShot(i);
    fetchShot(next);
    const a = loaded.get(key(i)),
      b = loaded.get(key(next));
    if (!a || (join > 0 && !b)) {
      // Hold the last presented frame while a neighbouring print decodes. A failed asset has a complete poster.
      if (failed.has(key(i)) || (join > 0 && failed.has(key(next)))) filmReady(false);
      if (position !== target) wake();
      return;
    }
    if (!frozen) clock += dt / 1000;
    if (active === next || (ready && position === target)) {
      fetchShot(next + 1);
      fetchShot(i - 1);
    }
    if (!frozen && position > plates.length - 1.08) finalDwell = Math.min(4.5, finalDwell + dt / 1000);
    if (position < plates.length - 1.5) finalDwell = 0;
    const farewell =
      between(finalDwell, 0.25, 4.2) * between(position, plates.length - 1.2, plates.length - 1);
    // Settle the loose detail back onto the print before its object changes scenes.
    const breezeStrength = join === 0 ? 1 - between(local, 0.18, 0.28) : between(local, 0.93, 1);
    // The full-screen movie has its own compositor clock. Keep rendering the
    // paper during a dissolve and when the browser declines native playback.
    if (!presented || hold < 1 || !ready || !Number.isFinite(displayed)) {
      projection.paint({ w, h }, a, b ?? a, join, clock, farewell, presented ? 0 : movies ? hold : breezeStrength);
    }
    if (displayed !== position || !ready) {
      for (let k = 0; k < sections.length; k++) {
        const opacity = k === i ? 1 - between(local, 0.3, 0.48) : k === next ? between(local, 0.71, 0.94) : 0;
        const quantized = Math.round(opacity * 1000) / 1000;
        if (copies[k] !== quantized) {
          copies[k] = quantized;
          sections[k].style.setProperty("--reading-opacity", String(quantized));
        }
      }
      const connection = join > 0 && join < 1 ? connections[i] : "";
      if (screen.dataset.connection !== connection) screen.dataset.connection = connection;
      for (const [id, shot] of loaded) {
        if (shot.portrait !== media.matches || Math.abs(shot.index - position) > 3) {
          projection.forget?.(shot);
          loaded.delete(id);
        }
      }
    }
    displayed = position;
    filmReady(true);
    if (position !== target || (!nativeHolds && animateArt && !(presented && hold === 1))) wake();
    else if (!playing && !turn) previous = 0;
  }
  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    filmReady(false);
    wake();
  }
  function contextRestored() {
    projection?.dispose();
    projection = null;
    lost = false;
    unavailable = false;
    displayed = NaN;
    wake();
  }
  function visibility() {
    previous = 0;
    if (document.hidden) {
      interrupt();
      movies?.suspend();
      cancelAnimationFrame(raf);
      raf = 0;
    } else wake();
  }
  function retry() {
    failed.clear();
    wake();
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === " " && event.target instanceof Element && event.target.closest("button")) return;
    if ([" ", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", "Escape"].includes(event.key)) interrupt();
  }
  function onLink(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link) return;
    interrupt();
    if (!turnMs || !pinned || reducedMotion || lost || unavailable || event.defaultPrevented ||
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute("href");
    const end = sections.findIndex(section => href === "#" + section.id);
    const distance = Math.abs(end - position);
    if (end < 0 || !Number.isFinite(distance) || distance > 1.01 || distance < .001) return;
    event.preventDefault();
    sections[end].focus({ preventScroll: true });
    if (href !== location.hash) {
      if (link.closest("nav")) history.pushState(null, "", href);
      else history.replaceState(null, "", href);
    }
    const start = mapStops(position, scrollStops, turnStops);
    playhead = position;
    fetchShot(end);
    turn = { start, end, duration: Math.max(100, Math.abs(end - start) * turnMs), elapsed: 0 };
    frozen = false;
    previous = 0;
    wake();
  }
  measurement();
  const dimensions = new ResizeObserver(measurement);
  dimensions.observe(root);
  screen.addEventListener("webglcontextlost", contextLost);
  screen.addEventListener("webglcontextrestored", contextRestored);
  media.addEventListener("change", measurement);
  window.addEventListener("resize", measurement);
  window.addEventListener("scroll", track, { passive: true });
  window.addEventListener("wheel", interrupt, { passive: true });
  window.addEventListener("touchmove", interrupt, { passive: true });
  window.addEventListener("keydown", onKey);
  root.addEventListener("click", onLink, Boolean(turnMs));
  window.addEventListener("pagehide", interrupt);
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", visibility);
  return {
    toggle,
    wake,
    dispose() {
      destroyed = true;
      interrupt();
      cancelAnimationFrame(raf);
      dimensions.disconnect();
      movies?.dispose();
      if (ambientOnly) {
        delete root.dataset.ambient;
        playbackChanged(false);
      }
      projection?.dispose();
      screen.removeEventListener("webglcontextlost", contextLost);
      screen.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("resize", measurement);
      window.removeEventListener("scroll", track);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchmove", interrupt);
      window.removeEventListener("keydown", onKey);
      root.removeEventListener("click", onLink, Boolean(turnMs));
      window.removeEventListener("pagehide", interrupt);
      window.removeEventListener("online", retry);
      media.removeEventListener("change", measurement);
      document.removeEventListener("visibilitychange", visibility);
      delete root.dataset.film;
      delete screen.dataset.connection;
    },
  };
}

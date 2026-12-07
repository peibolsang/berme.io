"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { plates } from "./essay";
import { between, clamp, loadShot, type Shot } from "./gestures";
import { connections, createProjection } from "./projection";

const portraitQuery = "(max-aspect-ratio: 1/1)";
type Reader = RefObject<HTMLElement | null>;
const lastScene = plates.length - 1;
const transitionStart = 0.28;
const transitionMs = 3200;
const readingMs = plates.map(({ text, body }) =>
  Math.max(4000, 1000 + [text, body].filter(Boolean).join(" ").split(/\s+/).length * 300),
);
function visibleScene(position: number) {
  const scene = Math.floor(position);
  return Math.min(lastScene, scene + Number(position - scene > 0.61));
}

export function useReaderFilm(
  reader: Reader,
  canvas: RefObject<HTMLCanvasElement | null>,
  reducedMotion: boolean,
  pinned: boolean,
  select: (index: number) => void,
) {
  const [playing, setPlaying] = useState(false);
  const transport = useRef<ReturnType<typeof mountFilm> | null>(null);

  useEffect(() => {
    const root = reader.current,
      screen = canvas.current;
    if (!root || !screen) return;
    const film = mountFilm(root, screen, pinned, reducedMotion, select, setPlaying);
    transport.current = film;
    return () => {
      transport.current = null;
      film.dispose();
    };
  }, [reader, canvas, pinned, reducedMotion, select]);
  return { playing, togglePlayback: () => transport.current?.toggle() };
}

function mountFilm(
  root: HTMLElement,
  screen: HTMLCanvasElement,
  pinned: boolean,
  reducedMotion: boolean,
  select: (index: number) => void,
  playbackChanged: (playing: boolean) => void,
) {
  const sections = Array.from(root.querySelectorAll<HTMLElement>("section[data-print]"));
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
    loadShot(plates[index].art, index, media.matches)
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
    if (playing && Math.abs(y - writtenY) <= 1) return;
    // A scroll event for the last painted frame can arrive after Pause.
    // Keep its exact progress instead of reading back rounded screen pixels.
    if (frozen && y === writtenY) {
      wake();
      return;
    }
    if (playing) interrupt();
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
    halt(false);
  }
  function toggle() {
    if (!pinned) return;
    if (playing) return halt(true);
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
    if (playing) {
      advance(dt);
      if (playing) wake();
    }
    const showPoster = !pinned || reducedMotion || unavailable || lost;
    if (!Number.isFinite(position) || playing || showPoster || Math.abs(target - position) > 1.7) position = target;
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
    if (showPoster) {
      filmReady(false);
      displayed = position;
      return;
    }
    if (!projection) {
      projection = createProjection(screen);
      if (!projection) {
        unavailable = true;
        return;
      }
      measureBuffer();
    }
    fetchShot(i);
    fetchShot(next);
    const a = loaded.get(key(i)),
      b = loaded.get(key(next));
    const join = clamp((local - transitionStart) / 0.65);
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
    projection.paint({ w, h }, a, b ?? a, join, clock, farewell, breezeStrength);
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
          projection.forget(shot);
          loaded.delete(id);
        }
      }
    }
    displayed = position;
    filmReady(true);
    if (!frozen || position !== target) wake();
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
    if (event.target instanceof Element && event.target.closest("a")) interrupt();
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
  root.addEventListener("click", onLink);
  window.addEventListener("pagehide", interrupt);
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", visibility);
  return {
    toggle,
    dispose() {
      destroyed = true;
      interrupt();
      cancelAnimationFrame(raf);
      dimensions.disconnect();
      projection?.dispose();
      screen.removeEventListener("webglcontextlost", contextLost);
      screen.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("resize", measurement);
      window.removeEventListener("scroll", track);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchmove", interrupt);
      window.removeEventListener("keydown", onKey);
      root.removeEventListener("click", onLink);
      window.removeEventListener("pagehide", interrupt);
      window.removeEventListener("online", retry);
      media.removeEventListener("change", measurement);
      document.removeEventListener("visibilitychange", visibility);
      delete root.dataset.film;
      delete screen.dataset.connection;
    },
  };
}

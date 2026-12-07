// Some illustrated stories have silent, camera-locked holds. The browser
// presents those frames natively while the reader handles the joins and text.
export function mountPrintMovies(sections: readonly HTMLElement[], wake: () => void) {
  const movies = sections.map((section) => section.querySelector<HTMLVideoElement>("video[data-print-film]"));
  if (!movies.some(Boolean)) return;
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");

  let current: HTMLVideoElement | null = null;
  let running = false;
  let opacity = -1;
  function playbackEvent(event: Event) {
    const movie = event.currentTarget as HTMLVideoElement;
    if (movie !== current) return;
    if (event.type === "playing") movie.dataset.presented = "true";
    else delete movie.dataset.presented;
    wake();
  }
  const events = ["playing", "waiting", "error"];
  for (const movie of movies) {
    for (const event of events) movie?.addEventListener(event, playbackEvent);
  }

  function stop() {
    current?.pause();
    current?.style.removeProperty("--hold-opacity");
    if (current) delete current.dataset.presented;
    current = null;
    running = false;
    opacity = -1;
  }
  return {
    present(index: number, strength: number, animate: boolean) {
      const movie = movies[index];
      if (!movie) return false;
      const src = (portrait.matches && movie.dataset.portraitFilm) || movie.dataset.printFilm;
      if (current !== movie || movie.getAttribute("src") !== src) {
        stop();
        current = movie;
        if (src && movie.getAttribute("src") !== src) movie.src = src;
        movie.currentTime = 0;
        // Keep the adjacent films available for a backward scroll.
        movies.forEach((previous, i) => {
          if (previous?.hasAttribute("src") && Math.abs(i - index) > 1) {
            previous.removeAttribute("src");
            previous.load();
          }
        });
      }
      if (animate !== running) {
        running = animate;
        if (animate) {
          movie.play().catch(() => {
            // The live print also works when inline video playback is denied.
            if (current === movie && movie.paused) delete movie.dataset.presented;
          });
        } else movie.pause();
      }
      if (opacity !== strength) {
        opacity = strength;
        movie.style.setProperty("--hold-opacity", String(strength));
      }
      return movie.dataset.presented === "true";
    },
    retryPlayback() {
      if (current?.paused) running = false;
    },
    suspend() {
      current?.pause();
      running = false;
    },
    dispose() {
      stop();
      for (const movie of movies) {
        for (const event of events) movie?.removeEventListener(event, playbackEvent);
      }
    },
  };
}

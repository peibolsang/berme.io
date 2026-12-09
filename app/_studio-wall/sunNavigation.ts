function visibleSun(wall: HTMLElement) {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  let closest: DOMRect | undefined;
  let distance = Infinity;
  for (const sun of wall.querySelectorAll<HTMLElement>("[data-painted-sun]")) {
    const rect = sun.getBoundingClientRect();
    if (!rect.width || getComputedStyle(sun).visibility !== "visible") continue;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    if (x < 0 || x > width || y < 0 || y > height) continue;
    // Two unpinned prints can share the viewport on a short screen.
    const fromMiddle = Math.abs(y - height / 2);
    if (fromMiddle < distance) {
      closest = rect;
      distance = fromMiddle;
    }
  }
  return closest;
}

export function navigateThroughSun(wall: HTMLElement, navigate: () => void) {
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!document.startViewTransition || motion.matches || document.hidden) return false;
  if (root.hasAttribute("data-studio-travel")) return true;

  const events = new AbortController();
  const options = { signal: events.signal };
  let transition: ViewTransition | undefined;
  let revealTimer = 0;
  root.dataset.studioTravel = "waiting";

  function clear() {
    if (events.signal.aborted) return;
    events.abort();
    window.clearTimeout(revealTimer);
    delete root.dataset.studioTravel;
    root.style.removeProperty("--studio-sun-origin");
    root.style.removeProperty("--studio-sun-pan");
    root.style.removeProperty("--studio-sun-framing");
    root.style.removeProperty("--studio-sun-scale");
  }
  function cancel() {
    transition?.skipTransition();
    clear();
  }
  window.addEventListener("popstate", cancel, options);
  window.addEventListener("pagehide", cancel, options);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") cancel();
  }, options);
  window.addEventListener("pointerdown", () => {
    if (root.dataset.studioTravel === "reveal" && wall.isConnected) cancel();
  }, options);
  motion.addEventListener("change", () => transition?.skipTransition(), options);

  function depart() {
    if (events.signal.aborted) return;
    if (!wall.isConnected) { clear(); return; }
    // A second theme click can reverse the sunset while the new disc is
    // below the roof. Measure once the final disc is in the sky.
    const sunset = wall.getAnimations().find(animation =>
      "transitionProperty" in animation && animation.transitionProperty === "--studio-night"
      && animation.playState === "running");
    if (sunset && !motion.matches && !document.hidden) {
      void sunset.finished.then(depart, depart);
      return;
    }
    const rect = visibleSun(wall);
    if (!rect || motion.matches || document.hidden) { clear(); navigate(); return; }
    const { clientWidth: width, clientHeight: height } = root;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    // At the end of the dolly the disc is centered and covers every corner.
    const scale = 1.08 * Math.hypot(width, height) / rect.width;
    // Keep the edge of the captured print outside the frame as the camera pans.
    const framing = Math.min(scale, Math.max(
      width / (2 * Math.min(x, width - x)),
      height / (2 * Math.min(y, height - y)),
    ));
    root.style.setProperty("--studio-sun-origin", `${x}px ${y}px`);
    root.style.setProperty("--studio-sun-pan", `${width / 2 - x}px ${height / 2 - y}px`);
    root.style.setProperty("--studio-sun-framing", String(framing));
    root.style.setProperty("--studio-sun-scale", String(scale / framing));
    root.dataset.studioTravel = "capture";
    transition = document.startViewTransition(() => {
      if (events.signal.aborted) return;
      root.dataset.studioTravel = "zoom";
      navigate();
    });
    void transition.ready.then(() => {
      if (events.signal.aborted) return;
      // Start developing the next page during the last part of the push.
      // CSS also waits for the App Router to replace the outgoing wall.
      revealTimer = window.setTimeout(() => { root.dataset.studioTravel = "reveal"; }, 455);
    }, () => {});
    void transition.finished.then(clear, clear);
  }

  depart();
  return true;
}

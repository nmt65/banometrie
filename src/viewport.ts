/** Keep Safari's changing browser bars out of the game's available height. */
export function initViewport(): void {
  let frame = 0;
  const sync = () => {
    frame = 0;
    const view = window.visualViewport;
    // Pinch zoom should magnify the page, rather than rebuild it at a smaller size.
    const ordinaryScale = !view || Math.abs(view.scale - 1) < 0.01;
    const width = ordinaryScale ? view?.width || innerWidth : innerWidth;
    const height = ordinaryScale ? view?.height || innerHeight : innerHeight;
    document.documentElement.style.setProperty('--app-width', `${Math.round(width)}px`);
    document.documentElement.style.setProperty('--app-height', `${Math.round(height)}px`);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
  sync();
  window.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', schedule, { passive: true });
  window.addEventListener('orientationchange', () => {
    schedule();
    // Safari can report the old landscape dimensions during the first frame.
    window.setTimeout(schedule, 150);
    window.setTimeout(schedule, 450);
  }, { passive: true });
}

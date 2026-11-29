import './ui-navigation.css';

/** One scroll hint for the active reading pane; never another action button. */
export function initUIHints(app: HTMLElement): void {
  let frame = 0;
  const update = () => {
    frame = 0;
    const dialog = app.querySelector<HTMLElement>('.dialog');
    if (!dialog) return;
    const pane = [...dialog.querySelectorAll<HTMLElement>('.dialog-content,.place-layout')]
      .find(element => /auto|scroll/.test(getComputedStyle(element).overflowY)
        && element.clientHeight > 0
        && element.scrollHeight > element.clientHeight + 8);
    const hasMore = !!pane && pane.scrollTop + pane.clientHeight < pane.scrollHeight - 8;
    dialog.classList.toggle('has-more-content', hasMore);
    if (pane && hasMore) {
      const parent = dialog.getBoundingClientRect();
      const rect = pane.getBoundingClientRect();
      const zoom = Number.parseFloat(getComputedStyle(dialog).zoom) || 1;
      dialog.style.setProperty('--scroll-hint-left', `${Math.max(0,(rect.left - parent.left) / zoom - dialog.clientLeft)}px`);
      dialog.style.setProperty('--scroll-hint-width', `${rect.width / zoom}px`);
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  new MutationObserver(schedule).observe(app, { childList: true, subtree: true, characterData: true });
  new ResizeObserver(schedule).observe(app);
  app.addEventListener('scroll', schedule, true);
  app.addEventListener('toggle', schedule, true);
  app.addEventListener('load', schedule, true);
  window.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  void document.fonts?.ready.then(schedule);

  let warmed = false;
  const warmImages: HTMLImageElement[] = [];
  const warmArt = (event: Event) => {
    if (warmed || !(event.target instanceof Element)
      || !event.target.closest('[data-action="create"],[data-action="begin"],[data-action="continue"],[data-action="confirm-new"]')) return;
    warmed = true;
    for (const path of ['./painted/interiors.png', './painted/npc-dialogue.png', './painted/bank-empty-v2.png']) {
      const image = new Image();
      image.decoding = 'async'; image.src = path;
      warmImages.push(image);
    }
  };
  app.addEventListener('click', warmArt, true);
  schedule();
}

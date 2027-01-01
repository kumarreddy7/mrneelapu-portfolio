/** True when the text and the world sit side by side. Keep in step with App.css. */
const SPLIT = '(min-width: 900px), (min-width: 560px) and (orientation: landscape)';

/**
 * Finds which stop is being read, and how far the reader is towards the next one.
 * A stop holds still while it is read. Travel happens around the boundary.
 */
export function createScrollView() {
  const wide = window.matchMedia(SPLIT);
  let spans = [];

  function measure() {
    spans = [...document.querySelectorAll('[data-stop]')].map((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { id: element.dataset.stop, top: top + window.scrollY, bottom: bottom + window.scrollY };
    });
  }

  function getView() {
    const split = wide.matches;
    const view = { stop: 'start', next: 'start', blend: 0, split };
    if (!spans.length) return view;
    const hidden = split ? 0 : document.querySelector('.world')?.getBoundingClientRect().bottom || 0;
    const line = window.scrollY + hidden + (window.innerHeight - hidden) * (split ? 0.5 : 0.4);
    const index = Math.max(0, spans.findIndex((span) => line < span.bottom));
    const current = line >= spans[spans.length - 1].bottom ? spans.length - 1 : index;
    const span = spans[current];
    const travel = Math.min(260, (span.bottom - span.top) * 0.4);
    view.stop = span.id;
    view.next = span.id;
    const fromTop = line - span.top;
    const toBottom = span.bottom - line;
    if (toBottom < travel && spans[current + 1]) {
      view.next = spans[current + 1].id;
      view.blend = 0.5 * (1 - toBottom / travel);
    } else if (fromTop < travel && spans[current - 1]) {
      view.stop = spans[current - 1].id;
      view.blend = 0.5 + 0.5 * Math.max(0, fromTop / travel);
    }
    return view;
  }

  return { measure, getView };
}

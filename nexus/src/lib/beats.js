/**
 * Textos que entram/saem em pontos exatos do progresso (data-in / data-out).
 * Fazem parte do timeline com scrub: também retrocedem ao rolar para cima.
 */
export function addBeats(tl, root, { fade = 0.025, travel = 50 } = {}) {
  root.querySelectorAll('[data-in]').forEach((el) => {
    const a = parseFloat(el.dataset.in);
    const b = parseFloat(el.dataset.out ?? '2');
    if (a > 0) {
      tl.fromTo(
        el,
        { autoAlpha: 0, y: travel, filter: 'blur(12px)' },
        { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: fade, ease: 'power2.out' },
        a
      );
    } else tl.set(el, { autoAlpha: 1 }, 0);
    if (b <= 1) tl.to(el, { autoAlpha: 0, y: -travel, filter: 'blur(12px)', duration: fade, ease: 'power2.in' }, b - fade);
  });
}

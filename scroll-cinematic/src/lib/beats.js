/**
 * "Beats" de texto: elementos com data-in / data-out (0..1) aparecem e somem
 * em pontos exatos do progresso do scroll. Como fazem parte de um timeline
 * com scrub, eles também retrocedem quando o usuário rola para cima.
 */
export function addBeats(tl, root, { fade = 0.06, travel = 60 } = {}) {
  root.querySelectorAll('[data-in]').forEach((el) => {
    const a = parseFloat(el.dataset.in);
    const b = parseFloat(el.dataset.out ?? '2');
    const hidden = { autoAlpha: 0, y: travel, filter: 'blur(14px)' };
    const shown = { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: fade, ease: 'power2.out' };

    if (a > 0) tl.fromTo(el, hidden, shown, a);
    else tl.set(el, { autoAlpha: 1 }, 0);

    if (b <= 1) {
      tl.to(el, { autoAlpha: 0, y: -travel, filter: 'blur(14px)', duration: fade, ease: 'power2.in' }, b - fade);
    }
  });
}

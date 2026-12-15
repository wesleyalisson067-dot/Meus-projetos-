import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

let lenis = null;

/**
 * Lenis suaviza a rolagem (roda do mouse / trackpad) e é sincronizado com o
 * ticker do GSAP: ScrollTrigger e Lenis atualizam no MESMO frame, então a
 * animação nunca fica um frame atrás do scroll.
 * Em telas de toque o scroll nativo é mantido (mais natural no celular).
 */
export function initSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);

  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    lenis = null;
  };
}

export const getLenis = () => lenis;

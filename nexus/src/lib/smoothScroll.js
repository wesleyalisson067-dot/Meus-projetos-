import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

let lenis = null;

/**
 * Lenis suaviza a roda do mouse/trackpad e roda no MESMO ticker do GSAP:
 * scroll, ScrollTrigger e render 3D acontecem no mesmo frame.
 * No toque (celular) o scroll nativo é mantido.
 */
export function initSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.85 });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    lenis = null;
  };
}

export function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

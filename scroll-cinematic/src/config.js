const BASE = import.meta.env.BASE_URL;

/**
 * Sequência de imagens da seção principal.
 * Para usar sua própria animação: exporte os frames do seu vídeo
 * (ex.: ffmpeg -i video.mp4 -vf fps=30 public/frames/desktop/%04d.webp)
 * e ajuste `count`.
 */
export const SEQUENCE = {
  count: 180,
  // conjunto 16:9 para telas largas, 9:16 para celulares em pé
  pickSet: () => (window.innerWidth / window.innerHeight < 0.85 ? 'mobile' : 'desktop'),
  src: (set, i) => `${BASE}frames/${set}/${String(i + 1).padStart(4, '0')}.webp`,
};

/** Vídeo usado na seção controlada via video.currentTime (codificado all-intra). */
export const SCRUB_VIDEO = `${BASE}video/macro.mp4`;

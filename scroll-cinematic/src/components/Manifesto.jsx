import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

const TEXT =
  'Cada partícula responde ao seu gesto. Role devagar e veja a luz tomar forma. Volte, e ela se desfaz. Nada aqui toca sozinho — você é quem dirige a cena.';

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [8, 0]);
  return (
    <motion.span className="manifesto__word" style={{ opacity, y }}>
      {children}
    </motion.span>
  );
}

/** Texto que "acende" palavra por palavra, de acordo com o scroll. */
export default function Manifesto() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = TEXT.split(' ');

  return (
    <section ref={ref} className="manifesto" id="manifesto">
      <p className="eyebrow">Manifesto</p>
      <p className="manifesto__text">
        {words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
            {w}
          </Word>
        ))}
      </p>
    </section>
  );
}

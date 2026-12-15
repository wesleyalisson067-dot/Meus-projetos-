import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

const FEATURES = [
  { n: '01', title: 'Controle total', text: 'A animação é uma função direta da posição do scroll. Sem autoplay, sem atalhos.', hue: 210 },
  { n: '02', title: 'Fluidez absoluta', text: 'Frames pré-decodificados e desenhados em canvas apenas quando mudam.', hue: 265 },
  { n: '03', title: 'Profundidade', text: 'Camadas em velocidades diferentes criam parallax real em qualquer tela.', hue: 30 },
];

function Card({ f, i }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const depth = [1, 1.7, 1.25][i];
  const y = useTransform(scrollYProgress, [0, 1], [90 * depth, -90 * depth]);
  const orbY = useTransform(scrollYProgress, [0, 1], [-140, 140]);
  const orbScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.6, 1.1, 0.7]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-4 + i * 2, 4 - i * 2]);

  return (
    <motion.article ref={ref} className="card" style={{ y, rotate, '--hue': f.hue }}>
      <motion.div className="card__orb" style={{ y: orbY, scale: orbScale }} aria-hidden />
      <span className="card__n">{f.n}</span>
      <h3 className="card__title">{f.title}</h3>
      <p className="card__text">{f.text}</p>
    </motion.article>
  );
}

export default function Features() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], ['8%', '-55%']);
  const x2 = useTransform(scrollYProgress, [0, 1], ['-50%', '5%']);

  return (
    <section ref={ref} className="features" id="recursos">
      <div className="features__marquee" aria-hidden>
        <motion.span style={{ x }}>LUZ · FORMA · ÓRBITA · LUZ · FORMA</motion.span>
        <motion.span style={{ x: x2 }} className="outline">
          ÓRBITA · NÚCLEO · ÓRBITA · NÚCLEO
        </motion.span>
      </div>

      <div className="features__head">
        <p className="eyebrow">Recursos</p>
        <h2 className="headline">
          Feita de luz.
          <br />
          <em>Movida por você.</em>
        </h2>
      </div>

      <div className="features__grid">
        {FEATURES.map((f, i) => (
          <Card key={f.n} f={f} i={i} />
        ))}
      </div>
    </section>
  );
}

import { motion, useScroll, useMotionValueEvent } from 'framer-motion';
import { useState } from 'react';

export default function Nav({ visible }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);

  // Esconde ao rolar para baixo, mostra ao rolar para cima.
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 200);
  });

  return (
    <motion.header
      className="nav"
      initial={{ y: -80, opacity: 0 }}
      animate={visible ? { y: hidden ? -80 : 0, opacity: 1 } : { y: -80, opacity: 0 }}
      transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <a href="#top" className="nav__logo">NOVA</a>
      <nav className="nav__links">
        <a href="#manifesto">Visão</a>
        <a href="#recursos">Recursos</a>
        <a href="#nucleo">Núcleo</a>
        <a href="#specs">Specs</a>
      </nav>
      <a href="#final" className="btn btn--small">Reservar</a>
    </motion.header>
  );
}

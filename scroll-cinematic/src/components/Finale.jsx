import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

export default function Finale({ image }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.35, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.6], [0, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [120, 0]);

  return (
    <section ref={ref} className="finale" id="final">
      <motion.img className="finale__img" src={image} alt="" style={{ scale, opacity }} />
      <motion.div className="finale__copy" style={{ y }}>
        <p className="eyebrow">Disponível em breve</p>
        <h2 className="display display--md">NOVA</h2>
        <p className="lede">Luz que você controla.</p>
        <div className="finale__ctas">
          <a className="btn" href="#top">Reservar agora</a>
          <a className="btn btn--ghost" href="#top">Ver de novo ↑</a>
        </div>
      </motion.div>
      <footer className="footer">
        <span>© {new Date().getFullYear()} NOVA. Experiência demonstrativa.</span>
        <span>React · GSAP ScrollTrigger · Framer Motion · Lenis</span>
      </footer>
    </section>
  );
}

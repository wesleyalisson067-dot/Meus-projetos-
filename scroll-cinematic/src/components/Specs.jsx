import { animate, motion, useInView } from 'framer-motion';
import { useEffect, useRef } from 'react';

const SPECS = [
  { value: 3200, label: 'partículas', suffix: '' },
  { value: 180, label: 'frames por sequência', suffix: '' },
  { value: 3, label: 'órbitas independentes', suffix: '' },
  { value: 60, label: 'quadros por segundo', suffix: 'fps' },
];

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-15% 0px' });
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => ref.current && (ref.current.textContent = Math.round(v).toLocaleString('pt-BR')),
    });
    return () => controls.stop();
  }, [inView, value]);
  return (
    <span className="spec__value">
      <span ref={ref}>0</span>
      {suffix && <small>{suffix}</small>}
    </span>
  );
}

export default function Specs() {
  return (
    <section className="specs" id="specs">
      <motion.div
        className="specs__head"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="eyebrow">Especificações</p>
        <h2 className="headline">
          Números que
          <br />
          <em>brilham.</em>
        </h2>
      </motion.div>
      <div className="specs__grid">
        {SPECS.map((s, i) => (
          <motion.div
            key={s.label}
            className="spec"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 0.9, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <Counter value={s.value} suffix={s.suffix} />
            <span className="spec__label">{s.label}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

import { AnimatePresence, motion } from 'framer-motion';

export default function Loader({ progress, done }) {
  const pct = Math.round(progress * 100);
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.7, 0, 0.2, 1] } }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Carregando a experiência"
        >
          <motion.div className="loader__brand" exit={{ y: -30, opacity: 0, filter: 'blur(10px)' }} transition={{ duration: 0.6 }}>
            NOVA
          </motion.div>
          <div className="loader__track">
            <div className="loader__bar" style={{ transform: `scaleX(${progress})` }} />
          </div>
          <div className="loader__pct">{String(pct).padStart(3, '0')}%</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

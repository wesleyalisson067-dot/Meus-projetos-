import { useEffect, useRef, useState } from 'react';
import { SCENES } from '../three/timeline';
import { scrollToY } from '../lib/smoothScroll';

/** Leva o scroll até o início (um pouco adiante) de uma cena. */
function goToScene(i) {
  const sec = document.getElementById('experience');
  if (!sec) return;
  const scrollable = sec.offsetHeight - window.innerHeight;
  const s = SCENES[i];
  const p = i === 0 ? 0 : s.start + (s.end - s.start) * 0.35;
  scrollToY(sec.offsetTop + scrollable * p);
}

export function Loader({ progress, done }) {
  return (
    <div className={`loader ${done ? 'is-done' : ''}`} aria-hidden={done}>
      <div className="loader__logo">NEXUS</div>
      <div className="loader__bar">
        <i style={{ transform: `scaleX(${progress})` }} />
      </div>
      <div className="loader__meta mono">
        <span>INICIALIZANDO SISTEMAS</span>
        <span>{String(Math.round(progress * 100)).padStart(3, '0')}%</span>
      </div>
    </div>
  );
}

export function Nav({ visible }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
  }, [open]);

  return (
    <>
      <header className={`nav ${visible ? 'is-visible' : ''}`}>
        <a href="#top" className="nav__logo" onClick={(e) => (e.preventDefault(), goToScene(0))}>
          NEXUS
        </a>
        <span className="nav__tag mono">THE FUTURE OF SPEED</span>
        <div className="nav__right">
          <a href="#reserve" className="nav__cta">
            Reservar
          </a>
          <button className={`burger ${open ? 'is-open' : ''}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <i />
            <i />
          </button>
        </div>
      </header>

      <nav className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <ol>
          {SCENES.map((s, i) => (
            <li key={s.id} style={{ transitionDelay: open ? `${0.05 * i + 0.1}s` : '0s' }}>
              <button
                onClick={() => {
                  setOpen(false);
                  goToScene(i);
                }}
              >
                <span className="mono">{s.id}</span>
                {s.name}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

/** Indicador de scroll: trilho com as 6 cenas + cena atual. */
export function SceneRail({ progressRef, visible }) {
  const fillRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    progressRef.current = (p) => {
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${p})`;
      let idx = SCENES.findIndex((s) => p < s.end);
      if (idx < 0) idx = SCENES.length - 1;
      setActive((a) => (a === idx ? a : idx));
    };
  }, [progressRef]);

  return (
    <aside className={`rail ${visible ? 'is-visible' : ''}`} aria-label="Cenas">
      <div className="rail__track">
        <i ref={fillRef} className="rail__fill" />
      </div>
      <ol className="rail__list">
        {SCENES.map((s, i) => (
          <li key={s.id} className={i === active ? 'is-active' : i < active ? 'is-past' : ''}>
            <button onClick={() => goToScene(i)} aria-label={s.name}>
              <span className="mono">{s.id}</span>
              <em>{s.name}</em>
            </button>
          </li>
        ))}
      </ol>
      <div className="rail__current mono">
        <b>{SCENES[active].id}</b> / 06 · {SCENES[active].name}
      </div>
    </aside>
  );
}

export function Outro() {
  return (
    <section className="outro" id="reserve">
      <div className="outro__grid">
        <div>
          <p className="kicker">Reserva de interesse</p>
          <h2 className="title">
            O futuro tem
            <br />
            <span className="red">lista de espera.</span>
          </h2>
        </div>
        <div className="outro__side">
          <p className="text">
            NEXUS é uma série limitada e numerada. Registre seu interesse e seja avisado quando a próxima etapa do projeto for apresentada.
          </p>
          <form className="outro__form" onSubmit={(e) => e.preventDefault()}>
            <input type="email" placeholder="seu@email.com" aria-label="E-mail" />
            <button type="submit">Registrar</button>
          </form>
        </div>
      </div>
      <footer className="footer mono">
        <span>NEXUS — THE FUTURE OF SPEED</span>
        <span>Conceito de design fictício · modelo 3D gerado em tempo real (Three.js)</span>
        <button onClick={() => goToScene(0)}>↑ Ver de novo</button>
      </footer>
    </section>
  );
}

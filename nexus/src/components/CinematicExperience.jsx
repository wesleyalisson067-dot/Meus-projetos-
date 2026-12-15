import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { addBeats } from '../lib/beats';
import { Experience } from '../three/Experience';
import { SCENES, carRotation } from '../three/timeline';

// Rótulos presos a pontos 3D do carro: [chave, texto, início, fim] (progresso)
const HOTSPOTS = [
  ['aero', 'Splitter dianteiro em carbono', 0.205, 0.275],
  ['carbon', 'Saias laterais em fibra de carbono', 0.31, 0.4],
  ['intake', 'Entrada de ar lateral', 0.36, 0.47],
  ['wheel', 'Rodas forjadas · pinças vermelhas', 0.4, 0.545],
  ['wing', 'Asa traseira de perfil ativo', 0.555, 0.63],
  ['motor', 'Tampa do motor com aletas', 0.575, 0.635],
];

const GAUGES = [
  ['Tração integral elétrica', 0.92],
  ['Aerodinâmica ativa', 0.84],
  ['Vetorização de torque', 0.96],
  ['Gestão térmica', 0.78],
];

const fadeWindow = (p, a, b, f = 0.012) => Math.min(Math.max((p - a) / f, 0), 1, Math.max((b - p) / f, 0));

/**
 * A experiência principal. Uma seção alta (1300vh) com um palco "sticky".
 * Um timeline GSAP com scrub: true converte o scroll em progresso p ∈ [0,1].
 * O mesmo p alimenta: a cena 3D (câmera, luzes, rotação), os textos, o HUD
 * e os rótulos. Nada anda sozinho: sem scroll, sem movimento.
 */
export default function CinematicExperience({ onReady, onProgress }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const hotRefs = useRef({});
  const degRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    let exp;
    try {
      exp = new Experience(canvasRef.current, {
        onFrame: (p, pts) => {
          // rótulos 3D: posição projetada + opacidade pela janela de progresso
          for (const [key, , a, b] of HOTSPOTS) {
            const el = hotRefs.current[key];
            const pt = pts[key];
            if (!el || !pt) continue;
            // some se o ponto estiver atrás da câmera ou perto da borda da tela
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const inside = pt.front && pt.x > 24 && pt.x < vw - Math.min(300, vw * 0.45) && pt.y > 90 && pt.y < vh - 40;
            const o = inside ? fadeWindow(p, a, b) : 0;
            el.style.opacity = o;
            el.style.visibility = o > 0.001 ? 'visible' : 'hidden';
            el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0)`;
          }
          if (degRef.current) {
            degRef.current.textContent = String(Math.round((carRotation(p) * 180) / Math.PI)).padStart(3, '0') + '°';
          }
        },
      });
    } catch (e) {
      console.error(e);
      setFailed(true);
      onReady?.();
      return;
    }
    window.__nexus = exp; // usado pelos testes automatizados

    // render sob demanda: o ticker só desenha se o progresso mudou
    const tick = () => exp.frame();
    gsap.ticker.add(tick);
    const ro = new ResizeObserver(() => exp.resize());
    ro.observe(canvasRef.current);

    const ctx = gsap.context(() => {
      const proxy = { p: 0 };
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => onProgress?.(self.progress),
        },
      });
      // progresso do scroll → cena 3D (linear, 1:1)
      tl.to(proxy, { p: 1, duration: 1, onUpdate: () => exp.setProgress(proxy.p) }, 0);

      // barras de cinema (letterbox): abrem na revelação, voltam no final
      tl.fromTo('.letterbox', { scaleY: 1 }, { scaleY: 0, duration: 0.14, ease: 'power1.inOut' }, 0.04);
      tl.to('.letterbox', { scaleY: 0.55, duration: 0.08, ease: 'power1.inOut' }, 0.88);

      // indicador "role" some ao começar
      tl.to('.scroll-cue', { autoAlpha: 0, y: 16, duration: 0.02 }, 0.005);

      // HUD de potência: barras enchem com o scroll (e esvaziam ao voltar)
      gsap.utils.toArray('.gauge__fill').forEach((el, i) => {
        tl.fromTo(el, { scaleX: 0 }, { scaleX: parseFloat(el.dataset.level), duration: 0.06, ease: 'power2.out' }, 0.5 + i * 0.012);
      });

      addBeats(tl, section);
    }, section);

    exp.warmup();
    onReady?.();

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      ro.disconnect();
      exp.dispose();
      delete window.__nexus;
    };
  }, []);

  return (
    <section ref={sectionRef} className="exp" id="experience" aria-label="Apresentação do NEXUS">
      <div className="exp__stage">
        <canvas ref={canvasRef} className="exp__canvas" />
        {failed && (
          <div className="exp__fallback">
            <p>Seu navegador não suporta WebGL. Ative a aceleração de hardware para ver o NEXUS em 3D.</p>
          </div>
        )}
        <div className="exp__vignette" aria-hidden />
        <div className="exp__grain" aria-hidden />
        <div className="letterbox letterbox--top" aria-hidden />
        <div className="letterbox letterbox--bottom" aria-hidden />

        {/* rótulos 3D */}
        <div className="hotspots" aria-hidden>
          {HOTSPOTS.map(([key, label]) => (
            <div key={key} ref={(el) => (hotRefs.current[key] = el)} className="hotspot">
              <i className="hotspot__dot" />
              <span className="hotspot__line" />
              <span className="hotspot__label">{label}</span>
            </div>
          ))}
        </div>

        <div className="copy">
          {/* 01 — THE AWAKENING */}
          <div className="beat beat--center" data-in="0.045" data-out="0.13">
            <p className="kicker">01 — The Awakening</p>
            <h1 className="logo-xl">NEXUS</h1>
            <p className="slogan">The future doesn’t wait.</p>
          </div>

          {/* 02 — THE REVELATION */}
          <div className="beat beat--left" data-in="0.165" data-out="0.27">
            <p className="kicker">02 — The Revelation</p>
            <h2 className="title">
              Agressivo
              <br />
              <span className="red">por natureza.</span>
            </h2>
            <p className="text">Cada superfície foi desenhada pelo vento. A dianteira corta o ar antes mesmo de se mover.</p>
          </div>

          {/* 03 — THE DESIGN */}
          <div className="beat beat--right" data-in="0.3" data-out="0.47">
            <p className="kicker">03 — The Design</p>
            <h2 className="title">
              Esculpido
              <br />
              <span className="red">pelo ar.</span>
            </h2>
            <p className="text">Curvas contínuas, entradas de ar profundas e fibra de carbono aparente. Forma e função na mesma linha.</p>
          </div>

          {/* 04 — THE POWER */}
          <div className="beat beat--left beat--hud" data-in="0.495" data-out="0.64">
            <p className="kicker">04 — The Power</p>
            <h2 className="title">
              Engenharia
              <br />
              <span className="red">sem concessões.</span>
            </h2>
            <div className="gauges">
              {GAUGES.map(([label, level]) => (
                <div key={label} className="gauge">
                  <div className="gauge__head">
                    <span>{label}</span>
                    <span className="mono">CONCEITO</span>
                  </div>
                  <div className="gauge__track">
                    <div className="gauge__fill" data-level={level} />
                  </div>
                </div>
              ))}
            </div>
            <p className="note">Projeto conceitual. Indicadores ilustrativos — o NEXUS não possui especificações técnicas reais.</p>
          </div>

          {/* 05 — THE MACHINE */}
          <div className="beat beat--right" data-in="0.66" data-out="0.84">
            <p className="kicker">05 — The Machine</p>
            <h2 className="title">
              360° de
              <br />
              <span className="red">pura intenção.</span>
            </h2>
            <p className="text">Nenhum ângulo foi esquecido. Gire a máquina com o seu scroll.</p>
            <div className="rotation mono">
              <span>ROTAÇÃO</span>
              <b ref={degRef}>000°</b>
            </div>
          </div>

          {/* 06 — THE FUTURE */}
          <div className="beat beat--center beat--final" data-in="0.885">
            <p className="kicker">06 — The Future</p>
            <h2 className="final">
              Not just a car.
              <br />
              <span className="red">A new era.</span>
            </h2>
          </div>
        </div>

        <div className="scroll-cue" aria-hidden>
          <span className="mono">SCROLL</span>
          <i />
        </div>
      </div>
    </section>
  );
}

export { SCENES };

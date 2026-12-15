import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { addBeats } from '../lib/beats';

/**
 * Seção principal: sequência de imagens desenhada em <canvas>, 100% controlada
 * pelo scroll.
 *
 * Como funciona:
 *  - A seção tem 600vh de altura; dentro dela, um palco "sticky" de 100vh fica
 *    preso na tela enquanto o usuário rola.
 *  - Um timeline GSAP com `scrub: true` mapeia o progresso do scroll (0 → 1)
 *    para o índice do frame (0 → count-1). Rolar para baixo avança, rolar para
 *    cima retrocede, parar de rolar congela exatamente no frame atual.
 *  - O canvas só é redesenhado quando o índice do frame muda.
 */
export default function HeroSequence({ images, count, ready }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const counterRef = useRef(null);
  const barRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    const state = { frame: 0 };
    let drawn = -1;

    // Se um frame ainda não estiver disponível, usa o carregado mais próximo.
    const frameAt = (i) => {
      const list = images.current;
      for (let d = 0; d < count; d++) {
        if (list[i - d]) return list[i - d];
        if (list[i + d]) return list[i + d];
      }
      return null;
    };

    const draw = (force = false) => {
      const i = Math.min(count - 1, Math.max(0, Math.round(state.frame)));
      if (i === drawn && !force) return;
      const img = frameAt(i);
      if (!img) return;
      drawn = i;

      // object-fit: cover dentro do canvas
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);

      if (counterRef.current) counterRef.current.textContent = String(i + 1).padStart(3, '0');
    };

    // Canvas nítido em telas retina, limitado a 2x por performance.
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth, clientHeight } = canvas;
      canvas.width = Math.round(clientWidth * dpr);
      canvas.height = Math.round(clientHeight * dpr);
      ctx.imageSmoothingQuality = 'high';
      draw(true);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const gctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true, // vínculo direto: sem autoplay, sem atraso artificial
          onUpdate: (self) => barRef.current && (barRef.current.style.transform = `scaleY(${self.progress})`),
        },
      });

      // 1) O coração: progresso do scroll -> frame
      tl.to(state, { frame: count - 1, duration: 1, onUpdate: draw }, 0);

      // 2) Câmera: leve zoom-out no começo e push-in no fim (profundidade)
      tl.fromTo(canvas, { scale: 1.18 }, { scale: 1, duration: 0.3 }, 0);
      tl.to(canvas, { scale: 1.06, duration: 0.2 }, 0.8);

      // 3) Indicador de "role" some logo no começo
      tl.to('.hero__cue', { autoAlpha: 0, y: 20, duration: 0.04 }, 0.01);

      // 4) Textos que entram e saem conforme o scroll
      addBeats(tl, section);
    }, section);

    return () => {
      ro.disconnect();
      gctx.revert();
    };
    // `ready` recria o vínculo depois que todos os frames foram decodificados
  }, [images, count, ready]);

  return (
    <section ref={sectionRef} className="hero" id="top" aria-label="Animação principal">
      <div className="hero__stage">
        <canvas ref={canvasRef} className="hero__canvas" />
        <div className="hero__grain" aria-hidden />

        <div className="hero__copy">
          <div className="beat beat--center" data-in="0" data-out="0.15">
            <p className="eyebrow">Apresentando</p>
            <h1 className="display">NOVA</h1>
            <p className="lede">Luz que você controla.</p>
          </div>

          <div className="beat beat--left" data-in="0.17" data-out="0.32">
            <p className="eyebrow">01 — Origem</p>
            <h2 className="headline">
              Da poeira estelar,
              <br />
              <em>nasce a forma.</em>
            </h2>
          </div>

          <div className="beat beat--right" data-in="0.38" data-out="0.53">
            <p className="eyebrow">02 — Núcleo</p>
            <h2 className="headline">
              Abra. Por dentro,
              <br />
              <em>um coração de luz.</em>
            </h2>
            <p className="body">3.200 partículas se separam em três camadas para revelar o que move tudo.</p>
          </div>

          <div className="beat beat--left" data-in="0.57" data-out="0.74">
            <p className="eyebrow">03 — Órbita</p>
            <h2 className="headline">
              Três órbitas.
              <br />
              <em>Uma harmonia.</em>
            </h2>
            <p className="body">Cada anel gira em seu próprio eixo — e todos obedecem ao seu scroll.</p>
          </div>

          <div className="beat beat--center beat--bottom" data-in="0.82">
            <h2 className="headline headline--xl">
              Completa.
              <br />
              <em>Em suas mãos.</em>
            </h2>
          </div>
        </div>

        <div className="hero__cue" aria-hidden>
          <span>Role para controlar</span>
          <i />
        </div>

        <div className="hud" aria-hidden>
          <div className="hud__track">
            <div ref={barRef} className="hud__bar" />
          </div>
          <div className="hud__frame">
            <span>FRAME</span> <b ref={counterRef}>001</b>
            <span>/ {String(count).padStart(3, '0')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

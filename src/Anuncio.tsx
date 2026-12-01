import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont as loadArchivo} from '@remotion/google-fonts/ArchivoBlack';
import {loadFont as loadManrope} from '@remotion/google-fonts/Manrope';

const {fontFamily: TITLE} = loadArchivo();
const {fontFamily: BODY} = loadManrope('normal', {
  weights: ['500', '700', '800'],
  subsets: ['latin'],
});

// ---------- dados do anúncio ----------
export const anuncioDefaults = {
  produto: 'Malbec | Ultra Bleu', // "|" = quebra de linha
  precoAntigo: 199.9,
  precoNovo: 129.9,
  fraseFinal: 'Não perca essa oferta!',
  corMarca: '#ff6a2b',
  foto: 'produto.png',
};
type Props = typeof anuncioDefaults;

// ---------- tokens ----------
const TEXT = '#141418';
const BG_TOP = '#f6f1ea';
const BG_BOTTOM = '#ece3d6';
const W = 1080;
const MARGIN = 80;
const CARD = Math.round(W * 0.7); // 70% da largura = 756 px

const s = (sec: number) => Math.round(sec * 30);
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
const easeIn = Easing.bezier(0.55, 0, 1, 0.45);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const brl = (v: number) =>
  'R$ ' + v.toFixed(2).replace('.', ',');

// ---------- layout (y em px, área segura 220–1540) ----------
const TITLE_TOP = 236;
const PHOTO_CENTER_START = 960; // meio da tela ao pousar
const PHOTO_CENTER_END = 860; // sobe 100 px para abrir espaço ao preço/botão
const PRICE_TOP = 1248;
const BUTTON_TOP = 1392;
const BUTTON_H = 120;
const FINAL_SIDE = Math.ceil(W / 2 - (W / 2 - MARGIN) / 1.05) + 4; // ≈ 106 px

// ---------- fundo ----------
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2); // granulado animado (2 quadros por padrão)
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, ${BG_TOP} 0%, ${BG_TOP} 35%, ${BG_BOTTOM} 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 50% 42%, rgba(255,255,255,0.55), rgba(255,255,255,0) 70%)',
        }}
      />
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: 0.05}}>
        <filter id={`grain-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------- texto palavra por palavra ----------
const WordReveal: React.FC<{
  text: string;
  start: number;
  stagger: number;
  size: number;
}> = ({text, start, stagger, size}) => {
  const frame = useCurrentFrame();
  // "|" força quebra de linha; não conta como palavra
  const words = text.replace(/\|/g, ' | ').split(/\s+/).filter(Boolean);
  let idx = -1;
  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        columnGap: size * 0.28,
        fontFamily: TITLE,
        fontSize: size,
        lineHeight: 1.02,
        color: TEXT,
        textAlign: 'center',
        letterSpacing: -1,
      }}
    >
      {words.map((w, k) => {
        if (w === '|') return <span key={k} style={{flexBasis: '100%', height: 0}} />;
        const i = ++idx;
        const t0 = start + i * stagger;
        const p = interpolate(frame, [t0, t0 + s(0.6)], [0, 1], {...clamp, easing: easeOut});
        return (
          <span
            key={k}
            style={{
              display: 'inline-block',
              transform: `translateY(${(1 - p) * 40}px)`,
              filter: `blur(${(1 - p) * 12}px)`,
              opacity: interpolate(p, [0, 0.5], [0, 1], clamp),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

// ---------- cursor ----------
const Cursor: React.FC<{x: number; y: number; press: number}> = ({x, y, press}) => (
  <svg
    width={84}
    height={84}
    viewBox="0 0 24 24"
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `scale(${1 - press * 0.12})`,
      transformOrigin: '0 0',
      filter: 'drop-shadow(0 6px 10px rgba(20,20,24,0.28))',
    }}
  >
    <path
      d="M4 2.5 L4 19.5 L8.6 15.2 L11.6 21.8 L14.6 20.4 L11.7 13.9 L17.9 13.9 Z"
      fill="#ffffff"
      stroke={TEXT}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  </svg>
);

// ---------- composição ----------
export const Anuncio: React.FC<Props> = ({
  produto,
  precoAntigo,
  precoNovo,
  fraseFinal,
  corMarca,
  foto,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Saída geral (9,0 s): tudo sobe e sai
  const exitAt = s(9);
  const exit = (delay: number) =>
    interpolate(frame, [exitAt + delay, exitAt + delay + s(0.7)], [0, 1], {...clamp, easing: easeIn});

  // Câmera: aproximação lenta 1 → 1,05 no final
  const camera = interpolate(frame, [exitAt, s(12)], [1, 1.05], {...clamp, easing: Easing.out(Easing.sin)});

  // ---- Foto (1,5–3,5 s) ----
  const photoStart = s(1.5);
  const photoSpring = spring({frame: frame - photoStart, fps, config: {damping: 14, stiffness: 120}});
  const photoRise = interpolate(photoSpring, [0, 1], [1500, 0]);
  const photoRot = interpolate(photoSpring, [0, 1], [8, 0]);
  const photoShift = interpolate(frame, [s(3.5), s(4.2)], [0, 1], {...clamp, easing: easeInOut});
  const photoCenter = interpolate(photoShift, [0, 1], [PHOTO_CENTER_START, PHOTO_CENTER_END]);
  const float = Math.sin(frame / 22) * 5 * Math.min(1, Math.max(0, (frame - s(3)) / 20));
  const photoExit = exit(0.1);
  const photoVisible = frame >= photoStart;
  const photoY = photoCenter - CARD / 2 + photoRise + float - photoExit * 1500;

  // ---- Título ----
  const titleExit = exit(0);

  // ---- Preço antigo (3,5–4,7 s) ----
  const oldIn = spring({frame: frame - s(3.6), fps, config: {damping: 200}, durationInFrames: s(0.45)});
  const strike = interpolate(frame, [s(4.0), s(4.3)], [0, 1], {...clamp, easing: easeInOut});
  const oldOut = interpolate(frame, [s(4.45), s(5.0)], [0, 1], {...clamp, easing: easeIn});

  // ---- Preço novo (contagem 4,6–5,8 s) ----
  const countStart = s(4.6);
  const countEnd = countStart + s(1.2);
  const countP = interpolate(frame, [countStart, countEnd], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const valor = Math.round((precoAntigo + (precoNovo - precoAntigo) * countP) * 100) / 100;
  const newIn = interpolate(frame, [countStart - 4, countStart + s(0.35)], [0, 1], {...clamp, easing: easeOut});
  const pop = spring({frame: frame - countEnd, fps, config: {damping: 12, stiffness: 180}});
  const newScale = 1 + 0.08 * pop;
  const priceExit = exit(0.2);

  // ---- Botão (6,0–9,0 s) ----
  const btnIn = spring({frame: frame - s(6), fps, config: {damping: 15, stiffness: 140}});
  const clickAt = s(7.6);
  const press = interpolate(frame, [clickAt - 3, clickAt, clickAt + 6], [0, 1, 0], {
    ...clamp,
    easing: easeInOut,
  });
  const ring = interpolate(frame, [clickAt, clickAt + s(0.4)], [0, 1], {...clamp, easing: easeOut});
  const btnExit = exit(0.3);
  const btnW = 620;
  const btnX = (W - btnW) / 2;
  const btnY = BUTTON_TOP + (1 - btnIn) * 260 - btnExit * 1700;

  // ---- Cursor: entra pela direita em curva ----
  const curP = interpolate(frame, [s(6.5), clickAt - 4], [0, 1], {...clamp, easing: easeInOut});
  const P0 = {x: 1180, y: 1180};
  const P1 = {x: 1000, y: 1650};
  const P2 = {x: btnX + btnW * 0.8, y: BUTTON_TOP + 74};
  const bez = (a: number, b: number, c: number, t: number) =>
    (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const settle = interpolate(frame, [clickAt + 6, exitAt], [0, 1], {...clamp, easing: easeOut});
  const curX = bez(P0.x, P1.x, P2.x, curP) + settle * 26;
  const curY = bez(P0.y, P1.y, P2.y, curP) + settle * 14 - btnExit * 1700;
  const curOpacity = interpolate(frame, [s(6.5), s(6.8)], [0, 1], clamp);

  // ---- Frase final ----
  const finalStart = s(9.55);

  return (
    <AbsoluteFill style={{backgroundColor: BG_TOP}}>
      <Background />
      <AbsoluteFill style={{transform: `scale(${camera})`, transformOrigin: '50% 50%'}}>
        {/* Título */}
        <div
          style={{
            position: 'absolute',
            top: TITLE_TOP - titleExit * 900,
            left: MARGIN,
            right: MARGIN,
            opacity: 1 - titleExit,
          }}
        >
          <WordReveal text={produto} start={0} stagger={s(0.3)} size={120} />
        </div>

        {/* Sombra suave sob o produto */}
        <div
          style={{
            position: 'absolute',
            left: (W - CARD * 0.86) / 2,
            width: CARD * 0.86,
            top: photoY + CARD + 6,
            height: 60,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at center, rgba(60,40,20,0.30), rgba(60,40,20,0) 70%)',
            filter: 'blur(14px)',
            opacity: photoVisible ? photoSpring * (1 - photoExit) : 0,
            transform: `scaleX(${1 - Math.abs(float) * 0.01})`,
          }}
        />

        {/* Foto no cartão claro (cantos 48 px, sem recorte) */}
        <div
          style={{
            position: 'absolute',
            left: (W - CARD) / 2,
            top: photoY,
            width: CARD,
            height: CARD,
            borderRadius: 48,
            overflow: 'hidden',
            background: '#ffffff',
            boxShadow: '0 30px 60px -20px rgba(60,40,20,0.25), 0 2px 6px rgba(60,40,20,0.06)',
            transform: `rotate(${photoRot}deg)`,
            opacity: photoVisible ? 1 : 0,
          }}
        >
          <Img src={staticFile(foto)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
        </div>

        {/* Preços */}
        <div
          style={{
            position: 'absolute',
            top: PRICE_TOP - priceExit * 1600,
            left: MARGIN,
            right: MARGIN,
            height: 130,
            fontFamily: BODY,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {/* antigo */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              opacity: oldIn * (1 - oldOut),
              transform: `translateY(${(1 - oldIn) * 30 + oldOut * 30}px)`,
            }}
          >
            <span style={{position: 'relative', fontSize: 92, fontWeight: 700, color: TEXT}}>
              {brl(precoAntigo)}
              <span
                style={{
                  position: 'absolute',
                  left: -8,
                  top: '52%',
                  height: 8,
                  borderRadius: 4,
                  width: `calc(${strike * 100}% + ${strike * 16}px)`,
                  background: TEXT,
                }}
              />
            </span>
          </div>
          {/* novo */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              opacity: newIn,
              transform: `translateY(${(1 - newIn) * -20}px) scale(${newScale})`,
            }}
          >
            <span style={{fontSize: 124, fontWeight: 800, color: corMarca, letterSpacing: -2}}>
              {brl(valor)}
            </span>
          </div>
        </div>

        {/* Botão Comprar */}
        <div
          style={{
            position: 'absolute',
            left: btnX,
            top: btnY,
            width: btnW,
            height: BUTTON_H,
            opacity: btnIn,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 28,
              border: `6px solid ${corMarca}`,
              transform: `scale(${1 + ring * 0.3}, ${1 + ring * 0.22})`,
              opacity: ring > 0 ? 1 - ring : 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 28,
              background: corMarca,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: BODY,
              fontWeight: 800,
              fontSize: 64,
              color: TEXT,
              transform: `scale(${1 - press * 0.04})`,
              boxShadow: `0 ${18 - press * 10}px 40px -14px rgba(255,106,43,0.6)`,
            }}
          >
            Comprar
          </div>
        </div>

        {/* Cursor */}
        {frame >= s(6.5) && frame < s(10) ? (
          <div style={{opacity: curOpacity}}>
            <Cursor x={curX} y={curY} press={press} />
          </div>
        ) : null}

        {/* Frase final */}
        {frame >= finalStart - 2 ? (
          // largura limitada para manter 80 px de margem mesmo com o zoom de 1,05
          <div
            style={{
              position: 'absolute',
              left: FINAL_SIDE,
              right: FINAL_SIDE,
              top: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <WordReveal text={fraseFinal} start={finalStart} stagger={s(0.18)} size={110} />
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

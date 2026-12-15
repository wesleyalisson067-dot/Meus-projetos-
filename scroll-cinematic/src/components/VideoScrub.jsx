import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { addBeats } from '../lib/beats';

/**
 * Seção com VÍDEO controlado pelo scroll via `video.currentTime`.
 *
 * Detalhes que garantem fluidez:
 *  - O MP4 é codificado "all-intra" (todo frame é keyframe): cada seek decodifica
 *    um único frame (ver tools/build-video.sh).
 *  - O arquivo é baixado inteiro e servido como Blob URL: nenhum seek depende
 *    de requisições de rede por faixa de bytes.
 *  - Os seeks são encadeados: só pedimos um novo currentTime quando o anterior
 *    terminou ('seeked'), sempre para o alvo MAIS RECENTE. Isso evita fila de
 *    seeks e atraso acumulado.
 *  - O vídeo nunca dá play: não existe autoplay, só scroll.
 */
export default function VideoScrub({ src }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const frameRef = useRef(null);
  const [videoSrc, setVideoSrc] = useState(null);

  // Baixa o vídeo inteiro antes de usar (fallback: URL direta).
  useEffect(() => {
    let url;
    let cancelled = false;
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setVideoSrc(url);
      })
      .catch(() => !cancelled && setVideoSrc(src));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    let target = 0;

    const seek = () => {
      if (!video.duration || video.seeking) return;
      if (Math.abs(video.currentTime - target) > 0.001) video.currentTime = target;
    };
    video.addEventListener('seeked', seek);
    video.addEventListener('loadedmetadata', seek);

    // iOS Safari só pinta o primeiro frame após uma interação de mídia.
    const primeIOS = () => {
      video.play()?.then(() => video.pause()).catch(() => {});
    };
    video.addEventListener('loadeddata', primeIOS, { once: true });

    const proxy = { p: 0 };
    const gctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true },
      });

      // progresso do scroll -> tempo do vídeo
      tl.to(
        proxy,
        {
          p: 1,
          duration: 1,
          onUpdate: () => {
            const d = video.duration || 0;
            // pequena margem no fim: alguns navegadores mostram preto no último instante
            target = proxy.p * Math.max(0, d - 0.05);
            seek();
          },
        },
        0
      );

      // transição cinematográfica: o "card" se expande até ocupar a tela
      tl.fromTo(
        frameRef.current,
        { clipPath: 'inset(16% 12% 16% 12% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.22, ease: 'power1.inOut' },
        0
      );
      tl.fromTo(video, { scale: 1.25 }, { scale: 1, duration: 0.6 }, 0);
      tl.to(frameRef.current, { clipPath: 'inset(6% 4% 6% 4% round 28px)', duration: 0.12, ease: 'power1.inOut' }, 0.88);

      addBeats(tl, section);
    }, section);

    return () => {
      video.removeEventListener('seeked', seek);
      video.removeEventListener('loadedmetadata', seek);
      gctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="scrub" id="nucleo" aria-label="Mergulho no núcleo">
      <div className="scrub__stage">
        <div ref={frameRef} className="scrub__frame">
          <video
            ref={videoRef}
            className="scrub__video"
            src={videoSrc || undefined}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-hidden
          />
          <div className="scrub__shade" aria-hidden />
        </div>

        <div className="scrub__copy">
          <div className="beat beat--center" data-in="0.04" data-out="0.3">
            <p className="eyebrow">Vídeo · currentTime</p>
            <h2 className="headline headline--xl">
              Mergulhe
              <br />
              <em>no núcleo.</em>
            </h2>
          </div>
          <div className="beat beat--left" data-in="0.36" data-out="0.6">
            <p className="eyebrow">Precisão</p>
            <h2 className="headline">
              Cada pixel do scroll
              <br />
              <em>é um instante.</em>
            </h2>
          </div>
          <div className="beat beat--right" data-in="0.66" data-out="0.9">
            <p className="eyebrow">Controle</p>
            <h2 className="headline">
              Pare, e o tempo
              <br />
              <em>para com você.</em>
            </h2>
          </div>
        </div>
      </div>
    </section>
  );
}

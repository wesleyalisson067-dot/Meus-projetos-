import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from './lib/gsap';
import { initSmoothScroll } from './lib/smoothScroll';
import CinematicExperience from './components/CinematicExperience';
import { Loader, Nav, SceneRail, Outro } from './components/Chrome';

export default function App() {
  const [sceneReady, setSceneReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const progressRef = useRef(null);

  useEffect(() => {
    // fontes (com limite de tempo, para nunca travar o carregamento)
    Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]).then(() => setFontsReady(true));
  }, []);

  const ready = sceneReady && fontsReady;
  const progress = (sceneReady ? 0.6 : 0.15) + (fontsReady ? 0.4 : 0);

  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', !entered);
    if (!ready) return;
    const t = setTimeout(() => setEntered(true), 450);
    return () => clearTimeout(t);
  }, [ready, entered]);

  useEffect(() => {
    if (!entered) return;
    const destroy = initSmoothScroll();
    ScrollTrigger.refresh();
    return destroy;
  }, [entered]);

  return (
    <>
      <Loader progress={Math.min(progress, 1)} done={entered} />
      <Nav visible={entered} />
      <SceneRail progressRef={progressRef} visible={entered} />
      <main id="top">
        <CinematicExperience onReady={() => setSceneReady(true)} onProgress={(p) => progressRef.current?.(p)} />
        <Outro />
      </main>
    </>
  );
}

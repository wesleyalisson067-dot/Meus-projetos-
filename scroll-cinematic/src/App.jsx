import { useEffect, useMemo, useState } from 'react';
import { ScrollTrigger } from './lib/gsap';
import { initSmoothScroll } from './lib/smoothScroll';
import { useFramePreloader } from './hooks/useFramePreloader';
import { SEQUENCE, SCRUB_VIDEO } from './config';
import Loader from './components/Loader';
import Nav from './components/Nav';
import HeroSequence from './components/HeroSequence';
import Manifesto from './components/Manifesto';
import Features from './components/Features';
import VideoScrub from './components/VideoScrub';
import Specs from './components/Specs';
import Finale from './components/Finale';

export default function App() {
  // Conjunto de frames escolhido pela proporção da tela (16:9 ou 9:16).
  const set = useMemo(() => SEQUENCE.pickSet(), []);
  const srcFor = useMemo(() => (i) => SEQUENCE.src(set, i), [set]);
  const { images, progress, ready } = useFramePreloader(SEQUENCE.count, srcFor);
  const [entered, setEntered] = useState(false);

  // Trava o scroll até os frames estarem decodificados.
  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', !ready);
    if (!ready) return;
    const t = setTimeout(() => setEntered(true), 250);
    return () => clearTimeout(t);
  }, [ready]);

  useEffect(() => {
    if (!entered) return;
    const destroy = initSmoothScroll();
    ScrollTrigger.refresh();
    return destroy;
  }, [entered]);

  return (
    <>
      <Loader progress={progress} done={entered} />
      <Nav visible={entered} />
      <main>
        <HeroSequence images={images} count={SEQUENCE.count} ready={ready} />
        <Manifesto />
        <Features />
        <VideoScrub src={SCRUB_VIDEO} />
        <Specs />
        <Finale image={SEQUENCE.src(set, SEQUENCE.count - 1)} />
      </main>
    </>
  );
}

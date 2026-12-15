import { useEffect, useRef, useState } from 'react';

/**
 * Pré-carrega e DECODIFICA todos os frames antes de liberar a experiência.
 * img.decode() garante que o drawImage() no canvas seja instantâneo
 * (sem decodificação durante o scroll = sem travadas).
 */
export function useFramePreloader(count, srcFor) {
  const images = useRef([]);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loaded = 0;
    images.current = new Array(count);

    const done = () => {
      loaded++;
      if (cancelled) return;
      setProgress(loaded / count);
      if (loaded === count) setReady(true);
    };

    // Carrega em ordem com concorrência limitada: o começo da animação fica
    // disponível primeiro e o navegador não satura a rede.
    let next = 0;
    const CONCURRENCY = 8;
    const loadNext = () => {
      if (cancelled || next >= count) return;
      const i = next++;
      const img = new Image();
      img.decoding = 'async';
      img.src = srcFor(i);
      const finish = () => {
        images.current[i] = img.naturalWidth ? img : null;
        done();
        loadNext();
      };
      (img.decode ? img.decode() : new Promise((r, j) => ((img.onload = r), (img.onerror = j)))).then(finish, finish);
    };
    for (let k = 0; k < CONCURRENCY; k++) loadNext();

    return () => {
      cancelled = true;
    };
  }, [count, srcFor]);

  return { images, progress, ready };
}

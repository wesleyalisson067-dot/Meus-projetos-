// Capas: uma composição de 1 quadro por vídeo, no cenário do próprio vídeo, com os bonecos 3D em poses exageradas
// (Pose3) e uma câmera própria. O texto da capa é posto depois por videos/capas/capa.py (scripts/capas.py).
import { makeShort, ShortSpec } from "./Short";
import { Cam, ShotDef, V3 } from "./engine";
import { CamInfo, Stage, BaseWorld } from "./world";
import { Batch } from "../bridge/build";
import * as THREE from "three";

export type CoverBase = {
  SHOTS: ShotDef[];
  build: (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => void;
  frame?: (id: number, t: number, w: BaseWorld) => void;
  stage: (id: number, t: number, cam: CamInfo) => Stage;
  bg?: string; audio: string;
};
export type CoverDef = {
  base: CoverBase;
  /** cena (luz, céu, adereços) e instante usado para frame() */
  id: number; t: number;
  cam: Cam;
  /** palco da capa; sem ele usa o palco do vídeo no instante t */
  stage?: (t: number, cam: CamInfo) => Stage;
  cInf?: number; focus?: V3;
};

export const makeCover = (d: CoverDef) => {
  const shot = d.base.SHOTS.find((s) => s.id === d.id)!;
  const spec: ShortSpec = {
    SHOTS: [{ ...shot, a: 0, b: 1 }],
    build: d.base.build,
    frame: d.base.frame ? (id, _t, w) => d.base.frame!(id, d.t, w) : undefined,
    stage: (id, _t, cam) => (d.stage ? d.stage(d.t, cam) : d.base.stage(id, d.t, cam)),
    camAt: () => d.cam,
    dofAt: () => ({ cInf: d.cInf ?? 10, focus: d.focus ? () => d.focus! : undefined }),
    layersAt: () => [{ id: d.id, alpha: 1 }],
    TOTAL: 1, FLASH_AT: [], audio: d.base.audio, words: [], terms: [], bg: d.base.bg,
  };
  return makeShort(spec);
};

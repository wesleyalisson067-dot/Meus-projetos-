import React from "react";
import { Composition } from "remotion";
import { EscadaShort, ESCADA_FRAMES } from "./videos/escada/Escada";
import { DumontShort, DUMONT_FRAMES } from "./videos/dumont3d/Dumont";
export const Root: React.FC = () => (
  <>
    <Composition id="Escada3D" component={EscadaShort} durationInFrames={ESCADA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dumont3D" component={DumontShort} durationInFrames={DUMONT_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

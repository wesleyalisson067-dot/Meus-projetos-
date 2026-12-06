import React from "react";
import { Composition } from "remotion";
import { ProvaShort, PROVA_FRAMES } from "./videos/prova/Prova";
export const Root: React.FC = () => (
  <>
    <Composition id="Prova3D" component={ProvaShort} durationInFrames={PROVA_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

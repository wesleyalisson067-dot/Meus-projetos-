import React from "react";
import { Composition } from "remotion";
import { OculosShort, OCULOS_FRAMES } from "./videos/oculos/Oculos";

export const Root: React.FC = () => (
  <Composition id="Oculos" component={OculosShort} durationInFrames={OCULOS_FRAMES} fps={30} width={1080} height={1920} />
);

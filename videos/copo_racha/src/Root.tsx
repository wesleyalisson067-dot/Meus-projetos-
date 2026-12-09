import React from "react";
import { Composition } from "remotion";
import { CopoShort, COPO_FRAMES } from "./videos/copo/Copo";

export const Root: React.FC = () => (
  <Composition id="Copo" component={CopoShort} durationInFrames={COPO_FRAMES} fps={30} width={1080} height={1920} />
);

import React from "react";
import { Composition } from "remotion";
import { CanoShort, CANO_FRAMES } from "./videos/cano/Cano";

export const Root: React.FC = () => (
  <Composition id="Cano" component={CanoShort} durationInFrames={CANO_FRAMES} fps={30} width={1080} height={1920} />
);

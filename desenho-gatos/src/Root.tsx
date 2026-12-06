import React from "react";
import { Composition } from "remotion";
import { GatosShort, GATOS_FRAMES } from "./videos/gatos/Gatos";
export const Root: React.FC = () => (
  <>
    <Composition id="Gatos3D" component={GatosShort} durationInFrames={GATOS_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

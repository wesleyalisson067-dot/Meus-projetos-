import React from "react";
import { Composition } from "remotion";
import { MentosShort, MENTOS_FRAMES } from "./videos/mentos/Mentos";

export const Root: React.FC = () => (
  <Composition id="Mentos" component={MentosShort} durationInFrames={MENTOS_FRAMES} fps={30} width={1080} height={1920} />
);

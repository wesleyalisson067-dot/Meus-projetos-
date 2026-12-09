import React from "react";
import { Composition } from "remotion";
import { OvoShort, OVO_FRAMES } from "./videos/ovo/Ovo";

export const Root: React.FC = () => (
  <Composition id="Ovo" component={OvoShort} durationInFrames={OVO_FRAMES} fps={30} width={1080} height={1920} />
);

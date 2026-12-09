import React from "react";
import { Composition } from "remotion";
import { FerroviaShort, FERROVIA_FRAMES } from "./videos/ferrovia/Ferrovia";
export const Root: React.FC = () => (
  <>
    <Composition id="Ferrovia" component={FerroviaShort} durationInFrames={FERROVIA_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

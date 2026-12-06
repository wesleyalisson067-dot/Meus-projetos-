import React from "react";
import { Composition } from "remotion";
import { CafeShort, CAFE_FRAMES } from "./videos/cafe/Cafe";
export const Root: React.FC = () => (
  <>
    <Composition id="Cafe3D" component={CafeShort} durationInFrames={CAFE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

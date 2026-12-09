import React from "react";
import { Composition } from "remotion";
import { BalaoShort, BALAO_FRAMES } from "./videos/balao/Balao";

export const Root: React.FC = () => (
  <Composition id="Balao" component={BalaoShort} durationInFrames={BALAO_FRAMES} fps={30} width={1080} height={1920} />
);

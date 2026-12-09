import React from "react";
import { Composition } from "remotion";
import { TampaShort, TAMPA_FRAMES } from "./videos/tampa/Tampa";

export const Root: React.FC = () => (
  <Composition id="Tampa" component={TampaShort} durationInFrames={TAMPA_FRAMES} fps={30} width={1080} height={1920} />
);

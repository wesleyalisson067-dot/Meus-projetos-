import React from "react";
import { Composition } from "remotion";
import { CebolaShort, CEBOLA_FRAMES } from "./videos/cebola/Cebola";
import { TrovaoShort, TROVAO_FRAMES } from "./videos/trovao/Trovao";
import { PipocaShort, PIPOCA_FRAMES } from "./videos/pipoca/Pipoca";
import { CongeladorShort, CONGELADOR_FRAMES } from "./videos/congelador/Congelador";
import { ArcoirisShort, ARCOIRIS_FRAMES } from "./videos/arcoiris/Arcoiris";
import { PaoShort, PAO_FRAMES } from "./videos/pao/Pao";
import { CeuShort, CEU_FRAMES } from "./videos/ceu/Ceu";

import { EmuShort, EMU_FRAMES } from "./videos/abs_emu/Emu";

const C = { fps: 30, width: 1080, height: 1920 };
export const Root: React.FC = () => (
  <>
    <Composition id="Cebola" component={CebolaShort} durationInFrames={CEBOLA_FRAMES} {...C} />
    <Composition id="Trovao" component={TrovaoShort} durationInFrames={TROVAO_FRAMES} {...C} />
    <Composition id="Pipoca" component={PipocaShort} durationInFrames={PIPOCA_FRAMES} {...C} />
    <Composition id="Congelador" component={CongeladorShort} durationInFrames={CONGELADOR_FRAMES} {...C} />
    <Composition id="Arcoiris" component={ArcoirisShort} durationInFrames={ARCOIRIS_FRAMES} {...C} />
    <Composition id="Pao" component={PaoShort} durationInFrames={PAO_FRAMES} {...C} />
    <Composition id="Ceu" component={CeuShort} durationInFrames={CEU_FRAMES} {...C} />
    <Composition id="AbsEmu" component={EmuShort} durationInFrames={EMU_FRAMES} {...C} />
  </>
);

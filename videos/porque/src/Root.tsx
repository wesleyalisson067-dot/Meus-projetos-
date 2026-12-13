import React from "react";
import { Composition } from "remotion";
import { ComodoShort, COMODO_FRAMES } from "./videos/comodo/Comodo";
import { PeDormeShort, PE_DORME_FRAMES } from "./videos/pe_dorme/PeDorme";
import { HolofoteShort, HOLOFOTE_FRAMES } from "./videos/holofote/Holofote";
import { OuvidoShort, OUVIDO_FRAMES } from "./videos/ouvido/Ouvido";
import { BocejoShort, BOCEJO_FRAMES } from "./videos/bocejo/Bocejo";
import { DespertadorShort, DESPERTADOR_FRAMES } from "./videos/despertador/Despertador";
import { SorveteShort, SORVETE_FRAMES } from "./videos/sorvete/Sorvete";
import * as CAPAS from "./videos/covers";

const C = { fps: 30, width: 1080, height: 1920 };
export const Root: React.FC = () => (
  <>
    <Composition id="Comodo" component={ComodoShort} durationInFrames={COMODO_FRAMES} {...C} />
    <Composition id="PeDorme" component={PeDormeShort} durationInFrames={PE_DORME_FRAMES} {...C} />
    <Composition id="Holofote" component={HolofoteShort} durationInFrames={HOLOFOTE_FRAMES} {...C} />
    <Composition id="Ouvido" component={OuvidoShort} durationInFrames={OUVIDO_FRAMES} {...C} />
    <Composition id="Bocejo" component={BocejoShort} durationInFrames={BOCEJO_FRAMES} {...C} />
    <Composition id="Despertador" component={DespertadorShort} durationInFrames={DESPERTADOR_FRAMES} {...C} />
    <Composition id="Sorvete" component={SorveteShort} durationInFrames={SORVETE_FRAMES} {...C} />
    {Object.entries(CAPAS).filter(([k]) => k.startsWith("Capa")).map(([k, c]) => <Composition key={k} id={k} component={c as React.FC} durationInFrames={1} {...C} />)}
  </>
);

import {Composition} from 'remotion';
import {Anuncio, anuncioDefaults} from './Anuncio';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Anuncio"
    component={Anuncio}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={12 * 30}
    defaultProps={anuncioDefaults}
  />
);

import {Config} from '@remotion/cli/config';

// Chromium já instalado no ambiente (evita baixar outro navegador)
Config.setBrowserExecutable(
  '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);

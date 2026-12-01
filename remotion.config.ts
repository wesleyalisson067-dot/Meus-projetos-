import {Config} from '@remotion/cli/config';

// Chromium completo já instalado no ambiente. Não usar o "headless shell":
// ele não confia no certificado do proxy e as fontes do Google não carregam.
Config.setBrowserExecutable('/opt/pw-browsers/chromium-1243/chrome-linux64/chrome');

// Saída padrão: H.264 yuv420p, sem áudio. Quadros em PNG (com JPEG o vídeo sai yuvj420p).
Config.setVideoImageFormat('png');
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setCrf(16);
Config.setMuted(true);
Config.setOverwriteOutput(true);

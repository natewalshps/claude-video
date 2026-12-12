import {Config} from '@remotion/cli/config';

// Rendering happens entirely on this machine. Nothing in this project uploads
// frames, screens or audio anywhere.
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);

// Remotion downloads its own headless Chrome on first render. To use a browser
// that is already installed instead, set REMOTION_BROWSER_EXECUTABLE.
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}

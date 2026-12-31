// Render no PC com placa de vídeo: node render-pc.mjs saida.mp4   |   node render-pc.mjs capa thumb.png
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const root = process.cwd(), capa = process.argv[2] === 'capa', out = path.resolve(process.argv[capa ? 3 : 2]);
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.js'), publicDir: path.join(root, 'public'), enableCaching: false});
const base = {serveUrl, inputProps: {nivel: 'pc'}, chromiumOptions: {gl: 'angle'}, browserExecutable: process.env.CHROME || '/usr/bin/google-chrome', chromeMode: 'chrome-for-testing', timeoutInMilliseconds: 120000};
const composition = await selectComposition({...base, id: capa ? 'Thumb' : 'Video'});
if (capa) await renderStill({...base, composition, frame: 0, output: out});
else await renderMedia({...base, composition, codec: 'h264', crf: 16, pixelFormat: 'yuv420p', outputLocation: out, concurrency: 6, muted: true});
console.log('pronto', out, composition.durationInFrames);

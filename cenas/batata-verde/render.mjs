import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const root = process.cwd();
const [,, mode, a, b, out] = process.argv;
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.js'), publicDir: path.join(root, 'public'), enableCaching: false});
const base = {serveUrl, inputProps: {nivel: process.env.NIVEL || 'nuvem'}, chromiumOptions: {gl: 'swangle'}, browserExecutable: '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', timeoutInMilliseconds: 120000};
if (mode === 'stills') {
  const comp = await selectComposition({...base, id: 'Video'});
  for (const fr of a.split(',').map(Number)) await renderStill({...base, composition: comp, frame: fr, output: path.join(out, 'q' + String(fr).padStart(5, '0') + '.png'), scale: Number(process.env.ESC || 0.4)});
  console.log('stills ok');
} else if (mode === 'thumb') {
  const comp = await selectComposition({...base, id: 'Thumb'});
  await renderStill({...base, composition: comp, frame: 0, output: out});
  console.log('thumb ok');
} else {
  const comp = await selectComposition({...base, id: 'Video'});
  const e = Math.min(comp.durationInFrames - 1, parseInt(b));
  let last = 0;
  await renderMedia({...base, composition: comp, codec: 'h264', crf: 16, pixelFormat: 'yuv420p', frameRange: [parseInt(a), e], outputLocation: out, concurrency: 4, muted: true,
    onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p > last) { last = p; console.log(new Date().toISOString(), out, Math.round(progress * 100) + '%'); } }});
  console.log('done', out, comp.durationInFrames);
}

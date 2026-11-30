// 统一渲染入口：支持正片（video）、封面（cover）与关键帧核对图（stills）。
// 用法：
//   npm run render -- <片子id> [备注]
//   npm run cover  -- <片子id>
//   npm run stills -- <片子id> <输出目录> <帧号,逗号分隔> ['<名称>={"outro":"light"}']
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const [mode, ...rest] = process.argv.slice(2);

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (mode === 'video') {
  const [video, ...noteParts] = rest;
  if (!video) {
    console.error('用法：npm run render -- <片子id> [备注]');
    process.exit(1);
  }
  const metaFile = `src/videos/${video}/meta.json`;
  if (!fs.existsSync(metaFile)) {
    console.error(`找不到 ${metaFile}`);
    process.exit(1);
  }
  const { id, title } = JSON.parse(fs.readFileSync(metaFile, 'utf-8'));
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const note = noteParts.join('-');
  const base = `out/${title}_${stamp}${note ? `_${note}` : ''}`;
  const master = `${base}_原画.mp4`;
  const preview = `${base}_预览.mp4`;
  fs.mkdirSync('out', { recursive: true });
  run('npx', ['remotion', 'render', 'src/index.ts', id, master, '--codec=h264', '--crf=16', '--pixel-format=yuv420p', '--concurrency=8']);
  run('ffmpeg', ['-y', '-v', 'error', '-i', master, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', preview]);
  console.log(`原画：${master}\n预览：${preview}`);
} else if (mode === 'cover') {
  const [id] = rest;
  if (!id) {
    console.error('用法：npm run cover -- <片子id>');
    process.exit(1);
  }
  const outDir = path.resolve('out/covers');
  fs.mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
  for (const [suffix, tag] of [['', '16x9'], ['-4x3', '4x3']]) {
    const composition = await selectComposition({ serveUrl, id: `${id}-cover${suffix}` });
    const output = path.join(outDir, `${id}_cover_${tag}.png`);
    await renderStill({ serveUrl, composition, frame: 0, output });
    console.log('done', output);
  }
} else if (mode === 'stills') {
  const [id, outDir, framesArg, ...variants] = rest;
  if (!id || !outDir || !framesArg) {
    console.error("用法：npm run stills -- <片子id> <输出目录> <帧号,逗号分隔> '<名称>={}' ...");
    process.exit(1);
  }
  const frames = framesArg.split(',').map(Number);
  fs.mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
  for (const v of variants.length ? variants : ['v={}']) {
    const i = v.indexOf('=');
    const name = v.slice(0, i);
    const inputProps = { bgm: 'none', ...JSON.parse(v.slice(i + 1)) };
    const composition = await selectComposition({ serveUrl, id, inputProps });
    for (const frame of frames) {
      await renderStill({ serveUrl, composition, frame, output: path.join(outDir, `${name}_${frame}.png`), inputProps, scale: 0.5 });
      console.log('done', name, frame);
    }
  }
} else {
  console.error('用法：node scripts/render.mjs <video|cover|stills> ...');
  process.exit(1);
}

// 统一渲染入口：支持正片（video）、封面（cover）、关键帧核对图（stills）与安全区指引（guide）。
// 用法：
//   npm run render -- <片子id> [--dir=h|v|both] [备注]     # 不传 --dir 时交互提问（非交互环境默认横屏）
//   npm run cover  -- <片子id> [--only=16x9|4x3|9x16]
//   npm run stills -- <片子id> <输出目录> <帧号,逗号分隔> [--dir=h|v|both] ['<名称>={"outro":"light"}']
//   npm run guide                                          # 输出 out/guide/safe-area.png
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { bundle } from '@remotion/bundler';
import { getCompositions, renderStill, selectComposition } from '@remotion/renderer';

const [mode, ...rest] = process.argv.slice(2);

/** 轨道：h = 横屏 1920×1080，v = 竖屏 1080×1920，合成 id 后缀见 suffix */
const TRACKS = {
  h: { suffix: '', label: '横屏', size: '1920×1080' },
  v: { suffix: '-vert', label: '竖屏', size: '1080×1920' },
};

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

/** 从参数里摘出 --dir / --only，返回 { dir, only, rest } */
function takeFlags(argv) {
  let dir;
  let only;
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir' || a === '--only') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) {
        console.error(`${a} 缺少参数值`);
        process.exit(1);
      }
      if (a === '--dir') dir = v;
      else only = v;
    } else if (a.startsWith('--dir=')) {
      dir = a.slice(6);
    } else if (a.startsWith('--only=')) {
      only = a.slice(7);
    } else {
      out.push(a);
    }
  }
  return { dir, only, rest: out };
}

/** 问用户要哪条轨；非交互环境默认横屏并提示 */
async function askDir(dir) {
  if (dir === 'h' || dir === 'v' || dir === 'both') return dir;
  if (dir) {
    console.error(`--dir 只接受 h / v / both，收到：${dir}`);
    process.exit(1);
  }
  if (!process.stdin.isTTY) {
    console.log('· 未指定 --dir，默认横屏（竖屏请加 --dir=v，双轨加 --dir=both）');
    return 'h';
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question('生成方向？ 1 横屏 1920×1080 / 2 竖屏 1080×1920 / 3 双轨 [1] ')).trim();
  rl.close();
  if (answer === '2') return 'v';
  if (answer === '3') return 'both';
  return 'h';
}

if (mode === 'video') {
  const { dir, rest: pos } = takeFlags(rest);
  const [video, ...noteParts] = pos;
  if (!video) {
    console.error('用法：npm run render -- <片子id> [--dir=h|v|both] [备注]');
    process.exit(1);
  }
  const metaFile = `src/videos/${video}/meta.json`;
  if (!fs.existsSync(metaFile)) {
    console.error(`找不到 ${metaFile}`);
    process.exit(1);
  }
  const { id = video, title } = JSON.parse(fs.readFileSync(metaFile, 'utf-8'));
  const chosen = await askDir(dir);
  const tracks = chosen === 'both' ? ['h', 'v'] : [chosen];

  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const note = noteParts.join('-');
  fs.mkdirSync('out', { recursive: true });

  for (const key of tracks) {
    const t = TRACKS[key];
    const base = `out/${title}_${stamp}${tracks.length > 1 || key === 'v' ? `_${t.label}` : ''}${note ? `_${note}` : ''}`;
    const master = `${base}_原画.mp4`;
    const preview = `${base}_预览.mp4`;
    console.log(`\n▶ ${t.label} ${t.size} → ${master}`);
    run('npx', ['remotion', 'render', 'src/index.ts', `${id}${t.suffix}`, master, '--codec=h264', '--crf=16', '--pixel-format=yuv420p', '--concurrency=8']);
    run('ffmpeg', ['-y', '-v', 'error', '-i', master, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '160k', preview]);
    console.log(`  原画：${master}\n  预览：${preview}`);
  }
} else if (mode === 'cover') {
  const { only, rest: pos } = takeFlags(rest);
  const [id] = pos;
  if (!id) {
    console.error('用法：npm run cover -- <片子id> [--only=16x9|4x3|9x16]');
    process.exit(1);
  }
  const all = [
    ['', '16x9'],
    ['-4x3', '4x3'],
    ['-9x16', '9x16'],
  ];
  const want = only ? all.filter(([, tag]) => tag === only) : all;
  if (!want.length) {
    console.error(`--only 只接受 16x9 / 4x3 / 9x16，收到：${only}`);
    process.exit(1);
  }
  const outDir = path.resolve('out/covers');
  fs.mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
  const registered = new Set((await getCompositions(serveUrl)).map((c) => c.id));
  let rendered = 0;
  for (const [suffix, tag] of want) {
    const compId = `${id}-cover${suffix}`;
    if (!registered.has(compId)) {
      if (only) {
        console.error(`找不到合成 ${compId}（请检查 src/Root.tsx 是否已注册）`);
        process.exit(1);
      }
      console.log(`skip ${compId}（未在 src/Root.tsx 注册）`);
      continue;
    }
    const composition = await selectComposition({ serveUrl, id: compId });
    const output = path.join(outDir, `${id}_cover_${tag}.png`);
    await renderStill({ serveUrl, composition, frame: 0, output });
    console.log('done', output);
    rendered++;
  }
  if (!rendered) {
    console.error(`找不到 ${id} 的任何封面合成（请检查 src/Root.tsx）`);
    process.exit(1);
  }
} else if (mode === 'guide') {
  const outDir = path.resolve('out/guide');
  fs.mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'kit-guide' });
  const output = path.join(outDir, 'safe-area.png');
  await renderStill({ serveUrl, composition, frame: 0, output });
  console.log('done', output);
} else if (mode === 'stills') {
  const { dir, rest: pos } = takeFlags(rest);
  const [id, outDir, framesArg, ...variants] = pos;
  if (!id || !outDir || !framesArg) {
    console.error("用法：npm run stills -- <片子id> <输出目录> <帧号,逗号分隔> [--dir=h|v|both] '<名称>={}' ...");
    process.exit(1);
  }
  const chosen = await askDir(dir);
  const tracks = chosen === 'both' ? ['h', 'v'] : [chosen];
  const frames = framesArg.split(',').map(Number);
  fs.mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
  for (const key of tracks) {
    const surg = TRACKS[key].suffix;
    const tag = key === 'v' ? '_vert' : '';
    for (const v of variants.length ? variants : ['v={}']) {
      const i = v.indexOf('=');
      const name = v.slice(0, i);
      const inputProps = { bgm: 'none', ...JSON.parse(v.slice(i + 1)) };
      const composition = await selectComposition({ serveUrl, id: `${id}${surg}`, inputProps });
      for (const frame of frames) {
        await renderStill({ serveUrl, composition, frame, output: path.join(outDir, `${name}_${frame}${tag}.png`), inputProps, scale: 0.5 });
        console.log('done', name, frame, tag || '(h)');
      }
    }
  }
} else {
  console.error('用法：node scripts/render.mjs <video|cover|stills|guide> ...');
  process.exit(1);
}

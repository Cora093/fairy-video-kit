// 统一渲染入口：支持正片（video）、封面（cover）、关键帧核对图（stills）与安全区指引（guide）。
// 每次渲染按片子自动组装隔离 staging publicDir（Windows junction）与单期动态入口，避免全量拷贝无关素材。
// 用法：
//   npm run render -- <片子id> [--dir=h|v|both] [--content-dir=<目录>] [--out=<目录>] [备注]
//   npm run cover  -- <片子id> [--only=16x9|4x3|9x16] [--content-dir=<目录>] [--out=<目录>]
//   npm run stills -- <片子id> <输出目录|-> <帧号,逗号分隔> [--dir=h|v|both] [--safe-area] [--content-dir=<目录>] ['<名称>={"outro":"light"}']
//   npm run guide  [--only=crop|interactive] [--out=<目录>]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { bundle } from '@remotion/bundler';
import { getCompositions, renderStill, selectComposition } from '@remotion/renderer';
import {
  ROOT,
  getPaths,
  kitWebpackOverride,
  prepareRenderSession,
  resolveVideo,
  takeFlags,
} from './lib/resolve-video.mjs';

const [mode, ...rawRest] = process.argv.slice(2);
const { flags, rest } = takeFlags(rawRest);

/** 轨道：h = 横屏 1920×1080，v = 竖屏 1080×1920，合成 id 后缀见 suffix */
const TRACKS = {
  h: { suffix: '', label: '横屏', size: '1920×1080' },
  v: { suffix: '-vert', label: '竖屏', size: '1080×1920' },
};

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', cwd: ROOT });
  if (r.status !== 0) process.exit(r.status ?? 1);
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

function logMounted(session) {
  const names = session.mounted.map((m) => m.label).join(', ') || '(空)';
  console.log(`· 隔离 publicDir：${names}`);
}

if (mode === 'video') {
  const [videoQuery, ...noteParts] = rest;
  if (!videoQuery) {
    console.error('用法：npm run render -- <片子id> [--dir=h|v|both] [--content-dir=<目录>] [--out=<目录>] [备注]');
    process.exit(1);
  }
  const { video, paths } = resolveVideo(videoQuery, flags);
  if (!video.hasVideo && !video.hasRegister) {
    console.error(`片子 ${video.slug} 不含正片组件（Video.tsx）`);
    process.exit(1);
  }
  const chosen = await askDir(flags.dir);
  const tracks = chosen === 'both' ? ['h', 'v'] : [chosen];

  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const note = noteParts.join('-');
  const outDir = flags.out ? path.resolve(flags.out) : video.outDir;
  fs.mkdirSync(outDir, { recursive: true });

  const session = prepareRenderSession(video, paths, { keepStaging: Boolean(flags['keep-staging']) });
  try {
    logMounted(session);
    for (const key of tracks) {
      const t = TRACKS[key];
      const base = path.join(
        outDir,
        `${video.title}_${stamp}${tracks.length > 1 || key === 'v' ? `_${t.label}` : ''}${note ? `_${note}` : ''}`,
      );
      const master = `${base}_原画.mp4`;
      const preview = `${base}_预览.mp4`;
      console.log(`\n▶ ${t.label} ${t.size} → ${master}`);
      run('npx', [
        'remotion',
        'render',
        session.entryPath,
        `${video.id}${t.suffix}`,
        master,
        `--public-dir=${session.stagedPublicDir}`,
        '--codec=h264',
        '--crf=16',
        '--pixel-format=yuv420p',
        '--concurrency=8',
      ]);
      run('ffmpeg', [
        '-y',
        '-v',
        'error',
        '-i',
        master,
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        preview,
      ]);
      console.log(`  原画：${master}\n  预览：${preview}`);
    }
  } finally {
    session.cleanup();
  }
} else if (mode === 'cover') {
  const [videoQuery] = rest;
  if (!videoQuery) {
    console.error('用法：npm run cover -- <片子id> [--only=16x9|4x3|9x16] [--content-dir=<目录>] [--out=<目录>]');
    process.exit(1);
  }
  const { video, paths } = resolveVideo(videoQuery, flags);
  const all = [
    ['', '16x9'],
    ['-4x3', '4x3'],
    ['-9x16', '9x16'],
  ];
  const want = flags.only ? all.filter(([, tag]) => tag === flags.only) : all;
  if (!want.length) {
    console.error(`--only 只接受 16x9 / 4x3 / 9x16，收到：${flags.only}`);
    process.exit(1);
  }
  const outDir = flags.out ? path.resolve(flags.out) : video.outDir;
  fs.mkdirSync(outDir, { recursive: true });

  const session = prepareRenderSession(video, paths, { keepStaging: Boolean(flags['keep-staging']) });
  try {
    logMounted(session);
    const serveUrl = await bundle({
      entryPoint: session.entryPath,
      publicDir: session.stagedPublicDir,
      webpackOverride: kitWebpackOverride,
    });
    const registered = new Set((await getCompositions(serveUrl)).map((c) => c.id));
    let rendered = 0;
    for (const [suffix, tag] of want) {
      const compId = `${video.id}-cover${suffix}`;
      if (!registered.has(compId)) {
        if (flags.only) {
          console.error(`找不到合成 ${compId}`);
          process.exit(1);
        }
        console.log(`skip ${compId}（未注册该比例）`);
        continue;
      }
      const composition = await selectComposition({ serveUrl, id: compId });
      const output = path.join(outDir, `${video.id}_cover_${tag}.png`);
      await renderStill({ serveUrl, composition, frame: 0, output });
      console.log('done', output);
      rendered++;
    }
    if (!rendered) {
      console.error(`找不到 ${video.id} 的任何封面合成`);
      process.exit(1);
    }
  } finally {
    session.cleanup();
  }
} else if (mode === 'guide') {
  const paths = getPaths(flags);
  const outDir = flags.out ? path.resolve(flags.out) : path.join(paths.scratchDir, 'guide');
  fs.mkdirSync(outDir, { recursive: true });
  const allGuides = [
    ['crop', 'kit-guide', 'safe-area.png'],
    ['interactive', 'kit-guide-interactive', 'interactive-safe-area.png'],
  ];
  const want = flags.only ? allGuides.filter(([tag]) => tag === flags.only) : allGuides;
  if (!want.length) {
    console.error(`--only 只接受 crop / interactive，收到：${flags.only}`);
    process.exit(1);
  }
  const serveUrl = await bundle({
    entryPoint: path.resolve(ROOT, 'src/index.ts'),
    publicDir: null,
    webpackOverride: kitWebpackOverride,
  });
  for (const [, compId, fileName] of want) {
    const composition = await selectComposition({ serveUrl, id: compId });
    const output = path.join(outDir, fileName);
    await renderStill({ serveUrl, composition, frame: 0, output });
    console.log('done', output);
  }
} else if (mode === 'stills') {
  const [videoQuery, rawOutDir, framesArg, ...variants] = rest;
  if (!videoQuery || !rawOutDir || !framesArg) {
    console.error(
      "用法：npm run stills -- <片子id> <输出目录|-> <帧号,逗号分隔> [--dir=h|v|both] [--safe-area] [--content-dir=<目录>] '<名称>={}' ...",
    );
    process.exit(1);
  }
  const { video, paths } = resolveVideo(videoQuery, flags);
  const chosen = await askDir(flags.dir);
  const tracks = chosen === 'both' ? ['h', 'v'] : [chosen];
  const frames = framesArg.split(',').map(Number);
  const outDir = rawOutDir === '-' ? video.scratchCheckDir : path.resolve(rawOutDir);
  fs.mkdirSync(outDir, { recursive: true });

  const session = prepareRenderSession(video, paths, { keepStaging: Boolean(flags['keep-staging']) });
  try {
    logMounted(session);
    const serveUrl = await bundle({
      entryPoint: session.entryPath,
      publicDir: session.stagedPublicDir,
      webpackOverride: kitWebpackOverride,
    });
    for (const key of tracks) {
      const surg = TRACKS[key].suffix;
      const tag = key === 'v' ? '_vert' : '';
      for (const v of variants.length ? variants : ['v={}']) {
        const i = v.indexOf('=');
        const name = v.slice(0, i);
        const inputProps = {
          bgm: 'none',
          ...(flags['safe-area'] ? { showSafeArea: true } : {}),
          ...JSON.parse(v.slice(i + 1)),
        };
        const composition = await selectComposition({ serveUrl, id: `${video.id}${surg}`, inputProps });
        for (const frame of frames) {
          const outFile = path.join(outDir, `${name}_${frame}${tag}.png`);
          await renderStill({ serveUrl, composition, frame, output: outFile, inputProps, scale: 0.5 });
          console.log('done', name, frame, tag || '(h)', '->', outFile);
        }
      }
    }
  } finally {
    session.cleanup();
  }
} else {
  console.error('用法：node scripts/render.mjs <video|cover|stills|guide> ...');
  process.exit(1);
}

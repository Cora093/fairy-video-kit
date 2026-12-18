// 启动 Remotion Studio：不传片子 id 时预览公开模板（src/index.ts）；
// 传入 <片子id> 时按该片子创建隔离 staging publicDir 与单期动态入口，避免加载其他期次大素材。
// 用法：
//   npm run studio
//   npm run studio -- <片子id> [--content-dir=<目录>]
import { spawnSync } from 'node:child_process';
import { ROOT, prepareRenderSession, resolveVideo, takeFlags } from './lib/resolve-video.mjs';

const { flags, rest } = takeFlags(process.argv.slice(2));
const [videoQuery, ...extraArgs] = rest;

if (!videoQuery) {
  const r = spawnSync('npx', ['remotion', 'studio', 'src/index.ts', ...extraArgs], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    cwd: ROOT,
  });
  process.exit(r.status ?? 0);
}

const { video, paths } = resolveVideo(videoQuery, flags);
const session = prepareRenderSession(video, paths, { keepStaging: Boolean(flags['keep-staging']) });
try {
  console.log(`▶ Studio 单期预览：${video.slug} (${video.id})`);
  console.log(`· 隔离 publicDir：${session.mounted.map((m) => m.label).join(', ') || '(空)'}`);
  const r = spawnSync(
    'npx',
    ['remotion', 'studio', session.entryPath, `--public-dir=${session.stagedPublicDir}`, ...extraArgs],
    { stdio: 'inherit', shell: process.platform === 'win32', cwd: ROOT },
  );
  process.exit(r.status ?? 0);
} finally {
  session.cleanup();
}

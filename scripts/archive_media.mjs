// 将已发布期次的活跃素材从 media/active/<slug> 迁入冷归档 media/archive/<slug>，并写入归档清单。
// 用法：npm run archive:media -- <片子id> [--content-dir=<目录>] [--media-dir=<目录>]
import fs from 'node:fs';
import path from 'node:path';
import { resolveVideo, takeFlags } from './lib/resolve-video.mjs';

const { flags, rest } = takeFlags(process.argv.slice(2));
const [videoQuery] = rest;
if (!videoQuery) {
  console.error('用法：npm run archive:media -- <片子id> [--content-dir=<目录>] [--media-dir=<目录>]');
  process.exit(1);
}

const { video, paths } = resolveVideo(videoQuery, flags);
const srcDir = path.join(paths.mediaDir, 'active', video.mediaKey);
if (!fs.existsSync(srcDir)) {
  console.error(`活跃素材目录不存在：${srcDir}`);
  process.exit(1);
}

const archiveRoot = path.join(paths.mediaDir, 'archive');
const dstDir = path.join(archiveRoot, video.mediaKey);
if (fs.existsSync(dstDir)) {
  console.error(`冷归档目标已存在，为防覆盖已中止：${dstDir}`);
  process.exit(1);
}

fs.mkdirSync(archiveRoot, { recursive: true });
fs.renameSync(srcDir, dstDir);

const manifestPath = path.join(dstDir, '_archive-manifest.json');
fs.writeFileSync(
  manifestPath,
  JSON.stringify(
    {
      id: video.id,
      slug: video.slug,
      archivedAt: new Date().toISOString(),
      source: path.relative(paths.root, srcDir),
      destination: path.relative(paths.root, dstDir),
    },
    null,
    2,
  ),
  'utf-8',
);
console.log(`已归档素材：${srcDir} -> ${dstDir}`);

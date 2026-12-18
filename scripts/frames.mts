// 查时间轴：打印各章节和每句台词的起始帧；给出「台词id:词」时，再打印该词读出的全局帧（截图核对用）
// 用法：npm run frames -- <片子id> [d01:默认暗色主题 ...] [--content-dir=<目录>]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveVideo, takeFlags } from './lib/resolve-video.mjs';

const { flags, rest } = takeFlags(process.argv.slice(2));
const [videoQuery, ...words] = rest;
if (!videoQuery) {
  console.error('用法：npm run frames -- <片子id> [台词id:词 ...] [--content-dir=<目录>]');
  process.exit(1);
}

const { video } = resolveVideo(videoQuery, flags);
const dataFile = path.join(video.videoDir, 'data.ts');
const data = await import(pathToFileURL(dataFile).href);
const tl = data.timeline;
const sec = (f: number) => `${(f / 60).toFixed(2)}s`;

console.log(`${video.slug} (${video.id}) | 总长 ${tl.total} 帧（${sec(tl.total)}）`);
for (const s of tl.scenes) console.log(`章节 ${s.id.padEnd(8)} ${String(s.from).padStart(5)}–${s.to}`);
for (const l of tl.lines) console.log(`${l.id.padEnd(4)} ${String(l.from).padStart(5)} +${l.dur}  ${l.text}`);
for (const w of words) {
  const [id, word] = w.split(':');
  const line = tl.lines.find((l: { id: string }) => l.id === id);
  if (!line) throw new Error(`没有台词 ${id}`);
  const f = line.from + data.sayAt(id, word);
  console.log(`${id}「${word}」 全局帧 ${f}（${sec(f)}）`);
}

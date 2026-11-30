// 同步一部片子的配音清单（纯 Node + ffmpeg，零 Python 依赖，支持任意 TTS 或真人录音）。
// 读取 public/videos/<片子id>/vo/<台词id>.(wav|mp3|m4a|ogg|flac|aac)，计算时长与 60fps 响度包络，
// 写入 src/videos/<片子id>/voManifest.json。缺少音频的句子按 4.5 字/秒估算时长并标记 placeholder。
// 用法：npm run vo:sync -- <片子id>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FPS = 60;
const SR = 24000;
const HOP = SR / FPS; // 每帧采样点数（400）
const EXTS = ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.aac'];

const [video] = process.argv.slice(2);
if (!video) {
  console.error('用法：npm run vo:sync -- <片子id>');
  process.exit(1);
}

const videoDir = path.resolve('src/videos', video);
const linesFile = path.join(videoDir, 'lines.json');
if (!fs.existsSync(linesFile)) {
  console.error(`找不到 ${linesFile}`);
  process.exit(1);
}

const lines = JSON.parse(fs.readFileSync(linesFile, 'utf-8'));
const voDir = path.resolve('public/videos', video, 'vo');

function findAudio(id) {
  if (!fs.existsSync(voDir)) return null;
  for (const ext of EXTS) {
    const p = path.join(voDir, `${id}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function analyzeAudio(filePath) {
  const res = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  if (res.error) {
    console.error(`无法执行 ffmpeg：${res.error.message}`);
    process.exit(1);
  }
  if (res.status !== 0) {
    console.error(`ffmpeg 解码失败（${filePath}）：${res.stderr?.toString() ?? ''}`);
    process.exit(res.status ?? 1);
  }
  const buf = res.stdout;
  const samples = Math.floor(buf.byteLength / 4);
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, samples);
  const seconds = Math.round((samples / SR) * 1000) / 1000;
  const frames = Math.floor(samples / HOP);
  const env = [];
  for (let i = 0; i < frames; i++) {
    let sumSq = 0;
    const base = i * HOP;
    for (let j = 0; j < HOP; j++) {
      const v = pcm[base + j];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / HOP + 1e-12);
    const db = 20 * Math.log10(rms);
    const norm = Math.min(1, Math.max(0, (db + 45) / 35)); // -45 dB → 0，-10 dB → 1
    env.push(Math.round(norm * 100) / 100);
  }
  return { seconds, env };
}

const outLines = {};
let real = 0;
for (const ln of lines) {
  const audio = findAudio(ln.id);
  if (audio) {
    const { seconds, env } = analyzeAudio(audio);
    outLines[ln.id] = { seconds, file: path.basename(audio), env };
    real++;
  } else {
    const chars = ln.text.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '').length;
    outLines[ln.id] = { seconds: Math.round(Math.max(1.2, chars / 4.5) * 1000) / 1000, env: [] };
  }
}

const manifest = {
  fps: FPS,
  placeholder: real < lines.length,
  lines: outLines,
};

const outFile = path.join(videoDir, 'voManifest.json');
fs.writeFileSync(outFile, JSON.stringify(manifest), 'utf-8');
console.log(`${video}: ${real}/${lines.length} 句有音频 -> ${path.relative(process.cwd(), outFile)}`);

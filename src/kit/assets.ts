// 静态素材自动探测：基于 Remotion 的 getStaticFiles()，缺省素材时不报错、自动走降级逻辑。
import { getStaticFiles, staticFile } from 'remotion';

const AUDIO_EXTS = ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.aac'];

function normalizePath(relPath: string): string {
  return relPath.replace(/\\/g, '/').replace(/^\/+/, '');
}

function publicNames(): Set<string> {
  const out = new Set<string>();
  for (const f of getStaticFiles()) {
    out.add(normalizePath(f.name));
  }
  return out;
}

/** 文件存在时返回 staticFile URL，否则返回 null */
export function resolveStaticFile(relPath: string): string | null {
  const norm = normalizePath(relPath);
  return publicNames().has(norm) ? staticFile(norm) : null;
}

/** 在 public/<dir>/ 下查找任意音频文件；优先匹配 preferredNames */
export function findAudioIn(dir: string, preferredNames: string[] = []): string | null {
  const prefix = `${normalizePath(dir).replace(/\/+$/, '')}/`;
  const names = publicNames();
  for (const name of preferredNames) {
    const key = prefix + name;
    if (names.has(key)) return staticFile(key);
  }
  const matches = [...names]
    .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/') && AUDIO_EXTS.some((ext) => k.toLowerCase().endsWith(ext)))
    .sort();
  return matches.length ? staticFile(matches[0]) : null;
}

/** 查找某部片子某句台词的配音音频（支持 wav/mp3/m4a/ogg/flac/aac） */
export function findVoFile(videoId: string, lineId: string, hintedFile?: string): string | null {
  const prefs = [
    ...(hintedFile ? [hintedFile] : []),
    ...AUDIO_EXTS.map((ext) => `${lineId}${ext}`),
  ];
  return findAudioIn(`videos/${videoId}/vo`, prefs);
}

/** 查找跨期共享素材（位于 media/active/shared/，渲染期挂载到 videos/shared/） */
export function resolveSharedMedia(relPath: string): string | null {
  const norm = normalizePath(relPath).replace(/^videos\/shared\//, '');
  return resolveStaticFile(`videos/shared/${norm}`);
}

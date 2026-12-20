// 时间轴与逐字对位：由台本和配音清单（voManifest.json）驱动，换配音或改台词时自动重排。
import { FPS } from './theme';
import { LANDSCAPE_INTERACTIVE_SECONDS } from './layout';

/** 台本里的一句（src/videos/<片子>/lines.json）。tts 是只给 TTS 念的写法，字幕仍用 text */
export interface Line<S extends string = string> {
  id: string;
  scene: S;
  text: string;
  tts?: string;
  /** 这句念完后额外停留的秒数，给画面留出演示时间 */
  pause?: number;
}

export interface TimedLine<S extends string = string> {
  id: string;
  scene: S;
  text: string;
  from: number; // 帧
  dur: number; // 帧
  env: number[]; // 60fps 响度包络（0..1），占位配音为空
  file?: string; // 对应 public/videos/<id>/vo/ 下的音频文件名（可选）
}

export interface SceneSpan<S extends string = string> {
  id: S;
  from: number;
  to: number;
}

export interface Timeline<S extends string = string> {
  placeholder: boolean;
  lines: TimedLine<S>[];
  scenes: SceneSpan<S>[];
  total: number;
}

export interface Gaps {
  leadIn: number; // 开机动画后第一句开始
  inScene: number; // 同场景句间停顿
  scene: number; // 换场停顿（转场发生在此区间）
  tail: number; // 最后一句后片尾停留
}

export interface VoLineEntry {
  seconds: number;
  env: number[];
  file?: string;
}

/** 配音清单（scripts/sync_vo.mjs 生成） */
export interface VoManifest {
  fps: number;
  placeholder: boolean;
  lines: Record<string, VoLineEntry>;
}

export type SayAt = (id: string, word: string) => number;

export function buildTimeline<S extends string>(src: Line<S>[], manifest: VoManifest, g: Gaps): Timeline<S> {
  const out: TimedLine<S>[] = [];
  let t = g.leadIn;
  let prevScene: string | null = null;
  for (const ln of src) {
    if (prevScene !== null) t += ln.scene === prevScene ? g.inScene : g.scene;
    const v = manifest.lines[ln.id];
    const dur = Math.round(v.seconds * FPS);
    out.push({ id: ln.id, scene: ln.scene, text: ln.text, from: t, dur, env: v.env, file: v.file });
    t += dur + Math.round((ln.pause ?? 0) * FPS);
    prevScene = ln.scene;
  }
  const total = t + g.tail;

  // 场景区间：从本场景首句前半个换场停顿开始，到下一场景开始
  const order: S[] = [];
  for (const l of out) if (!order.includes(l.scene)) order.push(l.scene);
  const scenes: SceneSpan<S>[] = order.map((id, i) => {
    const first = out.find((l) => l.scene === id)!;
    const from = i === 0 ? 0 : first.from - Math.round(g.scene / 2);
    return { id, from, to: total };
  });
  for (let i = 0; i < scenes.length - 1; i++) scenes[i].to = scenes[i + 1].from;

  return { placeholder: manifest.placeholder, lines: out, scenes, total };
}

/** 返回 sayAt(台词id, 词)：该词首字相对这句开头的帧数。
 *  没算逐字时间时按字数比例估算；台词里没有这个词时报错，避免静默错位 */
export function makeSayAt(lines: Line[], manifest: VoManifest, charTimes: Record<string, number[]> = {}): SayAt {
  const text: Record<string, string> = Object.fromEntries(lines.map((l) => [l.id, l.text]));
  return (id, word) => {
    const t0 = text[id];
    const i = t0?.indexOf(word) ?? -1;
    if (i < 0) throw new Error(`sayAt: ${id} 里找不到「${word}」`);
    const t = charTimes[id]?.[i] ?? (i / t0.length) * manifest.lines[id].seconds;
    return Math.round(t * FPS);
  };
}

/** 返回 cueAt("台词id:词")：该词读出的全局帧。锚点写法与 npm run frames 的参数一致，适合写进片子的数据文件 */
export function makeCueAt(tl: Timeline, sayAt: SayAt): (cue: string) => number {
  return (cue) => {
    const i = cue.indexOf(':');
    if (i < 0) throw new Error(`cueAt: 「${cue}」应写成「台词id:词」`);
    const id = cue.slice(0, i);
    const line = tl.lines.find((l) => l.id === id);
    if (!line) throw new Error(`cueAt: 找不到台词 ${id}`);
    return line.from + sayAt(id, cue.slice(i + 1));
  };
}

/** 当前帧的播报响度：真实配音用包络，占位配音用合成波形 */
export function talkAt(tl: Timeline, frame: number): number {
  for (const l of tl.lines) {
    if (frame >= l.from && frame < l.from + l.dur) {
      const k = frame - l.from;
      if (l.env.length) return l.env[Math.min(k, l.env.length - 1)];
      const ramp = Math.min(1, k / 6, (l.from + l.dur - frame) / 10);
      return Math.max(0, ramp) * (0.45 + 0.55 * Math.abs(Math.sin(frame * 0.31) * Math.sin(frame * 0.11 + 0.7)));
    }
  }
  return 0;
}

export function sceneOf<S extends string>(tl: Timeline<S>, id: S): SceneSpan<S> {
  return tl.scenes.find((s) => s.id === id)!;
}

export function linesOf<S extends string>(tl: Timeline<S>, scene: S): TimedLine<S>[] {
  return tl.lines.filter((l) => l.scene === scene);
}

export interface InteractiveWindow {
  /** 互动安全区起始帧（含） */
  from: number;
  /** 互动安全区结束帧（不含） */
  to: number;
  /** 时长（帧） */
  dur: number;
}

/**
 * 可选辅助：当本期计划在横屏片尾放平台外置互动组件时，确保片尾至少留足指定秒数（默认 5 秒 = 300 帧）。
 * 不修改原 Gaps 对象；无需片尾留白时直接不调用即可。
 */
export function withInteractiveTail(g: Gaps, seconds = LANDSCAPE_INTERACTIVE_SECONDS): Gaps {
  return { ...g, tail: Math.max(g.tail, Math.round(seconds * FPS)) };
}

/**
 * 计算片尾横屏互动安全区参考区间（默认取全片最后 5 秒 = 300 帧），并回报最后一句台词后的实际静默帧数。
 */
export function tailInteractiveWindow(
  tl: Timeline,
  seconds = LANDSCAPE_INTERACTIVE_SECONDS,
): InteractiveWindow & { tailFrames: number; hasFullTail: boolean } {
  const target = Math.round(seconds * FPS);
  const to = tl.total;
  const from = Math.max(0, to - target);
  const lastEnd = tl.lines.reduce((m, l) => Math.max(m, l.from + l.dur), 0);
  const tailFrames = Math.max(0, to - lastEnd);
  return { from, to, dur: to - from, tailFrames, hasFullTail: tailFrames >= target };
}

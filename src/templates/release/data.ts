// 版本速报示例的数据入口：台本 + 配音清单 → 时间轴；版本内容来自 release.json
import lines from './lines.json';
import manifest from './voManifest.json';
import meta from './meta.json';
import release from './release.json';
import { buildTimeline, Gaps, Line, makeCueAt, makeSayAt, tailInteractiveWindow, VoManifest } from '../../kit/timeline';
import { ReleaseData, releaseKeywords } from '../../kit/release';

export { meta };

/** hero / overview / 每项一章（c1…cN，与 release.json 的 items[].scene 对应）/ notice / outro */
export type SceneId = string;

// 按需留出横屏 5 秒外置互动区时，可从 ../../kit/timeline 引入 withInteractiveTail 包裹 GAPS（片尾留足 300 帧），或在某句台词加 pause: 5
const GAPS: Gaps = { leadIn: 60, inScene: 16, scene: 48, tail: 120 };

const LINES = lines as Line<SceneId>[];
const MANIFEST = manifest as VoManifest;

export const RELEASE = release as ReleaseData;
export const timeline = buildTimeline(LINES, MANIFEST, GAPS);
export const interactiveWindow = tailInteractiveWindow(timeline);
export const sayAt = makeSayAt(LINES, MANIFEST);
export const cueAt = makeCueAt(timeline, sayAt);

for (const id of ['hero', 'overview', 'notice', 'outro', ...RELEASE.items.map((i) => i.scene)]) {
  if (!timeline.scenes.some((s) => s.id === id)) throw new Error(`release: lines.json 缺少章节 ${id}`);
}

type EyePos = { x: number; y: number; size: number };
const EYE: Record<string, EyePos> = {
  hero: { x: 1500, y: 430, size: 340 },
  overview: { x: 1580, y: 560, size: 300 },
  outro: { x: 960, y: 340, size: 300 },
};
/** 电子瞳位置：逐项与注意事项章节统一停在左下角，换场时不移动 */
export const eyeOf = (scene: string): EyePos => EYE[scene] ?? { x: 320, y: 790, size: 200 };

/** 字幕高亮词 */
export const KEYWORDS = releaseKeywords(RELEASE);

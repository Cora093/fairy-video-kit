// 默认主题示例的数据入口：台本 + 配音清单 → 时间轴与 sayAt
import lines from './lines.json';
import manifest from './voManifest.json';
import meta from './meta.json';
import { buildTimeline, Gaps, Line, makeSayAt, tailInteractiveWindow, VoManifest } from '../../kit/timeline';
import type { Orient } from '../../kit/layout';

export { meta };

export type SceneId = 'intro' | 'showcase' | 'outro';

// 按需留出横屏 5 秒外置互动区时，可从 ../../kit/timeline 引入 withInteractiveTail 包裹 GAPS（片尾留足 300 帧），或在某句台词加 pause: 5
const GAPS: Gaps = { leadIn: 60, inScene: 16, scene: 48, tail: 120 };

const LINES = lines as Line<SceneId>[];
const MANIFEST = manifest as VoManifest;

export const timeline = buildTimeline(LINES, MANIFEST, GAPS);
export const interactiveWindow = tailInteractiveWindow(timeline);
export const sayAt = makeSayAt(LINES, MANIFEST);

/** 电子瞳在各章节的位置；换场时 30 帧内插值。横竖各一套：竖屏宽 1080，瞳要明显放大才撑得住构图 */
export const EYE_POS: Record<Orient, Record<SceneId, { x: number; y: number; size: number }>> = {
  landscape: {
    intro: { x: 960, y: 450, size: 380 },
    showcase: { x: 380, y: 610, size: 300 },
    outro: { x: 960, y: 340, size: 300 },
  },
  portrait: {
    intro: { x: 540, y: 700, size: 620 },
    showcase: { x: 858, y: 300, size: 200 },
    outro: { x: 540, y: 400, size: 380 },
  },
};

/** 镜头坐标：16:9 素材在竖屏只占约 1/3 高（607px），上方标题带、下方字幕带 */
export interface StageSlots {
  panel: { cx: number; cy: number; w: number; h: number };
  openingTitle: { top: number; size: number };
  clip: { x: number; y: number; w: number };
  tags: { y: number; x: number[] };
  burst: { x: number; y: number };
  voBadge: { right: number; top: number };
}

export const STAGE: Record<Orient, StageSlots> = {
  landscape: {
    panel: { cx: 960, cy: 490, w: 980, h: 660 },
    openingTitle: { top: 710, size: 78 },
    clip: { x: 760, y: 180, w: 1000 },
    tags: { y: 810, x: [920, 1260, 1600] },
    burst: { x: 960, y: 340 },
    voBadge: { right: 88, top: 84 },
  },
  portrait: {
    panel: { cx: 540, cy: 720, w: 820, h: 940 },
    openingTitle: { top: 1320, size: 82 },
    // 全幅通栏：1080×607，正好一屏的三分之一
    clip: { x: 0, y: 520, w: 1080 },
    tags: { y: 1240, x: [250, 540, 830] },
    burst: { x: 540, y: 430 },
    voBadge: { right: 32, top: 150 },
  },
};

/** 字幕高亮词 */
export const KEYWORDS = ['默认暗色主题', '时间轴', '台本驱动', '实机画面', '配音', '底乐', '第一部片子'];

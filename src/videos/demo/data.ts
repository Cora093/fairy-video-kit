// 默认主题示例的数据入口：台本 + 配音清单 → 时间轴与 sayAt
import lines from './lines.json';
import manifest from './voManifest.json';
import meta from './meta.json';
import { buildTimeline, Gaps, Line, makeSayAt, VoManifest } from '../../kit/timeline';

export { meta };

export type SceneId = 'intro' | 'showcase' | 'outro';

const GAPS: Gaps = { leadIn: 60, inScene: 16, scene: 48, tail: 120 };

const LINES = lines as Line<SceneId>[];
const MANIFEST = manifest as VoManifest;

export const timeline = buildTimeline(LINES, MANIFEST, GAPS);
export const sayAt = makeSayAt(LINES, MANIFEST);

/** 电子瞳在各章节的位置；换场时 30 帧内插值 */
export const EYE_POS: Record<SceneId, { x: number; y: number; size: number }> = {
  intro: { x: 960, y: 450, size: 380 },
  showcase: { x: 380, y: 610, size: 300 },
  outro: { x: 960, y: 340, size: 300 },
};

/** 字幕高亮词 */
export const KEYWORDS = ['默认暗色主题', '时间轴', '台本驱动', '实机画面', '配音', '底乐', '第一部片子'];

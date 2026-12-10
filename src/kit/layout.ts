// 双轨画幅令牌：横屏 1920×1080 / 竖屏 1080×1920 共用同一套组件。
// 组件内部用 useLayout() 读当前合成尺寸对应的令牌，不需要调用方传比例；
// 每部片子的镜头坐标（窗口位置、电子瞳走位等）由该片 data.ts 按 orient 各给一套。
import { useVideoConfig } from 'remotion';

export type Orient = 'landscape' | 'portrait';

export interface FilmLayout {
  orient: Orient;
  /** 画幅 */
  W: number;
  H: number;
  /** 左右安全边距 */
  margin: number;
  /** 章节标题 */
  title: { x: number; y: number; size: number; subSize: number; indexSize: number; barW: number; gap: number };
  /** 旁白字幕 */
  subtitle: { bottom: number; size: number; maxChars: number; speakerSize: number; gap: number };
  /** 成员墙 */
  wall: { cols: number; size: number; gap: number; x: number; y: number; badgeSize: number };
  /** 片尾卡 */
  outro: { sloganTop: number; cardTop: number; titleSize: number; subSize: number; logoSize: number; pillsSize: number; stacked: boolean };
  /** 四角 HUD */
  hud: { inset: number; size: number };
  /** 顶部步骤胶囊 */
  capsule: { top: number; size: number };
  /** 实机/截图窗口高宽比（16:9 素材恒定，占屏比例由宽度决定） */
  clip: { ratio: number };
}

export const LANDSCAPE: FilmLayout = {
  orient: 'landscape',
  W: 1920,
  H: 1080,
  margin: 120,
  title: { x: 120, y: 150, size: 64, subSize: 18, indexSize: 20, barW: 120, gap: 14 },
  subtitle: { bottom: 84, size: 48, maxChars: 20, speakerSize: 18, gap: 18 },
  wall: { cols: 11, size: 76, gap: 10, x: 790, y: 190, badgeSize: 32 },
  outro: { sloganTop: 640, cardTop: 600, titleSize: 76, subSize: 22, logoSize: 112, pillsSize: 26, stacked: false },
  hud: { inset: 40, size: 15 },
  capsule: { top: 92, size: 22 },
  clip: { ratio: 9 / 16 },
};

export const PORTRAIT: FilmLayout = {
  orient: 'portrait',
  W: 1080,
  H: 1920,
  margin: 64,
  // 竖屏 16:9 素材只占 607px 高（约 1/3 屏），标题带压在上方、字幕带压在下方
  title: { x: 64, y: 200, size: 58, subSize: 17, indexSize: 19, barW: 96, gap: 12 },
  subtitle: { bottom: 300, size: 54, maxChars: 13, speakerSize: 17, gap: 14 },
  wall: { cols: 4, size: 84, gap: 14, x: 351, y: 720, badgeSize: 28 },
  outro: { sloganTop: 620, cardTop: 720, titleSize: 64, subSize: 18, logoSize: 104, pillsSize: 22, stacked: true },
  hud: { inset: 30, size: 13 },
  capsule: { top: 150, size: 20 },
  clip: { ratio: 9 / 16 },
};

/** 按合成宽高判定轨道（宽 > 高 即横屏） */
export function layoutFor(width: number, height: number): FilmLayout {
  return width > height ? LANDSCAPE : PORTRAIT;
}

export function useLayout(): FilmLayout {
  const { width, height } = useVideoConfig();
  return layoutFor(width, height);
}

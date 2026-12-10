// 默认主题封面模板（16:9 与 4:3）：纯组件排版，不依赖外部图片，可按片子替换文字与标签
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FC, FF } from '../../kit/theme';
import { FairyStage } from '../../kit/FairyStage';
import { FairyEye } from '../../kit/FairyEye';

export type CoverAspect = '16:9' | '4:3' | '9:16';
export type CoverProps = {
  aspect: CoverAspect;
  titleTop?: string;
  titleMain?: string;
  tags?: string[];
};
export const COVER_SIZE: Record<CoverAspect, { width: number; height: number }> = {
  '16:9': { width: 1920, height: 1080 },
  '4:3': { width: 1440, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
};

const F = 600;
const INK = '#050A1C';

const LAYOUT: Record<
  CoverAspect,
  {
    title: { x: number; y: number; top: number; main: number };
    eye: { x: number; y: number; size: number };
    tags: { x: number; y: number; size: number; gap: number };
  }
> = {
  '16:9': {
    title: { x: 96, y: 150, top: 210, main: 340 },
    eye: { x: 1540, y: 420, size: 460 },
    tags: { x: 110, y: 860, size: 58, gap: 24 },
  },
  '4:3': {
    title: { x: 74, y: 140, top: 180, main: 280 },
    eye: { x: 1180, y: 400, size: 340 },
    tags: { x: 90, y: 850, size: 50, gap: 20 },
  },
  // 竖版：眼睛在上、标题在下、标签压底，避开平台底部的时长角标
  '9:16': {
    title: { x: 60, y: 1035, top: 200, main: 292 },
    eye: { x: 540, y: 600, size: 620 },
    tags: { x: 60, y: 1630, size: 52, gap: 18 },
  },
};

const Big: React.FC<{ text: string; size: number; color?: string; stroke?: number; spacing?: number }> = ({
  text,
  size,
  color = FC.white,
  stroke = 0.09,
  spacing = 4,
}) => {
  const base: React.CSSProperties = { fontFamily: FF.sans, fontSize: size, fontWeight: 900, letterSpacing: spacing, lineHeight: 1.08, whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: INK, WebkitTextStroke: `${size * stroke}px ${INK}`, textShadow: `0 ${size * 0.05}px 0 ${INK}, 0 0 ${size * 0.25}px rgba(0,0,0,0.6)` }}>{text}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color }}>{text}</div>
    </div>
  );
};

const Chip: React.FC<{ text: string; bg: string; color: string; size: number }> = ({ text, bg, color, size }) => (
  <div
    style={{
      fontFamily: FF.sans,
      fontSize: size,
      fontWeight: 900,
      color,
      background: bg,
      padding: `${size * 0.16}px ${size * 0.48}px`,
      transform: 'skewX(-10deg)',
      boxShadow: `0 0 0 5px ${INK}, 0 12px 30px rgba(0,0,0,0.5)`,
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);

export const Cover: React.FC<CoverProps> = ({
  aspect,
  titleTop = '默认主题',
  titleMain = '宣传片',
  tags = ['暗色风格', '时间轴', '组件化'],
}) => {
  const L = LAYOUT[aspect];
  return (
    <AbsoluteFill style={{ background: FC.night, overflow: 'hidden' }}>
      <FairyStage mode="dark" frame={F} />
      <div style={{ position: 'absolute', left: L.eye.x, top: L.eye.y, transform: 'translate(-50%, -50%)' }}>
        <FairyEye frame={F} size={L.eye.size} glow={1.3} blink={false} />
      </div>
      <div style={{ position: 'absolute', left: L.title.x, top: L.title.y, transform: 'rotate(-4deg)', transformOrigin: '0 50%' }}>
        <Big text={titleTop} size={L.title.top} />
        <div style={{ marginTop: -10 }}>
          <Big text={titleMain} size={L.title.main} color={FC.accent} spacing={8} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: L.tags.x,
          top: L.tags.y,
          display: 'flex',
          flexWrap: 'wrap',
          gap: L.tags.gap,
          maxWidth: COVER_SIZE[aspect].width - L.tags.x * 2,
        }}
      >
        {tags.map((t, i) => (
          <Chip key={t} text={t} bg={i % 2 ? '#2741D9' : FC.accent} color={i % 2 ? FC.white : INK} size={L.tags.size} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

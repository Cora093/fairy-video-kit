// 公共封面原语（16:9 / 4:3 / 9:16）：供模板与各期视频封面复用，避免业务片反向依赖 demo 示例。
import React from 'react';
import { FC, FF } from './theme';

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

export const INK = '#050A1C';

export const Big: React.FC<{ text: string; size: number; color?: string; stroke?: number; spacing?: number }> = ({
  text,
  size,
  color = FC.white,
  stroke = 0.09,
  spacing = 4,
}) => {
  const base: React.CSSProperties = {
    fontFamily: FF.sans,
    fontSize: size,
    fontWeight: 900,
    letterSpacing: spacing,
    lineHeight: 1.08,
    whiteSpace: 'nowrap',
  };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div
        style={{
          ...base,
          color: INK,
          WebkitTextStroke: `${size * stroke}px ${INK}`,
          textShadow: `0 ${size * 0.05}px 0 ${INK}, 0 0 ${size * 0.25}px rgba(0,0,0,0.6)`,
        }}
      >
        {text}
      </div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color }}>{text}</div>
    </div>
  );
};

export const Chip: React.FC<{ text: string; bg: string; color: string; size: number }> = ({ text, bg, color, size }) => (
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

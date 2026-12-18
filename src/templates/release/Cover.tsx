// 版本速报封面（16:9 / 4:3 / 9:16）：上行固定「版本速报」，下行为版本号，标签取前三个更新项
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FC } from '../../kit/theme';
import { FairyStage } from '../../kit/FairyStage';
import { FairyEye } from '../../kit/FairyEye';
import { Big, Chip, COVER_SIZE, CoverAspect, CoverProps, INK } from '../../kit/cover';
import { RELEASE } from './data';

export { COVER_SIZE };
export type { CoverAspect, CoverProps };

const F = 600;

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
    title: { x: 74, y: 140, top: 180, main: 230 },
    eye: { x: 1210, y: 420, size: 300 },
    tags: { x: 90, y: 850, size: 50, gap: 20 },
  },
  '9:16': {
    title: { x: 60, y: 1035, top: 190, main: 280 },
    eye: { x: 540, y: 600, size: 600 },
    tags: { x: 60, y: 1630, size: 50, gap: 18 },
  },
};

export const Cover: React.FC<CoverProps> = ({
  aspect,
  titleTop = '版本速报',
  titleMain = RELEASE.version,
  tags = RELEASE.items.slice(0, 3).map((i) => i.title),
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

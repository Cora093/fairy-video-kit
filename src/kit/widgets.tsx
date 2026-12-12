import React from 'react';
import { interpolate, random, spring, Easing } from 'remotion';
import { FC, FF, FPS } from './theme';
import { useLayout } from './layout';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 赛博校验爆发：冲击环 + 斜切碎片（替代彩带 Confetti） */
export const CyberBurst: React.FC<{ frame: number; x: number; y: number; count?: number }> = ({ frame, x, y, count = 30 }) => {
  if (frame < 0 || frame > 70) return null;
  const ringR = interpolate(frame, [0, 28], [40, 420], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ringO = interpolate(frame, [0, 28], [0.9, 0], clamp);
  const palette = [FC.cyan, FC.accent, FC.white, '#5B7CFF'];
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
      <div
        style={{
          position: 'absolute',
          left: -ringR,
          top: -ringR,
          width: ringR * 2,
          height: ringR * 2,
          borderRadius: '50%',
          border: `3px solid ${FC.cyan}`,
          opacity: ringO,
        }}
      />
      {new Array(count).fill(0).map((_, i) => {
        const ang = (i / count) * Math.PI * 2 + random(`ba${i}`) * 0.4;
        const dist = 180 + random(`bd${i}`) * 260;
        const p = interpolate(frame, [0, 34], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
        const o = interpolate(frame, [26, 60], [1, 0], clamp);
        const w = i % 2 === 0 ? 26 : 12;
        const h = i % 2 === 0 ? 6 : 12;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: Math.cos(ang) * dist * p - w / 2,
              top: Math.sin(ang) * dist * p - h / 2,
              width: w,
              height: h,
              background: palette[i % palette.length],
              opacity: o,
              transform: `rotate(${(ang * 180) / Math.PI + (i % 2 === 0 ? 0 : 45) + frame * 3}deg) skewX(-20deg)`,
              boxShadow: `0 0 10px ${palette[i % palette.length]}`,
            }}
          />
        );
      })}
    </div>
  );
};

/** 终端印章：倾斜砸落 + 落地微震 */
export const TerminalStamp: React.FC<{ frame: number; x: number; y: number; main: string; sub: string; dark?: boolean }> = ({
  frame,
  x,
  y,
  main,
  sub,
  dark = false,
}) => {
  if (frame < 0) return null;
  const s = spring({ frame, fps: FPS, config: { damping: 14, stiffness: 260, mass: 0.6 } });
  const scale = interpolate(s, [0, 1], [2.4, 1]);
  const opacity = interpolate(frame, [0, 4], [0, 1], clamp);
  const color = dark ? FC.accent : '#2741D9';
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(-7deg) scale(${scale})`,
        opacity,
        border: `5px solid ${color}`,
        padding: '14px 28px 12px',
        color,
        fontFamily: FF.sans,
        textAlign: 'center',
        borderRadius: 6,
        boxShadow: `inset 0 0 0 3px ${dark ? 'rgba(0,0,0,0.0)' : 'rgba(255,255,255,0.6)'}`,
        background: dark ? 'rgba(10,20,60,0.4)' : 'rgba(255,255,255,0.55)',
      }}
    >
      <div style={{ fontSize: 46, fontWeight: 900, letterSpacing: 6, lineHeight: 1.1 }}>{main}</div>
      <div style={{ fontFamily: FF.mono, fontSize: 18, fontWeight: 700, letterSpacing: 4, marginTop: 4 }}>{sub}</div>
    </div>
  );
};

/** 顶部步骤胶囊：标明当前流程位置 */
export const StepCapsule: React.FC<{ steps: string[]; active: number; opacity: number }> = ({ steps, active, opacity }) => {
  const L = useLayout();
  return (
    <div style={{ position: 'absolute', top: L.capsule.top, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 6,
          padding: 6,
          borderRadius: L.orient === 'portrait' ? 28 : 999,
          background: 'rgba(12,22,64,0.72)',
          border: '1px solid rgba(143,184,255,0.35)',
          backdropFilter: 'blur(8px)',
          maxWidth: L.W - L.margin * 2,
        }}
      >
        {steps.map((s, i) => {
          const on = i === active;
          const done = i < active;
          return (
            <div
              key={s}
              style={{
                fontFamily: FF.sans,
                fontSize: L.capsule.size,
                fontWeight: 700,
                padding: `${L.capsule.size * 0.36}px ${L.capsule.size}px`,
                borderRadius: 999,
                color: on ? FC.night : done ? FC.cyan : 'rgba(190,210,255,0.6)',
                background: on ? FC.cyan : 'transparent',
                boxShadow: on ? `0 0 18px ${FC.cyan}` : 'none',
              }}
            >
              <span style={{ fontFamily: FF.mono, marginRight: 8, opacity: 0.8 }}>{String(i + 1).padStart(2, '0')}</span>
              {s}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 官方风格斜切分格面板（蓝色径向渐变 + 像素扫描纹理） */
export const SlantPanel: React.FC<{
  cx: number;
  cy: number;
  w: number;
  h: number;
  reveal: number; // 0..1 斜向擦入
  children?: React.ReactNode;
}> = ({ cx, cy, w, h, reveal, children }) => {
  const sl = 0.09; // 斜切比例
  const r = Math.max(0, Math.min(1, reveal));
  // 擦入：右边界从左向右推进
  const right = r * (1 + sl);
  const topRight = Math.max(sl * 100, Math.min(100, right * 100));
  const bottomRight = Math.max(0, Math.min(100 - sl * 100, (right - sl) * 100));
  const clip = `polygon(${sl * 100}% 0%, ${topRight}% 0%, ${bottomRight}% 100%, 0% 100%)`;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        filter: 'drop-shadow(0 0 2px rgba(220,232,255,0.9)) drop-shadow(0 20px 60px rgba(10,30,140,0.6))',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: clip,
          background: `radial-gradient(circle at 50% 48%, ${FC.panelCore} 0%, ${FC.panelMid} 42%, ${FC.panelEdge} 100%)`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 6px), radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1.5px)',
            backgroundSize: 'auto, 10px 10px',
            mixBlendMode: 'screen',
          }}
        />
        {children}
      </div>
    </div>
  );
};

import React from 'react';
import { AbsoluteFill, random } from 'remotion';
import { FC, FF } from './theme';
import { useLayout } from './layout';

/**
 * H.D.D. 双模舞台：暗模（深空钴蓝 + CRT 扫描线）/ 浅模（冷白工程网格）
 * 包含漂浮微粒（十字准星、菱形、遥测码）与四角 HUD。
 */
export type StageMode = 'dark' | 'light';

const TELEMETRY = ['SYNC 99.8%', '0x7F3A', 'HDD::LINK', 'ETH-03', 'PWR 1.02', 'NODE 6/6', '0xFA12', 'LAT 12ms'];

export interface FairyStageProps {
  mode: StageMode;
  frame: number;
  hudTopLeft?: string;
  hudTopRight?: string;
  hudBottomLeft?: string;
}

export const FairyStage: React.FC<FairyStageProps> = ({
  mode,
  frame,
  hudTopLeft = 'H.D.D. // SYSTEM',
  hudTopRight = 'FAIRY-III',
  hudBottomLeft = 'VIDEO KIT · DEFAULT THEME',
}) => {
  const dark = mode === 'dark';
  const ink = dark ? 'rgba(170,200,255,' : 'rgba(30,50,110,';
  const L = useLayout();

  return (
    <AbsoluteFill style={{ background: dark ? FC.night : FC.paper, overflow: 'hidden' }}>
      {/* 底色光斑 */}
      <AbsoluteFill
        style={{
          background: dark
            ? 'radial-gradient(1100px 700px at 30% 45%, rgba(40,70,220,0.35), transparent 70%), radial-gradient(900px 600px at 85% 80%, rgba(56,189,248,0.12), transparent 70%)'
            : 'radial-gradient(900px 600px at 88% 10%, rgba(56,189,248,0.22), transparent 70%), radial-gradient(900px 600px at 8% 95%, rgba(47,91,255,0.16), transparent 70%)',
        }}
      />
      {/* 点阵网格 */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${ink}${dark ? 0.16 : 0.22}) 1.2px, transparent 1.6px)`,
          backgroundSize: '28px 28px',
          backgroundPosition: `0 ${(frame * 0.15) % 28}px`,
        }}
      />
      {/* CRT 扫描线 + 滚动光带（仅暗模） */}
      {dark && (
        <>
          <AbsoluteFill
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 4px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: 180,
              top: ((frame * 3.2) % 1500) - 200,
              background: 'linear-gradient(180deg, transparent, rgba(120,170,255,0.06), transparent)',
            }}
          />
        </>
      )}

      <Particles frame={frame} dark={dark} W={L.W} H={L.H} />
      <Hud frame={frame} dark={dark} topLeft={hudTopLeft} topRight={hudTopRight} bottomLeft={hudBottomLeft} inset={L.hud.inset} size={L.hud.size} />
    </AbsoluteFill>
  );
};

const Particles: React.FC<{ frame: number; dark: boolean; W: number; H: number }> = ({ frame, dark, W, H }) => {
  const color = dark ? '#AFC8FF' : '#3A4E8C';
  const span = H + 100;
  return (
    <>
      {new Array(24).fill(0).map((_, i) => {
        const x0 = random(`px${i}`) * W;
        const y0 = random(`py${i}`) * H;
        const vy = 0.18 + random(`pv${i}`) * 0.35;
        const vx = (random(`pw${i}`) - 0.5) * 0.12;
        const y = (((y0 - frame * vy) % span) + span) % span - 50;
        const x = x0 + frame * vx;
        const kind = i % 3;
        let opacity = 0.12 + random(`po${i}`) * 0.16;
        // 数字闪烁：偶发 1 帧变暗
        if (random(`pf${i}-${Math.floor(frame / 5)}`) < 0.05) opacity *= 0.25;
        const common: React.CSSProperties = { position: 'absolute', left: x, top: y, color, opacity, fontFamily: FF.mono };
        if (kind === 0) return <div key={i} style={{ ...common, fontSize: 22, fontWeight: 400 }}>+</div>;
        if (kind === 1)
          return (
            <div
              key={i}
              style={{ ...common, width: 9, height: 9, border: `1.5px solid ${color}`, transform: 'rotate(45deg)' }}
            />
          );
        return (
          <div key={i} style={{ ...common, fontSize: 13, letterSpacing: 1 }}>
            {TELEMETRY[i % TELEMETRY.length]}
          </div>
        );
      })}
    </>
  );
};

const Hud: React.FC<{
  frame: number;
  dark: boolean;
  topLeft: string;
  topRight: string;
  bottomLeft: string;
  inset: number;
  size: number;
}> = ({ frame, dark, topLeft, topRight, bottomLeft, inset, size }) => {
  const c = dark ? 'rgba(190,210,255,0.55)' : 'rgba(20,35,80,0.55)';
  const sec = frame / 60;
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(Math.floor(sec % 60)).padStart(2, '0');
  const tc = `T+${mm}:${ss}.${String(Math.floor((sec % 1) * 100)).padStart(2, '0')}`;
  const label: React.CSSProperties = { position: 'absolute', fontFamily: FF.mono, fontSize: size, letterSpacing: 2, color: c };
  const arm = Math.round(inset * 0.85);
  const text = inset + arm;
  const bracket = (style: React.CSSProperties) => (
    <div style={{ position: 'absolute', width: arm, height: arm, borderColor: c, borderStyle: 'solid', borderWidth: 0, ...style }} />
  );
  const dotOn = Math.floor(frame / 30) % 2 === 0;
  return (
    <>
      {bracket({ left: inset, top: inset, borderLeftWidth: 2, borderTopWidth: 2 })}
      {bracket({ right: inset, top: inset, borderRightWidth: 2, borderTopWidth: 2 })}
      {bracket({ left: inset, bottom: inset, borderLeftWidth: 2, borderBottomWidth: 2 })}
      {bracket({ right: inset, bottom: inset, borderRightWidth: 2, borderBottomWidth: 2 })}
      <div style={{ ...label, left: text, top: inset + size * 0.66 }}>{topLeft}</div>
      <div style={{ ...label, right: text, top: inset + size * 0.66 }}>
        {topRight} <span style={{ color: dotOn ? FC.cyan : c }}>●</span> ONLINE
      </div>
      <div style={{ ...label, left: text, bottom: inset + size * 0.8 }}>{bottomLeft}</div>
      <div style={{ ...label, right: text, bottom: inset + size * 0.8 }}>{tc}</div>
    </>
  );
};

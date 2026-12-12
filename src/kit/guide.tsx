// 裁切安全区指引用图：横屏录制素材放进竖屏成片时，哪些像素能活下来。
// 以 <Still id="kit-guide"> 渲染成一张 1920×1080 的 PNG，发给录素材的人照着录。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FairyStage } from './FairyStage';
import { FC, FF } from './theme';

const SRC_W = 1920;
const SRC_H = 1080;
/** 16:9 源画面裁成 9:16 输出时保留的中央列宽（源像素） */
const SAFE_COL_W = Math.round((SRC_H * 9) / 16); // 608
const SAFE_COL_W_720 = Math.round((720 * 9) / 16); // 405
const SRC_W_720 = 1280;

const chip: React.CSSProperties = {
  fontFamily: FF.mono,
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 1,
  padding: '4px 9px',
  borderRadius: 5,
  whiteSpace: 'nowrap',
};

const Label: React.FC<{ text: string; color: string; style?: React.CSSProperties }> = ({ text, color, style }) => (
  <div style={{ ...chip, color, background: 'rgba(5,10,28,0.9)', border: `1px solid ${color}`, ...style }}>{text}</div>
);

const Rule: React.FC<{ n: string; children: React.ReactNode }> = ({ n, children }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
    <div style={{ ...chip, fontSize: 13, color: FC.night, background: FC.accent, border: 'none', padding: '3px 7px', marginTop: 1 }}>{n}</div>
    <div style={{ fontFamily: FF.sans, fontSize: 17, fontWeight: 600, color: 'rgba(214,228,255,0.92)', lineHeight: 1.5, maxWidth: 720 }}>{children}</div>
  </div>
);

export const SafeAreaGuide: React.FC = () => {
  // 左：录制端 16:9 框；右：成片端 9:16 框（总宽 1050 + 150 + 360 = 1560，左右各留 180px）
  const lx = 180;
  const ly = 224;
  const lw = 1050;
  const lh = (lw * SRC_H) / SRC_W;
  const s = lw / SRC_W;
  const safeW = SAFE_COL_W * s;
  const safeL = lx + lw / 2 - safeW / 2;
  const visW = lw * 0.6;
  const visH = lh * 0.6;
  const visL = lx + (lw - visW) / 2;
  const visT = ly + (lh - visH) / 2;
  const edge = lw * 0.05;

  // 右：成片端 9:16 框
  const rw = 360;
  const rh = (rw * 1920) / 1080;
  const rx = lx + lw + 150;
  const ry = 188;
  const t = rh / 1920; // 竖屏像素 → 图内像素（面板内相对坐标）
  const band = (y: number) => y * t;

  return (
    <AbsoluteFill style={{ background: FC.night }}>
      <FairyStage mode="dark" frame={0} hudBottomLeft="SAFE AREA GUIDE · VIDEO KIT" hudTopRight="VIDEO KIT" />

      <div style={{ position: 'absolute', left: lx, top: 86, fontFamily: FF.sans, fontSize: 44, fontWeight: 900, color: FC.white, letterSpacing: 3 }}>
        裁切安全区指引
      </div>
      <div style={{ position: 'absolute', left: lx, top: 146, fontFamily: FF.sans, fontSize: 19, fontWeight: 600, color: 'rgba(190,210,255,0.8)' }}>
        横屏录制的实机片段放进竖屏成片：整幅等比缩到 1080 宽，只占 607px 高；上下由标题与字幕占据。
      </div>

      {/* ① 录制端 */}
      <div style={{ position: 'absolute', left: lx, top: ly - 40, display: 'flex', gap: 12, alignItems: 'center' }}>
        <Label text="① 录制端" color={FC.cyan} />
        <div style={{ fontFamily: FF.mono, fontSize: 14, color: 'rgba(190,210,255,0.7)' }}>1920×1080 · 60fps · 静音 · 模糊隐私信息</div>
      </div>

      <div style={{ position: 'absolute', left: lx, top: ly, width: lw, height: lh, border: `3px solid ${FC.cyan}`, boxSizing: 'border-box' }} />
      <div
        style={{
          position: 'absolute',
          left: lx + edge,
          top: ly + edge,
          width: lw - edge * 2,
          height: lh - edge * 2,
          border: '1.5px dashed rgba(143,184,255,0.35)',
          boxSizing: 'border-box',
        }}
      />
      <div style={{ position: 'absolute', left: lx + edge + 10, top: ly + edge + 10, fontFamily: FF.mono, fontSize: 13, color: 'rgba(143,184,255,0.65)' }}>
        四周 5% 禁止放信息
      </div>

      {/* 中央竖条 = 竖屏裁切保留区 */}
      <div
        style={{
          position: 'absolute',
          left: safeL,
          top: ly,
          width: safeW,
          height: lh,
          border: `3px dashed ${FC.accent}`,
          background: 'rgba(255,138,31,0.08)',
          boxSizing: 'border-box',
        }}
      />
      <Label
        text={`竖屏裁切安全区 ${SAFE_COL_W}×${SRC_H}`}
        color={FC.accent}
        style={{ position: 'absolute', left: safeL + safeW / 2, top: ly + 14, transform: 'translateX(-50%)' }}
      />

      {/* 中央 60% 第一视觉区 */}
      <div
        style={{
          position: 'absolute',
          left: visL,
          top: visT,
          width: visW,
          height: visH,
          border: '2px solid rgba(56,189,248,0.7)',
          boxSizing: 'border-box',
        }}
      />
      <Label text="第一视觉区 · 中央 60%" color={FC.cyan} style={{ position: 'absolute', left: visL + 12, top: visT + 12 }} />

      <div style={{ position: 'absolute', left: lx, top: ly + lh + 12, display: 'flex', gap: 10 }}>
        <Label text={`源 ${SRC_W}×${SRC_H}`} color="rgba(190,210,255,0.75)" />
        <Label text={`安全区宽 ${SAFE_COL_W}px`} color={FC.accent} />
        <Label text={`两侧各丢 ${Math.round((SRC_W - SAFE_COL_W) / 2)}px`} color="rgba(190,210,255,0.75)" />
      </div>
      {/* ② 成片端 */}
      <div style={{ position: 'absolute', left: rx, top: ry - 40, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Label text="② 成片端" color={FC.cyan} />
        <div style={{ fontFamily: FF.mono, fontSize: 14, color: 'rgba(190,210,255,0.7)' }}>1080×1920</div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: rx,
          top: ry,
          width: rw,
          height: rh,
          border: '2px solid rgba(143,184,255,0.6)',
          background: 'rgba(10,20,56,0.5)',
          boxSizing: 'border-box',
        }}
      >
        {/* 标题带 */}
        <div style={{ position: 'absolute', left: 8, right: 8, top: band(180), height: band(430) - band(180), border: '1.5px dashed rgba(143,184,255,0.5)', boxSizing: 'border-box' }} />
        <div style={{ position: 'absolute', left: 14, top: band(192), fontFamily: FF.sans, fontSize: 13, fontWeight: 700, color: 'rgba(190,210,255,0.85)' }}>标题带 180–430</div>

        {/* 画面带：16:9 全幅通栏 = 607px 高 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: band(520),
            width: rw,
            height: band(1127) - band(520),
            border: `2px solid ${FC.accent}`,
            background: 'rgba(255,138,31,0.14)',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ position: 'absolute', left: 10, top: band(520) + 8, fontFamily: FF.mono, fontSize: 12, fontWeight: 700, color: FC.accent }}>实机 16:9 通栏 1080×607</div>
        <div style={{ position: 'absolute', left: 10, top: band(520) + 30, fontFamily: FF.sans, fontSize: 12, color: 'rgba(255,220,190,0.9)' }}>约 1/3 屏 · 不裁切</div>

        {/* 字幕带（对应 PORTRAIT.subtitle.bottom = 300 → 底边 y=1620） */}
        <div style={{ position: 'absolute', left: 8, right: 8, top: band(1450), height: band(1620) - band(1450), border: '1.5px dashed rgba(143,184,255,0.5)', boxSizing: 'border-box' }} />
        <div style={{ position: 'absolute', left: 14, top: band(1458), fontFamily: FF.sans, fontSize: 13, fontWeight: 700, color: 'rgba(190,210,255,0.85)' }}>字幕带 1450–1620</div>

        {/* 平台 UI 遮挡区 */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: band(1700), bottom: 0, background: 'rgba(255,77,109,0.16)', borderTop: `1.5px dashed ${FC.warn}`, boxSizing: 'border-box' }} />
        <div style={{ position: 'absolute', left: 10, top: band(1700) + 8, fontFamily: FF.sans, fontSize: 12, fontWeight: 700, color: FC.warn }}>平台 UI / 手势区</div>
        <div style={{ position: 'absolute', left: 10, top: band(1700) + 28, fontFamily: FF.sans, fontSize: 11, color: 'rgba(255,180,195,0.9)' }}>底部约 220px 不放信息</div>
      </div>

      {/* 规则：两列四则 */}
      <div style={{ position: 'absolute', left: lx, top: 880, width: 760 }}>
        <Rule n="01">画面内文字按源分辨率 ≥48px 写，缩到 1080 宽后才够看成片 27px；更小的一律不要依赖。</Rule>
        <Rule n="02">关键数值、任务进度、UI 判定点放中央 60%，两侧各约 656px 在裁切与缩略预览里会丢。</Rule>
      </div>
      <div style={{ position: 'absolute', left: lx + 800, top: 880, width: 760 }}>
        <Rule n="03">竖屏通栏只占 607px 高（约 1/3 屏）：上方 520px 给标题，下方 793px 给字幕与手势区。</Rule>
        <Rule n="04">录 {SRC_W_720}×720 时同规则等比缩小：裁切安全区宽 {SAFE_COL_W_720}px，可读字号线 32px。</Rule>
      </div>

    </AbsoluteFill>
  );
};

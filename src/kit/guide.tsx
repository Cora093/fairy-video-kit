// 安全区指引与预览辅助层：
// 1. SafeAreaGuide（<Still id="kit-guide">）：横屏录制素材放进竖屏成片时的裁切安全区指引；
// 2. LandscapeInteractiveGuide（<Still id="kit-guide-interactive">）：横屏 5 秒平台外置互动组件安全区与 2 选项投票指引（按需留出）；
// 3. InteractiveSafeOverlay：横屏视频开发/审片用的外置互动安全区可视化叠加层（默认关闭，正式成片不导出）。
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { FairyStage } from './FairyStage';
import {
  InteractivePoll,
  LANDSCAPE_INTERACTIVE_FRAMES,
  LANDSCAPE_INTERACTIVE_SAFE,
  LANDSCAPE_INTERACTIVE_SECONDS,
  SafeRect,
  useLayout,
} from './layout';
import { FC, FF, FPS } from './theme';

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

// ---------------------------------------------------------------- 横屏 5 秒互动组件安全区预览叠加层

export interface InteractiveSafeOverlayProps {
  /** 是否显示辅助线；默认 false，正式成片严禁开启 */
  show?: boolean;
  /** 当前全局帧；省略时自动读取 useCurrentFrame() */
  frame?: number;
  /** 互动安全区起始帧；省略时默认取全片最后 durationFrames 帧 */
  from?: number;
  /** 互动安全区时长帧数；默认 5 秒（300 帧 @ 60fps） */
  durationFrames?: number;
  /** 是否仅在互动时间窗内显示完整避让框（默认 true；false 可全片常驻查看空间坐标） */
  onlyInWindow?: boolean;
  /** 可选：核对期在右侧互动区叠放 2 选项问答投票示意卡，仅作构图核对 */
  pollPreview?: InteractivePoll;
}

const DEFAULT_POLL_PREVIEW: InteractivePoll = {
  question: '平台外置投票占位（不画进成片）',
  options: ['选项 A：示例观点一', '选项 B：示例观点二'],
  placement: '右侧互动区 · 5s',
};

const rectStyle = (r: SafeRect, scale = 1, ox = 0, oy = 0): React.CSSProperties => ({
  position: 'absolute',
  left: ox + r.x * scale,
  top: oy + r.y * scale,
  width: r.w * scale,
  height: r.h * scale,
  boxSizing: 'border-box',
});

/**
 * 横屏 16:9（1920×1080）平台互动组件安全区预览层。
 * 默认关闭（show=false）且仅在横屏轨道渲染，确保正式成片与竖屏不受影响。
 */
export const InteractiveSafeOverlay: React.FC<InteractiveSafeOverlayProps> = ({
  show = false,
  frame: frameProp,
  from,
  durationFrames = LANDSCAPE_INTERACTIVE_FRAMES,
  onlyInWindow = true,
  pollPreview,
}) => {
  const L = useLayout();
  const currentFrame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  if (!show || L.orient !== 'landscape') return null;

  const frame = frameProp ?? currentFrame;
  const safeDur = Math.max(1, Math.round(durationFrames));
  const activeFrom = from ?? Math.max(0, durationInFrames - safeDur);
  const activeTo = activeFrom + safeDur;
  const inWindow = frame >= activeFrom && frame < activeTo;
  const { contentSafe, widgetRight, widgetBottom, playerBar } = LANDSCAPE_INTERACTIVE_SAFE;
  const poll = pollPreview ?? DEFAULT_POLL_PREVIEW;

  if (onlyInWindow && !inWindow) {
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 22,
            transform: 'translateX(-50%)',
            ...chip,
            color: FC.cyan,
            background: 'rgba(5,10,28,0.88)',
            border: `1px solid ${FC.cyan}`,
          }}
        >
          互动安全区预览已开 · 窗口 F{activeFrom}–{activeTo}（{(safeDur / fps).toFixed(1)}s）· 当前帧未进入
        </div>
      </AbsoluteFill>
    );
  }

  const remainSec = Math.max(0, (activeTo - frame) / fps).toFixed(1);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* 顶部状态提示 */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 20,
          transform: 'translateX(-50%)',
          ...chip,
          fontSize: 15,
          color: FC.night,
          background: FC.accent,
          border: 'none',
          boxShadow: '0 4px 18px rgba(0,0,0,0.45)',
        }}
      >
        横屏互动安全区预览 · {(safeDur / fps).toFixed(1)}s（F{activeFrom}–{activeTo}）
        {inWindow ? ` · 剩余 ${remainSec}s` : ' · 常驻预览'} · 正式成片不导出
      </div>

      {/* 核心内容安全区 */}
      <div
        style={{
          ...rectStyle(contentSafe),
          border: '2px dashed rgba(56,189,248,0.85)',
          background: 'rgba(56,189,248,0.04)',
          borderRadius: 10,
        }}
      >
        <Label
          text={`核心内容安全区 ${contentSafe.w}×${contentSafe.h}（放标题 / Logo / 核心画面）`}
          color={FC.cyan}
          style={{ position: 'absolute', left: 12, top: 12 }}
        />
      </div>

      {/* 右侧互动组件预留区 */}
      <div
        style={{
          ...rectStyle(widgetRight),
          border: `2.5px dashed ${FC.accent}`,
          background: 'rgba(255,138,31,0.12)',
          borderRadius: 12,
        }}
      >
        <Label
          text={`右侧互动组件预留区 ${widgetRight.w}×${widgetRight.h}`}
          color={FC.accent}
          style={{ position: 'absolute', left: 12, top: 12 }}
        />
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            top: 52,
            fontFamily: FF.sans,
            fontSize: 15,
            fontWeight: 700,
            color: 'rgba(255,228,200,0.92)',
            lineHeight: 1.45,
          }}
        >
          推荐给平台后台外置组件（三连 / 关注 / 关联视频 / 投票）留白
        </div>
        {/* 2 选项投票卡占位示意 */}
        <div
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 24,
            padding: '16px 18px',
            borderRadius: 10,
            background: 'rgba(5,10,28,0.82)',
            border: '1.5px dashed rgba(255,138,31,0.75)',
          }}
        >
          <div style={{ fontFamily: FF.mono, fontSize: 12, fontWeight: 700, color: FC.accent, letterSpacing: 1 }}>
            POLL PREVIEW · 2 OPTIONS
          </div>
          <div style={{ fontFamily: FF.sans, fontSize: 18, fontWeight: 800, color: FC.white, marginTop: 8, lineHeight: 1.35 }}>
            {poll.question}
          </div>
          {poll.options.map((opt, idx) => (
            <div
              key={idx}
              style={{
                marginTop: 10,
                padding: '9px 12px',
                borderRadius: 7,
                background: 'rgba(56,189,248,0.12)',
                border: '1px solid rgba(143,184,255,0.45)',
                fontFamily: FF.sans,
                fontSize: 15,
                fontWeight: 700,
                color: 'rgba(230,240,255,0.95)',
              }}
            >
              {opt}
            </div>
          ))}
        </div>
      </div>

      {/* 底部备选互动/三连条预留区 */}
      <div
        style={{
          ...rectStyle(widgetBottom),
          border: '2px dashed rgba(255,138,31,0.8)',
          background: 'rgba(255,138,31,0.08)',
          borderRadius: 10,
        }}
      >
        <Label
          text={`备选底部互动区 ${widgetBottom.w}×${widgetBottom.h}（三连/关注条 · 互动段无字幕时可用）`}
          color={FC.accent}
          style={{ position: 'absolute', left: 12, top: 12 }}
        />
      </div>

      {/* 底部播放器控制条禁区 */}
      <div
        style={{
          ...rectStyle(playerBar),
          background: 'rgba(255,77,109,0.18)',
          borderTop: `2px dashed ${FC.warn}`,
        }}
      >
        <Label
          text={`底部播放器控制条禁区（底边 ${playerBar.h}px 不放关键信息）`}
          color={FC.warn}
          style={{ position: 'absolute', left: 24, top: 14 }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 横屏 5 秒互动组件安全区静态指引图（<Still id="kit-guide-interactive">）

export const LandscapeInteractiveGuide: React.FC = () => {
  const lx = 140;
  const ly = 210;
  const lw = 1040;
  const lh = (lw * SRC_H) / SRC_W; // 585
  const s = lw / SRC_W;

  const rx = lx + lw + 50; // 1230
  const ry = ly;
  const rw = 1920 - rx - 140; // 550

  const { contentSafe, widgetRight, widgetBottom, playerBar } = LANDSCAPE_INTERACTIVE_SAFE;

  return (
    <AbsoluteFill style={{ background: FC.night }}>
      <FairyStage mode="dark" frame={0} hudBottomLeft="INTERACTIVE SAFE GUIDE · 5S · 16:9" hudTopRight="VIDEO KIT" />

      <div style={{ position: 'absolute', left: lx, top: 72, fontFamily: FF.sans, fontSize: 42, fontWeight: 900, color: FC.white, letterSpacing: 2 }}>
        横屏 {LANDSCAPE_INTERACTIVE_SECONDS} 秒互动组件安全区指引
      </div>
      <div style={{ position: 'absolute', left: lx, top: 128, fontFamily: FF.sans, fontSize: 18, fontWeight: 600, color: 'rgba(190,210,255,0.82)' }}>
        投票与互动组件均在平台后台外置添加（不画进视频）；横屏 16:9 可按需留出约 {LANDSCAPE_INTERACTIVE_SECONDS} 秒（{LANDSCAPE_INTERACTIVE_FRAMES} 帧 @ {FPS}fps）避开核心信息。
      </div>

      {/* ① 空间避让示意 */}
      <div style={{ position: 'absolute', left: lx, top: ly - 38, display: 'flex', gap: 12, alignItems: 'center' }}>
        <Label text="① 空间避让区" color={FC.cyan} />
        <div style={{ fontFamily: FF.mono, fontSize: 14, color: 'rgba(190,210,255,0.72)' }}>1920×1080 横屏专用（竖屏不叠加此规范）</div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: lx,
          top: ly,
          width: lw,
          height: lh,
          border: `2.5px solid ${FC.cyan}`,
          background: 'rgba(10,20,56,0.55)',
          boxSizing: 'border-box',
        }}
      >
        {/* 核心内容安全区 */}
        <div
          style={{
            ...rectStyle(contentSafe, s),
            border: '2px dashed rgba(56,189,248,0.85)',
            background: 'rgba(56,189,248,0.06)',
            borderRadius: 6,
          }}
        >
          <Label text="核心内容安全区 1160×660" color={FC.cyan} style={{ position: 'absolute', left: 10, top: 10, fontSize: 13 }} />
          <div style={{ position: 'absolute', left: 12, top: 46, fontFamily: FF.sans, fontSize: 15, fontWeight: 700, color: 'rgba(210,230,255,0.9)' }}>
            标题 / Logo / 品牌卡 / 主视觉优先落在此区
          </div>
          <div style={{ position: 'absolute', left: 12, top: 74, fontFamily: FF.mono, fontSize: 12, color: 'rgba(160,195,255,0.75)' }}>
            x: 120–1280 · y: 120–780
          </div>
        </div>

        {/* 右侧互动组件预留区 */}
        <div
          style={{
            ...rectStyle(widgetRight, s),
            border: `2px dashed ${FC.accent}`,
            background: 'rgba(255,138,31,0.14)',
            borderRadius: 8,
          }}
        >
          <Label text="右侧互动区 480×620" color={FC.accent} style={{ position: 'absolute', left: 8, top: 8, fontSize: 12 }} />
          <div style={{ position: 'absolute', left: 10, right: 10, top: 42, fontFamily: FF.sans, fontSize: 12, fontWeight: 700, color: 'rgba(255,228,200,0.92)', lineHeight: 1.4 }}>
            平台后台外置：三连 / 关注 / 投票
          </div>
          <div
            style={{
              position: 'absolute',
              left: 10,
              right: 10,
              bottom: 12,
              padding: '10px 10px',
              borderRadius: 6,
              background: 'rgba(5,10,28,0.85)',
              border: '1px dashed rgba(255,138,31,0.75)',
            }}
          >
            <div style={{ fontFamily: FF.mono, fontSize: 10, color: FC.accent, fontWeight: 700 }}>平台外置投票示意（非画面）</div>
            <div style={{ fontFamily: FF.sans, fontSize: 12, color: FC.white, fontWeight: 700, marginTop: 4 }}>Q: 引导性问题？</div>
            <div style={{ marginTop: 6, padding: '4px 7px', borderRadius: 4, background: 'rgba(56,189,248,0.15)', fontFamily: FF.sans, fontSize: 11, color: FC.white }}>
              A. 选项一
            </div>
            <div style={{ marginTop: 5, padding: '4px 7px', borderRadius: 4, background: 'rgba(56,189,248,0.15)', fontFamily: FF.sans, fontSize: 11, color: FC.white }}>
              B. 选项二
            </div>
          </div>
        </div>

        {/* 底部备选互动区 */}
        <div
          style={{
            ...rectStyle(widgetBottom, s),
            border: '2px dashed rgba(255,138,31,0.8)',
            background: 'rgba(255,138,31,0.1)',
            borderRadius: 6,
          }}
        >
          <Label text="备选底部互动区 1200×144（无字幕停留段可用）" color={FC.accent} style={{ position: 'absolute', left: 10, top: 10, fontSize: 12 }} />
        </div>

        {/* 底部播放器控制条禁区 */}
        <div
          style={{
            ...rectStyle(playerBar, s),
            background: 'rgba(255,77,109,0.2)',
            borderTop: `1.5px dashed ${FC.warn}`,
          }}
        >
          <div style={{ position: 'absolute', left: 12, top: 10, fontFamily: FF.sans, fontSize: 13, fontWeight: 700, color: FC.warn }}>
            底部播放器控制条禁区（y: 960–1080，底边 120px 不放信息）
          </div>
        </div>
      </div>

      {/* ② 时间预留 & 投票设计卡 */}
      <div style={{ position: 'absolute', left: rx, top: ry - 38, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Label text="② 时间窗与投票规范" color={FC.accent} />
      </div>

      {/* 卡片 1：时间轴 5s 预算 */}
      <div
        style={{
          position: 'absolute',
          left: rx,
          top: ry,
          width: rw,
          height: 255,
          padding: '18px 22px',
          borderRadius: 10,
          background: 'rgba(10,20,56,0.72)',
          border: '1.5px solid rgba(143,184,255,0.45)',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontFamily: FF.sans, fontSize: 20, fontWeight: 900, color: FC.white }}>时间轴预留（按需留出约 5 秒）</div>
        <div style={{ display: 'flex', gap: 6, marginTop: 14, height: 38 }}>
          <div
            style={{
              flex: 3,
              borderRadius: 6,
              background: 'rgba(56,189,248,0.18)',
              border: '1px solid rgba(56,189,248,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FF.sans,
              fontSize: 14,
              fontWeight: 700,
              color: FC.white,
            }}
          >
            正片 + 旁白（T 秒）
          </div>
          <div
            style={{
              flex: 1.35,
              borderRadius: 6,
              background: 'rgba(255,138,31,0.22)',
              border: `1.5px dashed ${FC.accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FF.mono,
              fontSize: 13,
              fontWeight: 800,
              color: FC.accent,
            }}
          >
            按需 5s · 300f
          </div>
        </div>
        <div style={{ marginTop: 14, fontFamily: FF.sans, fontSize: 15, color: 'rgba(214,228,255,0.9)', lineHeight: 1.65 }}>
          <div>• 看每期内容与投放情况决定：片尾留白、中段留白或不留</div>
          <div>• 片尾需 5s 可包 withInteractiveTail(GAPS)；中段可用 pause: 5</div>
          <div>• 审片核对加 --safe-area 预览；正式成片不导出辅助线</div>
        </div>
      </div>

      {/* 卡片 2：引导性问答投票 */}
      <div
        style={{
          position: 'absolute',
          left: rx,
          top: ry + 275,
          width: rw,
          height: 310,
          padding: '18px 22px',
          borderRadius: 10,
          background: 'rgba(10,20,56,0.72)',
          border: '1.5px solid rgba(255,138,31,0.55)',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: FF.sans, fontSize: 20, fontWeight: 900, color: FC.white }}>引导性问答投票</div>
          <Label text="平台外置 · 1 题 2 选项" color={FC.accent} style={{ fontSize: 12 }} />
        </div>
        <div style={{ marginTop: 10, fontFamily: FF.sans, fontSize: 14, color: 'rgba(190,210,255,0.82)', lineHeight: 1.55 }}>
          由平台后台添加（不画进成片），文案记入 publish.md；无需求标「无」。
        </div>
        <div
          style={{
            marginTop: 12,
            padding: '12px 14px',
            borderRadius: 8,
            background: 'rgba(5,10,28,0.8)',
            border: '1px solid rgba(143,184,255,0.3)',
            fontFamily: FF.mono,
            fontSize: 13,
            color: 'rgba(220,235,255,0.92)',
            lineHeight: 1.75,
          }}
        >
          <div>问题：你剪辑横屏最常卡在哪一步？</div>
          <div style={{ color: FC.cyan }}>选项 A：写台本与配音对位</div>
          <div style={{ color: FC.cyan }}>选项 B：排版动效与出图核对</div>
          <div style={{ color: FC.accent }}>投放：片尾 5s 右侧互动区</div>
        </div>
      </div>

      {/* 底部规则：两列四则 */}
      <div style={{ position: 'absolute', left: lx, top: 836, width: 780 }}>
        <Rule n="01">互动组件与投票均在平台后台外置添加，视频按需留出约 5 秒（300 帧）避让即可。</Rule>
        <Rule n="02">投放互动卡时避开右侧区（x: 1320–1800）或底部区（y: 800–944），底边 120px 禁放。</Rule>
      </div>
      <div style={{ position: 'absolute', left: lx + 820, top: 836, width: 780 }}>
        <Rule n="03">OutroScene 支持按需设 compact-top（让底部）或 shift-left（让右侧），默认居中不变。</Rule>
        <Rule n="04">每期可配 1 个引导性问答投票（2 选项）记入 publish.md，平台后台配置，无则标无。</Rule>
      </div>
    </AbsoluteFill>
  );
};

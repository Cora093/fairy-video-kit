// 各部片子共用的场景零件：转场淡入淡出、章节标题、截图窗、实机录像窗、标签、音效，以及通用成员墙与片尾卡。
import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, Easing } from 'remotion';
import { FC, accentA, FF, FPS } from './theme';
import { useLayout } from './layout';
import { resolveStaticFile } from './assets';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const outCubic = Easing.out(Easing.cubic);

export interface LocalLine {
  from: number; // 相对场景起点
  dur: number;
}

export interface SceneProps {
  frame: number; // 场景内局部帧
  dur: number; // 场景总帧数
  lines: LocalLine[];
  index?: string; // 场景序号
}

/** 场景淡入淡出包装 */
export const SceneFade: React.FC<{ frame: number; dur: number; children: React.ReactNode; fadeIn?: number; fadeOut?: number }> = ({
  frame,
  dur,
  children,
  fadeIn = 14,
  fadeOut = 14,
}) => {
  const o = Math.min(
    fadeIn ? interpolate(frame, [0, fadeIn], [0, 1], clamp) : 1,
    fadeOut ? interpolate(frame, [dur - fadeOut, dur], [1, 0], clamp) : 1,
  );
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** 左上角场景标题：序号 + 中文标题 + 英文副标 */
export const SceneTitle: React.FC<{ frame: number; index: string; title: string; sub: string; light?: boolean }> = ({
  frame,
  index,
  title,
  sub,
  light = false,
}) => {
  const p = interpolate(frame, [4, 22], [0, 1], { ...clamp, easing: outCubic });
  const bar = interpolate(frame, [0, 16], [0, 1], { ...clamp, easing: outCubic });
  const L = useLayout();
  const t = L.title;
  return (
    <div style={{ position: 'absolute', left: t.x, top: t.y, opacity: p, transform: `translateX(${(1 - p) * -40}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: t.gap }}>
        <div
          style={{
            fontFamily: FF.mono,
            fontSize: t.indexSize,
            fontWeight: 800,
            color: FC.night,
            background: FC.cyan,
            padding: '4px 10px',
            transform: 'skewX(-10deg)',
          }}
        >
          {index}
        </div>
        <div style={{ height: 3, width: t.barW * bar, background: FC.cyan }} />
      </div>
      <div
        style={{
          fontFamily: FF.sans,
          fontSize: t.size,
          fontWeight: 900,
          color: light ? FC.ink : FC.white,
          marginTop: 14,
          letterSpacing: 2,
          textShadow: light ? 'none' : '0 0 24px rgba(56,130,248,0.45)',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: FF.mono,
          fontSize: t.subSize,
          letterSpacing: L.orient === 'portrait' ? 4 : 5,
          color: light ? FC.inkMuted : 'rgba(190,210,255,0.7)',
          marginTop: 6,
          maxWidth: L.W - t.x * 2,
        }}
      >
        {sub}
      </div>
    </div>
  );
};

/** 截图窗口：圆角 + 发光描边 + 可选 3D 倾斜；缺图时自动渲染暗色占位框 */
export const ShotWindow: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  ratio: number; // 高/宽
  frame: number;
  tilt?: number;
  children?: React.ReactNode;
}> = ({ src, x, y, w, ratio, frame, tilt = 0, children }) => {
  const s = spring({ frame, fps: FPS, config: { damping: 18, stiffness: 110 } });
  const imgSrc = resolveStaticFile(src);
  const name = src.split('/').pop() ?? src;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: w * ratio, perspective: 1800 }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 14,
          overflow: 'hidden',
          opacity: s,
          transform: `translateX(${(1 - s) * 220}px) rotateY(${tilt * s}deg)`,
          transformOrigin: '0% 50%',
          boxShadow: '0 0 0 1.5px rgba(143,184,255,0.55), 0 30px 80px rgba(0,8,40,0.7)',
          background: FC.night,
        }}
      >
        {imgSrc ? (
          <Img src={imgSrc} style={{ width: '100%', height: '100%', display: 'block' }} />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              background: 'radial-gradient(circle at 50% 45%, rgba(47,91,255,0.22), rgba(5,10,28,0.96) 72%)',
              border: '1.5px dashed rgba(143,184,255,0.32)',
              borderRadius: 14,
            }}
          >
            <div style={{ fontFamily: FF.sans, fontSize: 26, fontWeight: 800, color: FC.white }}>此处可放截图：{name}</div>
            <div style={{ fontFamily: FF.mono, fontSize: 15, color: 'rgba(190,210,255,0.72)' }}>public/{src}</div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

/** 浮动标签：斜切胶囊 */
export const Tag: React.FC<{ text: string; x: number; y: number; frame: number; at: number; accent?: string }> = ({
  text,
  x,
  y,
  frame,
  at,
  accent = FC.cyan,
}) => {
  const s = spring({ frame: frame - at, fps: FPS, config: { damping: 12, stiffness: 180 } });
  if (frame < at) return null;
  const bob = Math.sin((frame - at) * 0.05) * 4;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + bob,
        transform: `translate(-50%, -50%) scale(${s}) skewX(-8deg)`,
        fontFamily: FF.sans,
        fontSize: 34,
        fontWeight: 900,
        color: FC.night,
        background: accent,
        padding: '10px 26px',
        boxShadow: `0 0 0 3px ${FC.night}, 0 0 0 5px ${accent}, 0 12px 30px rgba(0,0,0,0.45)`,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

/** 在场景内某帧播放一次内置音效 */
export const Sfx: React.FC<{ at: number; file: string; volume?: number }> = ({ at, file, volume = 0.6 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90}>
    <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume} />
  </Sequence>
);

// ---------------------------------------------------------------- 成员 / 贡献者墙（可选头像，缺省自动用首字母徽章）
export interface WallItem {
  login: string;
  avatar_local?: string;
}

const AVATAR_TONES = ['#152B6E', '#123A63', '#1D2963', '#153B56', '#242B68'];

function avatarInitials(login: string): string {
  const clean = login.replace(/[^A-Za-z0-9\u4e00-\u9fff]/g, '');
  return (clean.slice(0, 2) || login.slice(0, 2) || '?').toUpperCase();
}

export const OpenScene: React.FC<
  SceneProps & {
    items?: WallItem[];
    title?: string;
    sub?: string;
    badges?: string[];
  }
> = ({ frame, dur, index = '06', items = [], title = '开放 · 协作', sub = 'OPEN & COLLABORATIVE', badges }) => {
  const L = useLayout();
  const { cols, size, gap, x: ox, y: oy, badgeSize } = L.wall;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const badgeList = badges ?? ['开源共建', ...(items.length ? [`${items.length} 位贡献者`] : [])];
  return (
    <SceneFade frame={frame} dur={dur}>
      <SceneTitle frame={frame} index={index} title={title} sub={sub} />
      {items.map((c, i) => {
        const x = i % cols;
        const y = Math.floor(i / cols);
        const at = 4 + random(`av-${i}`) * 40;
        const s = spring({ frame: frame - at, fps: FPS, config: { damping: 13, stiffness: 200 } });
        const imgSrc = c.avatar_local ? resolveStaticFile(c.avatar_local) : null;
        const baseStyle: React.CSSProperties = {
          position: 'absolute',
          left: ox + x * (size + gap),
          top: oy + y * (size + gap),
          width: size,
          height: size,
          borderRadius: 14,
          transform: `scale(${s})`,
          boxShadow: '0 0 0 2px rgba(143,184,255,0.5)',
        };
        if (imgSrc) {
          return <Img key={c.login} src={imgSrc} style={baseStyle} />;
        }
        return (
          <div
            key={c.login}
            style={{
              ...baseStyle,
              background: `linear-gradient(145deg, ${AVATAR_TONES[i % AVATAR_TONES.length]}, #0A1438)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: '0 4px',
            }}
          >
            <span style={{ fontFamily: FF.mono, fontSize: 24, fontWeight: 800, color: FC.cyan, lineHeight: 1 }}>{avatarInitials(c.login)}</span>
            <span
              style={{
                fontFamily: FF.mono,
                fontSize: 10,
                color: 'rgba(200,220,255,0.72)',
                marginTop: 5,
                maxWidth: size - 10,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {c.login}
            </span>
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          ...(L.orient === 'portrait'
            ? { left: L.margin, right: L.margin, justifyContent: 'center' }
            : { left: ox, maxWidth: L.W - ox - L.margin }),
          top: oy + rows * (size + gap) + (L.orient === 'portrait' ? 44 : 26),
          display: 'flex',
          flexWrap: 'wrap',
          gap: L.orient === 'portrait' ? 12 : 18,
        }}
      >
        {badgeList.map((b, i) => {
          const s = spring({ frame: frame - 30 - i * 10, fps: FPS, config: { damping: 14, stiffness: 160 } });
          return (
            <div
              key={b}
              style={{
                fontFamily: FF.sans,
                fontSize: badgeSize,
                fontWeight: 900,
                color: i === 0 ? FC.night : FC.white,
                background: i === 0 ? FC.accent : '#2741D9',
                padding: `${badgeSize * 0.3}px ${badgeSize * 0.8}px`,
                transform: `skewX(-8deg) scale(${s})`,
              }}
            >
              {b}
            </div>
          );
        })}
      </div>
    </SceneFade>
  );
};

// ---------------------------------------------------------------- 片尾（口号 + 品牌卡，全部参数化）
/** 横屏片尾为平台外置互动组件（三连/关注/投票，在平台后台添加）按需让位的布局模式；竖屏下自动忽略 */
export type OutroInteractiveLayout = 'default' | 'compact-top' | 'shift-left';

export const OutroScene: React.FC<
  SceneProps & {
    dark?: boolean;
    sloganTop?: React.ReactNode;
    sloganBottom?: React.ReactNode;
    title?: string;
    subtitle?: string;
    logoSrc?: string;
    pills?: string[];
    /** 横屏互动安全区布局：default 保持原居中位；compact-top 上收留出底部互动区；shift-left 左对齐留出右侧互动区 */
    interactiveLayout?: OutroInteractiveLayout;
  }
> = ({
  frame,
  lines,
  dark = true,
  sloganTop,
  sloganBottom,
  title = '项目名称',
  subtitle = 'DEFAULT THEME · VIDEO KIT',
  logoSrc,
  pills = ['官网 / 仓库链接', '开源 · 轻量', 'Remotion 工作流'],
  interactiveLayout = 'default',
}) => {
  const ink = dark ? FC.white : FC.ink;
  const mark = dark ? FC.accent : '#2741D9';
  const L = useLayout();
  const O = L.outro;
  const landscapeMode: OutroInteractiveLayout = L.orient === 'landscape' ? interactiveLayout : 'default';
  const shiftLeft = landscapeMode === 'shift-left';
  const compactTop = landscapeMode === 'compact-top';
  const sloganTopY = compactTop ? Math.min(O.sloganTop, 540) : O.sloganTop;
  const cardTopY = compactTop ? 515 : shiftLeft ? 540 : O.cardTop;
  const cardRight = shiftLeft ? 640 : L.margin;
  const cardMaxW = L.W - L.margin - cardRight;
  const sloganSize = O.titleSize - 4;
  const l0 = lines[0];
  const l1 = lines[1] ?? lines[0];
  const hasSlogan = lines.length >= 2 && (sloganTop || sloganBottom);
  const slogan = hasSlogan ? interpolate(frame, [l0.from - 6, l0.from + 12], [0, 1], { ...clamp, easing: outCubic }) : 0;
  const sloganOut = hasSlogan ? interpolate(frame, [l1.from - 10, l1.from + 6], [1, 0], clamp) : 0;
  const cardFrom = hasSlogan ? l1.from : l0.from;
  const card = spring({ frame: frame - cardFrom, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const resolvedLogo = logoSrc ? resolveStaticFile(logoSrc) : null;

  return (
    <AbsoluteFill>
      {hasSlogan && (
        <div
          style={{
            position: 'absolute',
            left: L.margin,
            right: cardRight,
            top: sloganTopY,
            textAlign: shiftLeft ? 'left' : 'center',
            opacity: slogan * sloganOut,
            transform: `translateY(${(1 - slogan) * 30}px)`,
            fontFamily: FF.sans,
            fontWeight: 900,
            color: ink,
          }}
        >
          <div style={{ fontSize: sloganSize, letterSpacing: 4 }}>{sloganTop}</div>
          <div style={{ fontSize: sloganSize, letterSpacing: 4, marginTop: 6 }}>{sloganBottom}</div>
        </div>
      )}

      {frame >= cardFrom - 4 && (
        <div
          style={{
            position: 'absolute',
            left: L.margin,
            right: cardRight,
            top: cardTopY,
            display: 'flex',
            flexDirection: 'column',
            alignItems: shiftLeft ? 'flex-start' : 'center',
            opacity: card,
            transform: `translateY(${(1 - card) * 30}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: O.stacked ? 'column' : 'row',
              alignItems: 'center',
              gap: O.stacked ? 22 : 28,
            }}
          >
            {resolvedLogo ? (
              <Img
                src={resolvedLogo}
                style={{ width: O.logoSize, height: O.logoSize, borderRadius: O.logoSize * 0.23, boxShadow: '0 10px 30px rgba(20,40,120,0.25)' }}
              />
            ) : (
              <div
                style={{
                  width: O.logoSize * 0.86,
                  height: O.logoSize * 0.86,
                  borderRadius: O.logoSize * 0.21,
                  background: `linear-gradient(145deg, ${FC.panelCore}, ${FC.panelEdge})`,
                  boxShadow: `0 0 0 2px ${FC.cyan}, 0 12px 32px rgba(20,40,120,0.45)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FF.mono,
                  fontSize: O.logoSize * 0.36,
                  fontWeight: 900,
                  color: FC.white,
                }}
              >
                {title.slice(0, 1)}
              </div>
            )}
            <div style={{ textAlign: O.stacked ? 'center' : 'left' }}>
              <div style={{ fontFamily: FF.sans, fontSize: O.titleSize, fontWeight: 900, color: ink, letterSpacing: 2, lineHeight: 1.1 }}>{title}</div>
              <div
                style={{
                  fontFamily: FF.mono,
                  fontSize: O.subSize,
                  letterSpacing: 4,
                  color: dark ? 'rgba(200,220,255,0.7)' : FC.inkMuted,
                  marginTop: 8,
                  maxWidth: cardMaxW,
                }}
              >
                {subtitle}
              </div>
            </div>
          </div>
          {pills.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: shiftLeft ? 'flex-start' : 'center',
                gap: O.stacked ? 12 : 16,
                marginTop: compactTop ? 24 : O.stacked ? 30 : 34,
                maxWidth: cardMaxW,
              }}
            >
              {pills.map((t, i) => (
                <div
                  key={t}
                  style={{
                    fontFamily: FF.sans,
                    fontSize: O.pillsSize,
                    fontWeight: 800,
                    padding: `${O.pillsSize * 0.38}px ${O.pillsSize * 0.92}px`,
                    borderRadius: 999,
                    color: i === 0 ? (dark ? '#0B1452' : FC.white) : ink,
                    background: i === 0 ? mark : dark ? 'rgba(143,184,255,0.10)' : 'rgba(39,65,217,0.08)',
                    border: i === 0 ? 'none' : dark ? '2px solid rgba(143,184,255,0.4)' : '2px solid rgba(39,65,217,0.35)',
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

/** 实机录像窗口：at 起入场并从头播放（场景局部帧）；缺失录像文件时自动渲染暗色占位框 */
export const ClipWindow: React.FC<{
  src: string;
  frame: number;
  at: number;
  x: number;
  y: number;
  w: number;
  label: string;
  /** 窗口高宽比，默认 9/16（16:9 素材）；传 1 可做方形窗 */
  ratio?: number;
  /** 标签放右下角（录像左下角有调试日志时用） */
  labelRight?: boolean;
  children?: React.ReactNode;
}> = ({ src, frame, at, x, y, w, label, ratio, labelRight, children }) => {
  const L = useLayout();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps: FPS, config: { damping: 18, stiffness: 120 } });
  const clipSrc = resolveStaticFile(src);
  const clipName = src.split('/').pop() ?? src;
  const h = w * (ratio ?? L.clip.ratio);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 14,
        overflow: 'hidden',
        opacity: s,
        transform: `translateY(${(1 - s) * 60}px) scale(${0.94 + 0.06 * s})`,
        boxShadow: `0 0 0 2px ${accentA(0.8)}, 0 30px 80px rgba(0,8,40,0.7)`,
        background: '#050A1C',
      }}
    >
      {clipSrc ? (
        <Sequence from={at} layout="none">
          <OffthreadVideo src={clipSrc} muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </Sequence>
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at 50% 42%, rgba(47,91,255,0.22), rgba(5,10,28,0.96) 72%)',
            backgroundImage:
              'radial-gradient(circle at 50% 42%, rgba(47,91,255,0.22), rgba(5,10,28,0.96) 72%), linear-gradient(rgba(56,189,248,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.07) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 40px 40px, 40px 40px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            padding: '0 40px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 18,
              borderRadius: 10,
              border: '1.5px dashed rgba(143,184,255,0.32)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 999,
              border: `2px solid ${FC.cyan}`,
              background: 'rgba(10,20,56,0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 26px rgba(56,189,248,0.32)',
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path d="M8 5.5L19 12L8 18.5V5.5Z" fill={FC.cyan} />
            </svg>
          </div>
          <div style={{ fontFamily: FF.sans, fontSize: 28, fontWeight: 800, color: FC.white, letterSpacing: 1 }}>
            此处可放实机片段：{clipName}
          </div>
          <div style={{ fontFamily: FF.mono, fontSize: 16, color: 'rgba(190,210,255,0.72)', letterSpacing: 1 }}>
            public/{src}
          </div>
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          ...(labelRight ? { right: 14 } : { left: 14 }),
          bottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontFamily: FF.mono,
          fontSize: 18,
          fontWeight: 800,
          letterSpacing: 2,
          color: FC.white,
          background: 'rgba(5,10,28,0.8)',
          padding: '5px 12px',
          borderRadius: 6,
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: 5, background: clipSrc ? '#FF3B3B' : FC.cyan, opacity: 0.5 + 0.5 * Math.sin(frame * 0.25) }} />
        {clipSrc ? label : `${label} · 占位`}
      </div>
      {children}
    </div>
  );
};

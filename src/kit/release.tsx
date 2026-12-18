// 版本速报模板：版本号主视觉 + 更新路径、更新一览、逐项更新卡 + 左侧进度栏、注意事项。
// 内容由各片的 release.json（ReleaseData）驱动，锚点统一写成「台词id:词」，用 timeline.ts 的 makeCueAt 换算帧。
import React from 'react';
import { interpolate, spring, Easing } from 'remotion';
import { FC, FF, FPS } from './theme';
import { ClipWindow, ShotWindow } from './scene';
import { TerminalStamp } from './widgets';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const outCubic = Easing.out(Easing.cubic);
const pad2 = (n: number) => String(n).padStart(2, '0');

export type ChangeKind = 'new' | 'improve' | 'fix';

/** 更新类型配色：新增 = 活力橙，优化 = 青，修复 = 淡蓝；注意事项固定告警红 */
export const CHANGE_KIND: Record<ChangeKind | 'notice', { label: string; en: string; color: string }> = {
  new: { label: '新增', en: 'NEW', color: FC.accent },
  improve: { label: '优化', en: 'IMPROVED', color: FC.cyan },
  fix: { label: '修复', en: 'FIXED', color: FC.glow },
  notice: { label: '注意', en: 'NOTICE', color: FC.warn },
};

/** 锚点：「台词id:词」，该词读出时触发 */
export type Cue = string;

export interface ReleaseRoute {
  who: string; // 新用户 / 老用户
  how: string; // 官网下载 / 重启自动更新
  hint?: string; // 网址或菜单路径
  cue: Cue;
}
export interface ReleaseItem {
  scene: string; // 对应 lines.json 的章节 id
  kind: ChangeKind;
  title: string;
  desc: string;
  /** public/ 下的录像（mp4/webm/mov）或截图；缺文件时自动渲染占位框 */
  media?: string;
  cue: Cue;
}
export interface ReleaseNotice {
  text: string;
  hint?: string;
  cue: Cue;
}
export interface ReleaseData {
  product: string;
  productEn: string;
  version: string;
  date: string;
  cues: { version: Cue; stamp: Cue; items: Cue; notices: Cue };
  routes: ReleaseRoute[];
  items: ReleaseItem[];
  notices: ReleaseNotice[];
  outro: { subtitle: string; pills: string[] };
  /** 额外的字幕高亮词；锚点词会自动加入 */
  keywords?: string[];
}

/** 字幕高亮词：版本号 + 全部锚点词 + 额外词 */
export function releaseKeywords(d: ReleaseData): string[] {
  const word = (c: Cue) => c.slice(c.indexOf(':') + 1);
  const cues = [d.cues.version, ...d.routes.map((r) => r.cue), ...d.items.map((i) => i.cue), ...d.notices.map((n) => n.cue)];
  return [...new Set([...cues.map(word), ...(d.keywords ?? [])])];
}

const tint = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const KindChip: React.FC<{ kind: ChangeKind | 'notice'; size?: number; en?: boolean }> = ({ kind, size = 24, en = false }) => {
  const k = CHANGE_KIND[kind];
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: size * 0.4,
        fontFamily: FF.sans,
        fontSize: size,
        fontWeight: 900,
        color: FC.night,
        background: k.color,
        padding: `${size * 0.12}px ${size * 0.5}px`,
        transform: 'skewX(-10deg)',
        whiteSpace: 'nowrap',
      }}
    >
      {k.label}
      {en && <span style={{ fontFamily: FF.mono, fontSize: size * 0.62, letterSpacing: 2 }}>{k.en}</span>}
    </div>
  );
};

/** 开场：产品名 + 大号版本号 + 「已发布」印章 + 新老用户两条更新路径（场景局部帧） */
export const ReleaseHero: React.FC<{
  frame: number;
  data: ReleaseData;
  versionAt: number;
  stampAt: number;
  routeAts: number[];
}> = ({ frame, data, versionAt, stampAt, routeAts }) => {
  const head = interpolate(frame, [4, 22], [0, 1], { ...clamp, easing: outCubic });
  const v = spring({ frame: frame - versionAt, fps: FPS, config: { damping: 14, stiffness: 150 } });
  const line = interpolate(frame, [versionAt + 6, versionAt + 30], [0, 1], { ...clamp, easing: outCubic });
  const routeColors = [FC.accent, FC.cyan];
  return (
    <>
      <div style={{ position: 'absolute', left: 140, top: 170, display: 'flex', alignItems: 'center', gap: 20, opacity: head, transform: `translateX(${(1 - head) * -40}px)` }}>
        <div style={{ fontFamily: FF.mono, fontSize: 20, fontWeight: 800, color: FC.night, background: FC.cyan, padding: '4px 12px', transform: 'skewX(-10deg)' }}>
          RELEASE
        </div>
        <div style={{ fontFamily: FF.sans, fontSize: 48, fontWeight: 900, color: FC.white, letterSpacing: 2 }}>{data.product}</div>
        <div style={{ fontFamily: FF.mono, fontSize: 20, letterSpacing: 5, color: 'rgba(190,210,255,0.7)' }}>{data.productEn}</div>
      </div>

      {frame >= versionAt - 1 && (
        <div
          style={{
            position: 'absolute',
            left: 128,
            top: 236,
            fontFamily: FF.mono,
            fontSize: 210,
            fontWeight: 800,
            lineHeight: 1.1,
            color: FC.accent,
            letterSpacing: -4,
            opacity: v,
            transform: `scale(${0.7 + 0.3 * v})`,
            transformOrigin: '0% 60%',
            textShadow: `0 0 40px ${tint(FC.accent, 0.45)}, 0 8px 0 #3A1A00`,
          }}
        >
          {data.version}
        </div>
      )}
      <div style={{ position: 'absolute', left: 140, top: 500, display: 'flex', alignItems: 'center', gap: 16, opacity: line }}>
        <div style={{ height: 3, width: 160 * line, background: FC.accent }} />
        <div style={{ fontFamily: FF.mono, fontSize: 26, letterSpacing: 4, color: 'rgba(200,220,255,0.8)' }}>RELEASED · {data.date}</div>
      </div>
      <TerminalStamp frame={frame - stampAt} x={1060} y={370} main="已发布" sub="RELEASED" dark />

      {data.routes.slice(0, 2).map((r, i) => {
        const at = routeAts[i] ?? 0;
        if (frame < at - 4) return null;
        const s = spring({ frame: frame - at + 4, fps: FPS, config: { damping: 16, stiffness: 140 } });
        const c = routeColors[i];
        return (
          <div
            key={r.who}
            style={{
              position: 'absolute',
              left: 140 + i * 620,
              top: 610,
              width: 580,
              height: 200,
              boxSizing: 'border-box',
              padding: '24px 32px',
              borderRadius: 16,
              background: 'rgba(10,20,56,0.78)',
              border: `2px solid ${tint(c, 0.55)}`,
              boxShadow: `0 0 30px ${tint(c, 0.18)}, 0 24px 60px rgba(0,8,40,0.6)`,
              opacity: s,
              transform: `translateY(${(1 - s) * 50}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ fontFamily: FF.sans, fontSize: 26, fontWeight: 900, color: FC.night, background: c, padding: '3px 14px', transform: 'skewX(-10deg)' }}>{r.who}</div>
              <div style={{ fontFamily: FF.mono, fontSize: 18, letterSpacing: 4, color: tint(c, 0.85) }}>ROUTE {pad2(i + 1)}</div>
            </div>
            <div style={{ fontFamily: FF.sans, fontSize: 46, fontWeight: 900, color: FC.white, marginTop: 16, letterSpacing: 1 }}>
              <span style={{ color: c, marginRight: 14 }}>→</span>
              {r.how}
            </div>
            {r.hint && <div style={{ fontFamily: FF.mono, fontSize: 22, color: 'rgba(190,210,255,0.72)', marginTop: 6, marginLeft: 46 }}>{r.hint}</div>}
          </div>
        );
      })}
    </>
  );
};

/** 更新一览：每项一行（编号 + 类型 + 标题 + 一句话说明），注意事项跟在后面；配合 SceneTitle 使用 */
export const ChangeOverview: React.FC<{ frame: number; data: ReleaseData; itemsAt: number; noticesAt: number; top?: number }> = ({
  frame,
  data,
  itemsAt,
  noticesAt,
  top = 330,
}) => {
  const rows = [
    ...data.items.map((it, i) => ({ key: `i${i}`, no: pad2(i + 1), kind: it.kind as ChangeKind | 'notice', title: it.title, desc: it.desc, at: itemsAt + i * 8 })),
    ...data.notices.map((n, j) => ({ key: `n${j}`, no: '!', kind: 'notice' as const, title: n.text, desc: n.hint ?? '', at: noticesAt + j * 8 })),
  ];
  return (
    <>
      {rows.map((r, k) => {
        if (frame < r.at) return null;
        const s = spring({ frame: frame - r.at, fps: FPS, config: { damping: 18, stiffness: 160 } });
        const c = CHANGE_KIND[r.kind].color;
        return (
          <div
            key={r.key}
            style={{
              position: 'absolute',
              left: 120,
              top: top + k * 92,
              width: 1120,
              height: 78,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '0 28px',
              boxSizing: 'border-box',
              borderRadius: 10,
              background: r.kind === 'notice' ? 'rgba(255,77,109,0.08)' : 'rgba(10,20,56,0.72)',
              borderLeft: `6px solid ${c}`,
              opacity: s,
              transform: `translateX(${(1 - s) * -80}px)`,
            }}
          >
            <div style={{ fontFamily: FF.mono, fontSize: 34, fontWeight: 800, color: c, width: 52 }}>{r.no}</div>
            <KindChip kind={r.kind} size={24} />
            <div style={{ fontFamily: FF.sans, fontSize: 36, fontWeight: 900, color: FC.white, whiteSpace: 'nowrap' }}>{r.title}</div>
            <div style={{ fontFamily: FF.sans, fontSize: 24, fontWeight: 600, color: 'rgba(190,210,255,0.7)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.desc}</div>
          </div>
        );
      })}
    </>
  );
};

/** 左侧进度栏：列出全部更新项与注意事项，高亮当前项。active = 当前项下标，等于 items.length 时高亮注意事项；
 *  since = 切到当前项后的帧数。放在章节 Sequence 外层渲染，跨章节保持不闪 */
export const ChangeRail: React.FC<{ data: ReleaseData; active: number; since: number; opacity: number; x?: number; y?: number }> = ({
  data,
  active,
  since,
  opacity,
  x = 96,
  y = 150,
}) => {
  const hi = interpolate(since, [0, 14], [0, 1], { ...clamp, easing: outCubic });
  const rows = [
    ...data.items.map((it, i) => ({ no: pad2(i + 1), title: it.title, color: CHANGE_KIND[it.kind].color })),
    ...(data.notices.length ? [{ no: '!', title: `注意事项 ×${data.notices.length}`, color: FC.warn }] : []),
  ];
  if (opacity <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 460, opacity }}>
      <div style={{ fontFamily: FF.mono, fontSize: 18, letterSpacing: 4, color: 'rgba(190,210,255,0.7)', marginBottom: 16 }}>
        CHANGELOG <span style={{ color: FC.accent, fontWeight: 800 }}>{data.version}</span>
      </div>
      {rows.map((r, i) => {
        const on = i === active;
        const done = i < active;
        return (
          <div
            key={r.no + r.title}
            style={{
              position: 'relative',
              height: 60,
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '0 20px',
              borderRadius: 8,
              background: on ? tint(r.color, 0.16 * hi) : 'rgba(10,20,56,0.5)',
              borderLeft: `5px solid ${on ? r.color : done ? tint(r.color, 0.5) : 'rgba(143,184,255,0.2)'}`,
              opacity: on ? 1 : done ? 0.72 : 0.42,
              transform: `translateX(${on ? 16 * hi : 0}px)`,
            }}
          >
            <div style={{ fontFamily: FF.mono, fontSize: 24, fontWeight: 800, color: on || done ? r.color : 'rgba(190,210,255,0.6)', width: 36 }}>{r.no}</div>
            <div style={{ fontFamily: FF.sans, fontSize: 26, fontWeight: on ? 900 : 700, color: FC.white, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {r.title}
            </div>
            {done && <div style={{ fontFamily: FF.mono, fontSize: 22, fontWeight: 800, color: r.color }}>✓</div>}
          </div>
        );
      })}
    </div>
  );
};

const isVideo = (src: string) => /\.(mp4|webm|mov|mkv)$/i.test(src);

/** 单项更新卡：描边大编号 + 类型 + 标题 + 一句话说明，下方放录像或截图（场景局部帧；mediaAt 起入场） */
export const ChangeCard: React.FC<{ frame: number; index: number; total: number; item: ReleaseItem; mediaAt: number; x?: number; y?: number }> = ({
  frame,
  index,
  total,
  item,
  mediaAt,
  x = 640,
  y = 112,
}) => {
  const c = CHANGE_KIND[item.kind].color;
  const s = spring({ frame: frame - 4, fps: FPS, config: { damping: 16, stiffness: 140 } });
  const d = interpolate(frame, [14, 30], [0, 1], { ...clamp, easing: outCubic });
  const mw = 1000;
  const my = y + 214;
  return (
    <>
      <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'flex-start', gap: 26 }}>
        <div
          style={{
            fontFamily: FF.mono,
            fontSize: 150,
            fontWeight: 800,
            lineHeight: 1,
            color: 'transparent',
            WebkitTextStroke: `3px ${c}`,
            textShadow: `0 0 30px ${tint(c, 0.35)}`,
            opacity: s,
            transform: `translateX(${(1 - s) * -60}px)`,
          }}
        >
          {pad2(index + 1)}
        </div>
        <div style={{ paddingTop: 6, opacity: s }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <KindChip kind={item.kind} size={26} en />
            <div style={{ fontFamily: FF.mono, fontSize: 20, letterSpacing: 3, color: 'rgba(190,210,255,0.6)' }}>
              {pad2(index + 1)} / {pad2(total)}
            </div>
          </div>
          <div style={{ fontFamily: FF.sans, fontSize: 64, fontWeight: 900, color: FC.white, letterSpacing: 2, marginTop: 8, textShadow: '0 0 24px rgba(56,130,248,0.45)' }}>
            {item.title}
          </div>
          <div style={{ fontFamily: FF.sans, fontSize: 30, fontWeight: 600, color: 'rgba(200,220,255,0.82)', marginTop: 2, opacity: d }}>{item.desc}</div>
        </div>
      </div>
      {item.media && isVideo(item.media) && <ClipWindow src={item.media} frame={frame} at={mediaAt} x={x} y={my} w={mw} label={item.title} labelRight />}
      {item.media && !isVideo(item.media) && frame >= mediaAt && <ShotWindow src={item.media} frame={frame - mediaAt} x={x} y={my} w={mw} ratio={9 / 16} />}
    </>
  );
};

/** 注意事项：告警红标题 + 逐条卡片，ats[i] 为第 i 条入场帧（场景局部帧） */
export const NoticeBoard: React.FC<{ frame: number; notices: ReleaseNotice[]; ats: number[]; x?: number; y?: number }> = ({
  frame,
  notices,
  ats,
  x = 640,
  y = 112,
}) => {
  const s = spring({ frame: frame - 4, fps: FPS, config: { damping: 14, stiffness: 160 } });
  const pulse = 0.6 + 0.4 * Math.abs(Math.sin(frame * 0.08));
  return (
    <>
      <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 28, opacity: s }}>
        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: 999,
            border: `4px solid ${FC.warn}`,
            boxShadow: `0 0 ${30 * pulse}px ${tint(FC.warn, 0.5)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FF.mono,
            fontSize: 90,
            fontWeight: 900,
            color: FC.warn,
            transform: `scale(${0.6 + 0.4 * s})`,
          }}
        >
          !
        </div>
        <div>
          <div style={{ fontFamily: FF.sans, fontSize: 64, fontWeight: 900, color: FC.white, letterSpacing: 2 }}>注意事项</div>
          <div style={{ fontFamily: FF.mono, fontSize: 20, letterSpacing: 5, color: FC.warnSoft, marginTop: 4 }}>NOTICE · 更新前请先看</div>
        </div>
      </div>
      {notices.map((n, i) => {
        const at = ats[i] ?? 0;
        if (frame < at) return null;
        const p = spring({ frame: frame - at, fps: FPS, config: { damping: 16, stiffness: 150 } });
        return (
          <div
            key={n.text}
            style={{
              position: 'absolute',
              left: x,
              top: y + 210 + i * 166,
              width: 1100,
              height: 142,
              boxSizing: 'border-box',
              padding: '22px 34px',
              borderRadius: 12,
              background: 'rgba(255,77,109,0.08)',
              border: `2px solid ${tint(FC.warn, 0.4)}`,
              borderLeft: `8px solid ${FC.warn}`,
              opacity: p,
              transform: `translateX(${(1 - p) * 120}px)`,
            }}
          >
            <div style={{ fontFamily: FF.sans, fontSize: 44, fontWeight: 900, color: FC.white }}>
              <span style={{ fontFamily: FF.mono, color: FC.warn, marginRight: 18 }}>{pad2(i + 1)}</span>
              {n.text}
            </div>
            {n.hint && <div style={{ fontFamily: FF.sans, fontSize: 26, fontWeight: 700, color: FC.warnSoft, marginTop: 8, marginLeft: 76 }}>{n.hint}</div>}
          </div>
        );
      })}
    </>
  );
};

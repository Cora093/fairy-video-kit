import React from 'react';
import { interpolate, Easing } from 'remotion';
import { FC, FF } from './theme';
import { useLayout } from './layout';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 显示宽度：半角字符（字母、数字）按半个字计 */
const widthOf = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.5 : 1), 0);

/**
 * 按标点把长句切成若干屏，每屏宽度不超过 maxChars（横屏默认 20，竖屏由 layout 令牌给 13）。
 * 先取最少屏数，屏数相同时取最宽一屏最窄的切法，避免末屏只剩几个字。
 */
export function chunkText(text: string, maxChars = 20): string[] {
  const clauses = text.match(/[^，。：；？！、——]+(——|[，。：；？！、])?/g) ?? [text];
  const n = clauses.length;
  // best[i]：前 i 个分句的最优切法 [屏数, 最宽一屏, 各屏]
  const best: { screens: number; widest: number; parts: string[] }[] = [{ screens: 0, widest: 0, parts: [] }];
  for (let i = 1; i <= n; i++) {
    let pick: (typeof best)[number] | null = null;
    for (let j = i - 1; j >= 0; j--) {
      const seg = clauses.slice(j, i).join('');
      const w = widthOf(seg);
      if (w > maxChars && j < i - 1) break; // 单个分句超长时也只能独占一屏
      const prev = best[j];
      const cand = { screens: prev.screens + 1, widest: Math.max(prev.widest, w), parts: [...prev.parts, seg] };
      if (!pick || cand.screens < pick.screens || (cand.screens === pick.screens && cand.widest < pick.widest)) pick = cand;
    }
    best.push(pick!);
  }
  // 去掉每屏末尾的逗号、顿号和分号，保留句号问号等
  return best[n].parts.map((s) => s.replace(/[，、；]$/, ''));
}

function highlight(text: string, color: string, keywords: string[]): React.ReactNode[] {
  if (!keywords.length) return [text];
  const re = new RegExp(`(${[...keywords].sort((a, b) => b.length - a.length).join('|')})`, 'g');
  return text.split(re).map((part, i) =>
    keywords.includes(part) ? (
      <span key={i} style={{ color }}>
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

/** 当前屏：按字数比例分配一句台词内各屏的时长 */
/** 旁白字幕：长句按标点分屏，keywords 里的词用强调色高亮（每部片子自己给词表） */
export const Subtitle: React.FC<{
  text: string;
  frame: number;
  duration: number;
  keywords?: string[];
  light?: boolean;
  /** 左侧说话人标签，默认 FAIRY；传空串可隐藏 */
  speaker?: string;
  /** 覆盖每屏字数上限（默认取当前画幅令牌） */
  maxChars?: number;
}> = ({
  text,
  frame,
  duration,
  keywords = [],
  light = false,
  speaker = 'FAIRY',
  maxChars,
}) => {
  const L = useLayout();
  const portrait = L.orient === 'portrait';
  const chunks = chunkText(text, maxChars ?? L.subtitle.maxChars);
  const weights = chunks.map((c) => c.replace(/[，。：？！、—]/g, '').length + 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  let idx = chunks.length - 1;
  let start = 0;
  let end = duration;
  for (let i = 0; i < chunks.length; i++) {
    const s = (acc / sum) * duration;
    acc += weights[i];
    const e = (acc / sum) * duration;
    if (frame < e || i === chunks.length - 1) {
      idx = i;
      start = s;
      end = e;
      break;
    }
  }
  const local = frame - start;
  const len = end - start;
  const first = idx === 0;
  const last = idx === chunks.length - 1;
  const inO = first ? interpolate(local, [0, 7], [0, 1], clamp) : 1;
  const outO = last ? interpolate(local, [len - 6, len + 4], [1, 0], clamp) : 1;
  const ty = first ? interpolate(local, [0, 10], [14, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const pop = first ? 1 : interpolate(local, [0, 5], [0.6, 1], clamp);

  // 暗场：白字深蓝描边；浅场：深蓝字白色光晕
  const shadow = light
    ? '0 0 10px rgba(255,255,255,0.95), 0 0 22px rgba(255,255,255,0.9)'
    : [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]
        .map(([a, b]) => `${a}px ${b}px 0 #0B1452`)
        .concat(['0 0 18px rgba(56,130,248,0.5)'])
        .join(', ');

  return (
    <div
      style={{
        position: 'absolute',
        left: L.margin,
        right: L.margin,
        bottom: L.subtitle.bottom,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(inO, outO),
        transform: `translateY(${ty}px)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: portrait ? 'column' : 'row',
          alignItems: 'center',
          gap: L.subtitle.gap,
          maxWidth: '100%',
        }}
      >
        {speaker && (
          <div
            style={{
              fontFamily: FF.mono,
              fontSize: L.subtitle.speakerSize,
              fontWeight: 800,
              letterSpacing: 3,
              color: FC.white,
              background: '#2741D9',
              padding: '6px 12px',
              borderLeft: `5px solid ${FC.cyan}`,
              transform: 'skewX(-10deg)',
            }}
          >
            {speaker}
          </div>
        )}
        <div
          style={{
            fontFamily: FF.sans,
            fontSize: L.subtitle.size,
            fontWeight: 800,
            color: light ? FC.ink : FC.white,
            textShadow: shadow,
            letterSpacing: 1,
            opacity: pop,
            textAlign: 'center',
          }}
        >
          {highlight(chunks[idx], light ? '#2741D9' : FC.accent, keywords)}
        </div>
      </div>
    </div>
  );
};

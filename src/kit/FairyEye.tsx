import React, { useMemo } from 'react';
import { interpolate, Easing } from 'remotion';
import { FC } from './theme';

/**
 * Fairy 电子瞳（纯 SVG，按游戏内官方蓝色形态绘制）
 * 结构由外到内：细白边 → 钴蓝圆盘 → 靛蓝四尖角环 → 灰白眼白 → 淡紫环 → 蓝环 → 深蓝瞳心 → 右下高光点
 * 比例与取色对照官方录屏 BV1XHTX6WE2V（16–24s），圆盘半径归一为 168
 * 表情全部由数值参数驱动，便于在时间轴上插值过渡。
 */
export interface FairyEyeProps {
  frame: number; // 全局帧，用于呼吸、旋转、眨眼
  size: number; // 圆盘直径（px）
  power?: number; // 0..1 开机进度
  upperLid?: number; // 0..1 上眼睑遮挡比例（0.5 = 闭合到中线）
  lowerLid?: number; // 0..1 下眼睑上推比例
  squint?: number; // 0..1 杏仁形眯眼（官方表情：上下眼睑同时以外凸弧线收窄）
  talk?: number; // 0..1 播报响度（驱动瞳孔缩放与声波环）
  think?: number; // 0..1 检索雷达环可见度
  glow?: number; // 发光强度倍率
  blink?: boolean; // 是否自动眨眼
}

const R_DISC = 168;
const R_WHITE = 108;
const R_GEAR = 132; // 靛蓝环外缘基准半径
const R_LAV = 73;
const R_IRIS = 49;
const R_CORE = 32;

// 单个尖角的高度剖面（φ 为相对尖顶的角度，顺时针为正）
// 官方形状不对称：逆时针一侧缓坡上升，尖顶后陡降到一级台阶，再落回环面
function spike(phi: number): number {
  if (phi < -21 || phi > 14) return 0;
  if (phi <= 0) return Math.pow((phi + 21) / 21, 1.25);
  if (phi <= 3) return 1 - 0.5 * (phi / 3);
  if (phi <= 8) return 0.5 - 0.06 * ((phi - 3) / 5);
  return 0.44 * (1 - (phi - 8) / 6);
}

// 靛蓝环外轮廓：4 个尖角（上右下左），边缘带轻微不规则起伏
function gearPath(): string {
  const pts: string[] = [];
  for (let deg = 0; deg < 360; deg += 1) {
    const th = (deg * Math.PI) / 180;
    // 尖顶位于 -90/0/90/180°（屏幕上、右、下、左），整体偏角由旋转控制
    let phi = ((deg + 90) % 90 + 90) % 90;
    if (phi > 45) phi -= 90;
    const wobble = Math.sin(th * 13 + 0.4) * 1.1 + Math.sin(th * 7 + 2) * 0.9;
    const r = R_GEAR + spike(phi) * 21 + wobble;
    pts.push(`${(Math.cos(th) * r).toFixed(2)},${(Math.sin(th) * r).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const FairyEye: React.FC<FairyEyeProps> = ({
  frame,
  size,
  power = 1,
  upperLid = 0,
  lowerLid = 0,
  squint = 0,
  talk = 0,
  think = 0,
  glow = 1,
  blink = true,
}) => {
  const gear = useMemo(gearPath, []);

  // 开机分段：圆盘 → 齿环 → 白环 → 瞳孔 → 睁眼
  const discScale = interpolate(power, [0, 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const gearIn = interpolate(power, [0.2, 0.5], [0, 1], clamp);
  const whiteIn = interpolate(power, [0.35, 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pupilIn = interpolate(power, [0.5, 0.75], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const openLid = interpolate(power, [0.75, 1], [0.5, 0], { ...clamp, easing: Easing.out(Easing.cubic) });

  // 自动眨眼：每 190 帧一次，持续 9 帧
  let blinkAmt = 0;
  if (blink && power >= 1) {
    const t = (frame + 37) % 190;
    if (t < 9) blinkAmt = Math.sin((t / 9) * Math.PI);
  }

  const u = Math.min(1, Math.max(upperLid, openLid) + blinkAmt * 0.5);
  const l = Math.min(1, Math.max(lowerLid, openLid) + blinkAmt * 0.5);

  // 呼吸与旋转
  const breathe = 0.5 + 0.5 * Math.sin(frame * 0.045);
  const gearRot = -9 + frame * 0.03 - (1 - gearIn) * 90;
  const pupilScale = pupilIn * (1 + talk * 0.07 * (0.6 + 0.4 * Math.sin(frame * 0.9)));
  const glowPx = (14 + breathe * 10 + talk * 14) * glow;

  // 眼睑路径（裁切在白环内）
  const yU = -R_WHITE + 2 * R_WHITE * u;
  const yL = R_WHITE - 2 * R_WHITE * l;
  // 官方冷面：眼睑下缘接近水平、略下垂，颜色与齿环一致且无描边
  const droop = Math.max(5, 22 * (1 - Math.min(1, u * 2.4)));
  const upperPath = `M-120,-120 L120,-120 L120,${yU} Q0,${yU + droop * 2} -120,${yU} Z`;
  const lowerPath = `M-120,120 L120,120 L120,${yL} Q0,${yL} -120,${yL} Z`;
  // 杏仁形眯眼：眼睑边缘与圆同向外凸，开口呈杏仁状
  // 中心削去约 14%，两端弧线贴近圆周（对照官方录屏校准）
  const sqC = -R_WHITE + 30 * squint; // 弧线顶点
  const sqE = sqC + 65 * squint; // x=±120 处端点
  const squintUpper = `M-120,-120 L120,-120 L120,${sqE} Q0,${2 * sqC - sqE} -120,${sqE} Z`;
  const squintLower = `M-120,120 L120,120 L120,${-sqE} Q0,${-(2 * sqC - sqE)} -120,${-sqE} Z`;

  // 播报声波环
  const waves = [0, 1, 2].map((k) => {
    const age = (frame + k * 20) % 60;
    return { r: R_DISC + 6 + age * 1.5, o: (1 - age / 60) * 0.55 * talk };
  });

  const view = 260;
  return (
    <svg
      width={size * (view * 2) / (R_DISC * 2)}
      height={size * (view * 2) / (R_DISC * 2)}
      viewBox={`${-view} ${-view} ${view * 2} ${view * 2}`}
      style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${glowPx}px rgba(143,184,255,${0.75 * discScale}))` }}
    >
      <defs>
        <radialGradient id="fe-disc" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={FC.discCenter} />
          <stop offset="88%" stopColor={FC.disc} />
          <stop offset="100%" stopColor={FC.discEdge} />
        </radialGradient>
        {/* 靛蓝环：贴眼白处较亮，向外渐暗（不是黑色阴影） */}
        <radialGradient id="fe-gear" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R_GEAR}>
          <stop offset={`${(R_WHITE / R_GEAR) * 100}%`} stopColor={FC.gearInner} />
          <stop offset={`${((R_WHITE + 9) / R_GEAR) * 100}%`} stopColor={FC.gearMid} />
          <stop offset="100%" stopColor={FC.gearOuter} />
        </radialGradient>
        <filter id="fe-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.5" />
        </filter>
        <clipPath id="fe-eye-clip">
          <circle r={R_WHITE} />
        </clipPath>
        {/* 眼睑裁切比眼白大 3px，盖住眼白边缘的抗锯齿亮线 */}
        <clipPath id="fe-lid-clip">
          <circle r={R_WHITE + 3} />
        </clipPath>
      </defs>

      {/* 声波环 */}
      {waves.map((w, i) => (
        <circle key={i} r={w.r} fill="none" stroke={FC.glow} strokeWidth={2.5} opacity={w.o} />
      ))}

      {/* 检索雷达 */}
      {think > 0 && (
        <g opacity={think} transform={`rotate(${frame * 2.4})`}>
          <circle r={205} fill="none" stroke={FC.cyan} strokeWidth={1.5} strokeDasharray="3 9" opacity={0.7} />
          <path d={describeArc(205, 0, 70)} fill="none" stroke={FC.cyan} strokeWidth={4} strokeLinecap="round" />
          <circle r={222} fill="none" stroke={FC.glow} strokeWidth={1} opacity={0.35} transform={`rotate(${-frame * 4})`} strokeDasharray="40 30" />
        </g>
      )}

      <g transform={`scale(${discScale})`}>
        {/* 圆盘与白色发光外沿 */}
        <circle r={R_DISC} fill="url(#fe-disc)" />
        <circle r={R_DISC - 1} fill="none" stroke={FC.rim} strokeWidth={2.2} />

        {/* 靛蓝四尖角环 */}
        <g transform={`rotate(${gearRot})`} opacity={gearIn} filter="url(#fe-soft)">
          <path d={gear} fill="url(#fe-gear)" />
        </g>

        {/* 白环（眼白）及其内部 */}
        <g transform={`scale(${whiteIn})`}>
          <circle r={R_WHITE} fill={FC.ring} />
          <g clipPath="url(#fe-eye-clip)">
            <g transform={`scale(${pupilScale})`}>
              <circle r={R_LAV} fill={FC.lavender} />
              <circle r={R_IRIS} fill={FC.iris} stroke={FC.irisEdge} strokeWidth={2} strokeOpacity={0.7} />
              <circle r={R_CORE} fill={FC.core} />
              {/* 右下高光点：跨过蓝环与淡紫环 */}
              <circle cx={35} cy={46} r={23} fill={FC.highlight} />
            </g>
          </g>
          {/* 眼睑 */}
          <g clipPath="url(#fe-lid-clip)">
            {u > 0.001 && <path d={upperPath} fill={FC.gear} />}
            {l > 0.001 && <path d={lowerPath} fill={FC.gear} />}
            {squint > 0.001 && (
              <>
                <path d={squintUpper} fill={FC.gear} />
                <path d={squintLower} fill={FC.gear} />
              </>
            )}
          </g>
        </g>
      </g>
    </svg>
  );
};

function describeArc(r: number, startDeg: number, endDeg: number): string {
  const s = (startDeg * Math.PI) / 180;
  const e = (endDeg * Math.PI) / 180;
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M${Math.cos(s) * r},${Math.sin(s) * r} A${r},${r} 0 ${large} 1 ${Math.cos(e) * r},${Math.sin(e) * r}`;
}

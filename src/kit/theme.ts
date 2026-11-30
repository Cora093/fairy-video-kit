// 宣传片系列共用的设计 Token（Fairy 只用官方蓝色形态，不含洋红色 Youkai 形态）
export const FPS = 60;

export const FC = {
  // 暗模舞台
  night: '#050A1C',
  nightMid: '#0A1438',
  // 官方面板蓝（斜切分格面板的径向渐变）
  panelCore: '#2F5BFF',
  panelMid: '#1534BD',
  panelEdge: '#0A1663',
  // 电子瞳
  // 取色来源：官方录屏 BV1XHTX6WE2V 16–24s，按圆盘半径 168 归一
  disc: '#2333CC',
  discCenter: '#2A3CD8',
  discEdge: '#2333CC',
  rim: '#C9D7FF',
  gearInner: '#3843A2', // 靛蓝环内缘（贴眼白一侧较亮）
  gearMid: '#272F80',
  gearOuter: '#1C247A', // 靛蓝环外缘
  gear: '#3843A2', // 眼睑色 = 靛蓝环内缘色，闭眼时与环无缝衔接
  ring: '#D8D3D8',
  lavender: '#7F8AC1',
  iris: '#2A60BC',
  irisEdge: '#5A86DA',
  core: '#263384',
  highlight: '#F1F0F4',
  // 强调色
  cyan: '#38BDF8',
  glow: '#8FB8FF',
  // 主强调色：活力橙，与钴蓝互补（2026-11-24 用户从黄绿 / 活力橙 / 琥珀橙 / 珊瑚橙中选定）
  accent: '#FF8A1F',
  // 待办/告警态（开场待办卡未完成时的左边条与小字），需与强调色拉开色相
  warn: '#FF4D6D',
  warnSoft: '#FF9BB0',
  // 浅模舞台
  paper: '#F4F7FB',
  ink: '#0B1230',
  inkMuted: '#5B6785',
  white: '#FFFFFF',
};

/** 主强调色加透明度，例如 accentA(0.5) */
export const accentA = (a: number): string => {
  const h = FC.accent.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
};

export const FF = {
  sans: "'Inter', 'Microsoft YaHei UI', 'Microsoft YaHei', 'PingFang SC', sans-serif",
  mono: "'JetBrains Mono', 'Consolas', 'Microsoft YaHei UI', monospace",
};

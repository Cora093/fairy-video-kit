import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import { FairyEye } from '../../kit/FairyEye';
import { FairyStage } from '../../kit/FairyStage';
import { CyberBurst, SlantPanel } from '../../kit/widgets';
import { FC, FF } from '../../kit/theme';
import { Subtitle } from '../../kit/Subtitle';
import { ClipWindow, OutroScene, SceneFade, SceneTitle, Sfx, Tag } from '../../kit/scene';
import { InteractiveSafeOverlay } from '../../kit/guide';
import { linesOf, sceneOf, talkAt } from '../../kit/timeline';
import { findAudioIn, findVoFile, resolveStaticFile } from '../../kit/assets';
import { useLayout } from '../../kit/layout';
import { EYE_POS, KEYWORDS, STAGE, interactiveWindow, sayAt, timeline } from './data';

/**
 * 默认主题极简示例（约 12 秒）：
 * 展示舞台、电子瞳、字幕高亮、章节标题、实机占位窗、浮动标签、片尾卡，以及自动回退底乐与可选配音。
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.inOut(Easing.cubic);
const BGM_GAIN = 0.22;

export type DemoProps = {
  /** auto：优先播放 public/bgm/ 下音频，缺失回退 sfx/bed.wav；synth：内置底乐；none：静音 */
  bgm?: 'auto' | 'synth' | 'none' | (string & {});
  outro?: 'dark' | 'light';
  /** 说话人标签；传空串可隐藏 */
  speaker?: string;
  /** 右上角旁白标注；仅在检测到配音音频时显示，传空串隐藏 */
  voBadge?: string;
  /** 仅审片/预览用：叠加横屏 5 秒互动组件安全区辅助线，默认 false（正式成片严禁开启） */
  showSafeArea?: boolean;
};

function resolveBgm(bgm: string): { src: string; kind: 'custom' | 'synth' } | null {
  if (bgm === 'none') return null;
  if (bgm === 'synth') return { src: staticFile('sfx/bed.wav'), kind: 'synth' };
  const custom = bgm === 'auto' ? findAudioIn('bgm') : resolveStaticFile(bgm);
  if (custom) return { src: custom, kind: 'custom' };
  return { src: staticFile('sfx/bed.wav'), kind: 'synth' };
}

export const DemoVideo: React.FC<DemoProps> = ({
  bgm = 'auto',
  outro: outroMode = 'dark',
  speaker = 'FAIRY',
  voBadge = '',
  showSafeArea = false,
}) => {
  const frame = useCurrentFrame();
  const L = useLayout();
  const S = STAGE[L.orient];
  const eyes = EYE_POS[L.orient];
  const tl = timeline;
  const intro = sceneOf(tl, 'intro');
  const showcase = sceneOf(tl, 'showcase');
  const outro = sceneOf(tl, 'outro');
  const [d01] = linesOf(tl, 'intro');
  const [d02] = linesOf(tl, 'showcase');
  const [d03] = linesOf(tl, 'outro');

  const light = outroMode === 'light' && frame >= outro.from;
  const wipe = interpolate(frame, [outro.from, outro.from + 30], [0, 1], { ...clamp, easing: ease });
  const wipeX = wipe * (L.W + 900) - 340;

  // 电子瞳走位
  let eye = eyes.intro;
  for (let i = 0; i < tl.scenes.length; i++) {
    const s = tl.scenes[i];
    if (frame >= s.from) {
      const prev = eyes[tl.scenes[Math.max(0, i - 1)].id];
      const cur = eyes[s.id];
      const p = interpolate(frame, [s.from, s.from + 30], [0, 1], { ...clamp, easing: ease });
      eye = { x: prev.x + (cur.x - prev.x) * p, y: prev.y + (cur.y - prev.y) * p, size: prev.size + (cur.size - prev.size) * p };
    }
  }

  const power = interpolate(frame, [6, 52], [0, 1], clamp);
  const squintAt = d03.from + Math.round(d03.dur * 0.45);
  const squint = interpolate(frame, [squintAt, squintAt + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const talk = talkAt(tl, frame);

  const panelReveal =
    interpolate(frame, [0, 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) -
    interpolate(frame, [intro.to - 18, intro.to + 4], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const titleAt = d01.from + sayAt('d01', '默认暗色主题');
  const titleIn = interpolate(frame, [titleAt - 4, titleAt + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const titleOut = interpolate(frame, [intro.to - 14, intro.to], [1, 0], clamp);

  const bgmTrack = resolveBgm(bgm);
  const voTracks = tl.lines.map((l) => ({ line: l, src: findVoFile('demo', l.id, l.file) }));
  const hasAnyVo = voTracks.some((v) => v.src !== null);

  return (
    <AbsoluteFill style={{ background: FC.night }}>
      <FairyStage mode="dark" frame={frame} />
      {light && (
        <AbsoluteFill style={{ clipPath: `polygon(0 0, ${wipeX}px 0, ${wipeX - 340}px 100%, 0 100%)` }}>
          <FairyStage mode="light" frame={frame} />
        </AbsoluteFill>
      )}

      {/* 00 开场：斜切面板 + 主题标题 */}
      {frame < intro.to + 8 && panelReveal > 0 && (
        <SlantPanel cx={S.panel.cx} cy={S.panel.cy} w={S.panel.w} h={S.panel.h} reveal={panelReveal} />
      )}
      {titleIn > 0 && frame < intro.to && (
        <div
          style={{
            position: 'absolute',
            left: L.margin,
            right: L.margin,
            top: S.openingTitle.top,
            textAlign: 'center',
            opacity: Math.min(titleIn, titleOut),
            transform: `scale(${0.84 + 0.16 * titleIn})`,
          }}
        >
          <span
            style={{
              fontFamily: FF.sans,
              fontSize: S.openingTitle.size,
              fontWeight: 900,
              color: FC.white,
              letterSpacing: 6,
              textShadow: '0 0 30px rgba(56,189,248,0.6), 0 6px 0 #0B1452',
            }}
          >
            默认主题 <span style={{ color: FC.accent }}>暗色风格</span>
          </span>
        </div>
      )}

      {/* 01 演示段：章节标题 + 实机占位窗 + 关键词标签 */}
      <Sequence from={showcase.from} durationInFrames={showcase.to - showcase.from}>
        <SceneFade frame={frame - showcase.from} dur={showcase.to - showcase.from}>
          <SceneTitle frame={frame - showcase.from} index="01" title="组件演示" sub="DEFAULT THEME · COMPONENTS" />
          <ClipWindow
            src="videos/demo/clips/preview.mp4"
            frame={frame - showcase.from}
            at={12}
            x={S.clip.x}
            y={S.clip.y}
            w={S.clip.w}
            label="实机片段窗口"
          />
          <Tag text="实机按需放" x={S.tags.x[0]} y={S.tags.y} frame={frame - showcase.from} at={d02.from - showcase.from + sayAt('d02', '实机画面')} accent={FC.cyan} />
          <Tag text="配音通用" x={S.tags.x[1]} y={S.tags.y} frame={frame - showcase.from} at={d02.from - showcase.from + sayAt('d02', '配音')} accent={FC.accent} />
          <Tag text="底乐自动回退" x={S.tags.x[2]} y={S.tags.y} frame={frame - showcase.from} at={d02.from - showcase.from + sayAt('d02', '底乐')} accent={FC.cyan} />
          <Sfx at={d02.from - showcase.from + sayAt('d02', '实机画面')} file="ping" volume={0.45} />
        </SceneFade>
      </Sequence>

      {/* 02 片尾：若需在横屏片尾放置平台外置互动组件，可按需传 interactiveLayout="compact-top"（让底部）或 "shift-left"（让右侧） */}
      <Sequence from={outro.from}>
        <OutroScene
          dark={outroMode === 'dark'}
          frame={frame - outro.from}
          dur={outro.to - outro.from}
          lines={[{ from: d03.from - outro.from, dur: d03.dur }]}
          title="默认主题模板"
          subtitle="LIGHTWEIGHT REMOTION VIDEO KIT"
          pills={['开箱即可渲染', '素材按需增强', '支持任意配音']}
        />
      </Sequence>

      {/* 电子瞳 */}
      <div style={{ position: 'absolute', left: eye.x, top: eye.y, transform: 'translate(-50%, -50%)' }}>
        <FairyEye frame={frame} size={eye.size} power={power} squint={squint} talk={talk} glow={light ? 0.7 : 1} />
      </div>
      <CyberBurst frame={frame - squintAt - 4} x={S.burst.x} y={S.burst.y} />

      {/* 字幕 */}
      {tl.lines.map((l) => (
        <Sequence key={l.id} from={l.from} durationInFrames={l.dur + 6}>
          <Subtitle text={l.text} frame={frame - l.from} duration={l.dur} keywords={KEYWORDS} light={light} speaker={speaker} />
        </Sequence>
      ))}

      {/* 右上角可选标注 */}
      {hasAnyVo && voBadge && (
        <div
          style={{
            position: 'absolute',
            right: S.voBadge.right,
            top: S.voBadge.top,
            fontFamily: FF.sans,
            fontSize: 18,
            fontWeight: 700,
            padding: '4px 12px',
            borderRadius: 6,
            color: light ? FC.inkMuted : 'rgba(200,220,255,0.75)',
            border: `1px solid ${light ? 'rgba(30,50,110,0.3)' : 'rgba(143,184,255,0.35)'}`,
          }}
        >
          {voBadge}
        </div>
      )}

      {/* 横屏 5 秒互动安全区预览层（默认关闭，仅 Studio 或 stills --safe-area 时开启） */}
      <InteractiveSafeOverlay show={showSafeArea} from={interactiveWindow.from} durationFrames={interactiveWindow.dur} />

      {/* 音频：底乐 + 配音 + 音效 */}
      {bgmTrack?.kind === 'synth' && <Audio src={bgmTrack.src} volume={0.3} loop />}
      {bgmTrack?.kind === 'custom' && (
        <Audio
          src={bgmTrack.src}
          loop
          volume={(f) => BGM_GAIN * interpolate(f, [0, 30, tl.total - 90, tl.total], [0, 1, 1, 0], clamp)}
        />
      )}
      {voTracks.map(({ line: l, src }) =>
        src ? (
          <Sequence key={`vo-${l.id}`} from={l.from} durationInFrames={l.dur + 10}>
            <Audio src={src} volume={1} />
          </Sequence>
        ) : null,
      )}
      <Sequence from={0} durationInFrames={120}>
        <Audio src={staticFile('sfx/boot.wav')} volume={0.6} />
      </Sequence>
      {tl.scenes.slice(1).map((s) => (
        <Sequence key={`wh-${s.id}`} from={s.from} durationInFrames={60}>
          <Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} />
        </Sequence>
      ))}
      <Sequence from={squintAt + 4} durationInFrames={90}>
        <Audio src={staticFile('sfx/chime.wav')} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};

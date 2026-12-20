import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import { FairyEye } from '../../kit/FairyEye';
import { FairyStage } from '../../kit/FairyStage';
import { CyberBurst } from '../../kit/widgets';
import { FC, FF } from '../../kit/theme';
import { Subtitle } from '../../kit/Subtitle';
import { OutroScene, SceneFade, SceneTitle, Sfx } from '../../kit/scene';
import { InteractiveSafeOverlay } from '../../kit/guide';
import { SceneSpan, linesOf, sceneOf, talkAt } from '../../kit/timeline';
import { ChangeCard, ChangeOverview, ChangeRail, NoticeBoard, ReleaseHero } from '../../kit/release';
import { findAudioIn, findVoFile, resolveStaticFile } from '../../kit/assets';
import { KEYWORDS, RELEASE, cueAt, eyeOf, interactiveWindow, timeline } from './data';

/**
 * 版本速报示例：版本号 + 更新路径 → 更新一览 → 逐项更新（左侧进度栏）→ 注意事项 → 反馈片尾。
 * 换内容只改 release.json 与 lines.json；增删更新项时同步增删 c1…cN 章节台词。
 */
const VIDEO_ID = 'release';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.inOut(Easing.cubic);
const BGM_GAIN = 0.22;

export type ReleaseProps = {
  /** auto：优先播放 public/bgm/ 下音频，缺失回退 sfx/bed.wav；synth：内置底乐；none：静音 */
  bgm?: 'auto' | 'synth' | 'none' | (string & {});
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

const Scene: React.FC<{ s: SceneSpan; frame: number; children: React.ReactNode }> = ({ s, frame, children }) => (
  <Sequence from={s.from} durationInFrames={s.to - s.from}>
    <SceneFade frame={frame - s.from} dur={s.to - s.from}>
      {children}
    </SceneFade>
  </Sequence>
);

export const ReleaseVideo: React.FC<ReleaseProps> = ({ bgm = 'auto', speaker = 'FAIRY', voBadge = '', showSafeArea = false }) => {
  const frame = useCurrentFrame();
  const tl = timeline;
  const R = RELEASE;
  const hero = sceneOf(tl, 'hero');
  const overview = sceneOf(tl, 'overview');
  const notice = sceneOf(tl, 'notice');
  const outro = sceneOf(tl, 'outro');
  const itemScenes = R.items.map((it) => sceneOf(tl, it.scene));
  const [lastLine] = linesOf(tl, 'outro');
  /** 锚点换算成某章节的局部帧 */
  const at = (cue: string, s: SceneSpan) => cueAt(cue) - s.from;

  // 电子瞳走位
  let eye = eyeOf(tl.scenes[0].id);
  for (let i = 1; i < tl.scenes.length; i++) {
    const s = tl.scenes[i];
    if (frame >= s.from) {
      const prev = eyeOf(tl.scenes[i - 1].id);
      const cur = eyeOf(s.id);
      const p = interpolate(frame, [s.from, s.from + 30], [0, 1], { ...clamp, easing: ease });
      eye = { x: prev.x + (cur.x - prev.x) * p, y: prev.y + (cur.y - prev.y) * p, size: prev.size + (cur.size - prev.size) * p };
    }
  }
  const power = interpolate(frame, [6, 52], [0, 1], clamp);
  const squintAt = lastLine.from + Math.round(lastLine.dur * 0.45);
  const squint = interpolate(frame, [squintAt, squintAt + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const talk = talkAt(tl, frame);

  // 左侧进度栏：覆盖逐项章节与注意事项章节，跨章节常驻
  const railFrom = itemScenes[0].from;
  const railOpacity = interpolate(frame, [railFrom, railFrom + 16, notice.to - 16, notice.to], [0, 1, 1, 0], clamp);
  let active = 0;
  let since = 0;
  [...itemScenes, notice].forEach((s, i) => {
    if (frame >= s.from) {
      active = i;
      since = frame - s.from;
    }
  });

  const bgmTrack = resolveBgm(bgm);
  const voTracks = tl.lines.map((l) => ({ line: l, src: findVoFile(VIDEO_ID, l.id, l.file) }));
  const hasAnyVo = voTracks.some((v) => v.src !== null);

  return (
    <AbsoluteFill style={{ background: FC.night }}>
      <FairyStage mode="dark" frame={frame} hudTopRight={`${R.version} · RELEASE NOTE`} />

      {/* 00 开场：版本号 + 更新路径 */}
      <Scene s={hero} frame={frame}>
        <ReleaseHero
          frame={frame - hero.from}
          data={R}
          versionAt={at(R.cues.version, hero)}
          stampAt={at(R.cues.stamp, hero)}
          routeAts={R.routes.map((r) => at(r.cue, hero))}
        />
        <Sfx at={at(R.cues.stamp, hero)} file="thud" volume={0.55} />
        {R.routes.map((r) => (
          <Sfx key={r.cue} at={at(r.cue, hero)} file="tick" volume={0.4} />
        ))}
      </Scene>

      {/* 01 更新一览 */}
      <Scene s={overview} frame={frame}>
        <SceneTitle
          frame={frame - overview.from}
          index="00"
          title={`本次 ${R.items.length} 项更新 · ${R.notices.length} 个注意事项`}
          sub={`${R.version} · CHANGELOG`}
        />
        <ChangeOverview frame={frame - overview.from} data={R} itemsAt={at(R.cues.items, overview)} noticesAt={at(R.cues.notices, overview)} />
        {R.items.map((_, i) => (
          <Sfx key={`ov-i${i}`} at={at(R.cues.items, overview) + i * 8} file="tick" volume={0.3} />
        ))}
        {R.notices.length > 0 && <Sfx at={at(R.cues.notices, overview)} file="ping_low" volume={0.4} />}
      </Scene>

      {/* 02 逐项更新 */}
      {R.items.map((it, i) => {
        const s = itemScenes[i];
        return (
          <Scene key={it.scene} s={s} frame={frame}>
            <ChangeCard frame={frame - s.from} index={i} total={R.items.length} item={it} mediaAt={at(it.cue, s) - 6} />
            <Sfx at={at(it.cue, s)} file="ping" volume={0.45} />
          </Scene>
        );
      })}

      {/* 03 注意事项 */}
      <Scene s={notice} frame={frame}>
        <NoticeBoard frame={frame - notice.from} notices={R.notices} ats={R.notices.map((n) => at(n.cue, notice))} />
        {R.notices.map((n) => (
          <Sfx key={n.cue} at={at(n.cue, notice)} file="ping_low" volume={0.45} />
        ))}
      </Scene>

      <ChangeRail data={R} active={active} since={since} opacity={railOpacity} />

      {/* 04 片尾：反馈渠道（若需在片尾放平台外置互动组件，可按需传 interactiveLayout="compact-top" 或 "shift-left"） */}
      <Sequence from={outro.from}>
        <OutroScene
          frame={frame - outro.from}
          dur={outro.to - outro.from}
          lines={[{ from: lastLine.from - outro.from, dur: lastLine.dur }]}
          title={`${R.product} ${R.version}`}
          subtitle={R.outro.subtitle}
          pills={R.outro.pills}
        />
      </Sequence>

      {/* 电子瞳 */}
      <div style={{ position: 'absolute', left: eye.x, top: eye.y, transform: 'translate(-50%, -50%)' }}>
        <FairyEye frame={frame} size={eye.size} power={power} squint={squint} talk={talk} />
      </div>
      <CyberBurst frame={frame - squintAt - 4} x={960} y={340} />

      {/* 字幕 */}
      {tl.lines.map((l) => (
        <Sequence key={l.id} from={l.from} durationInFrames={l.dur + 6}>
          <Subtitle text={l.text} frame={frame - l.from} duration={l.dur} keywords={KEYWORDS} speaker={speaker} />
        </Sequence>
      ))}

      {hasAnyVo && voBadge && (
        <div
          style={{
            position: 'absolute',
            right: 88,
            top: 84,
            fontFamily: FF.sans,
            fontSize: 18,
            fontWeight: 700,
            padding: '4px 12px',
            borderRadius: 6,
            color: 'rgba(200,220,255,0.75)',
            border: '1px solid rgba(143,184,255,0.35)',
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
        <Audio src={bgmTrack.src} loop volume={(f) => BGM_GAIN * interpolate(f, [0, 30, tl.total - 90, tl.total], [0, 1, 1, 0], clamp)} />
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

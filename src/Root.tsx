import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS } from './kit/theme';
import { LANDSCAPE, PORTRAIT, FilmLayout } from './kit/layout';
import { SafeAreaGuide } from './kit/guide';
import { DemoVideo, DemoProps } from './videos/demo/Video';
import { meta as demoMeta, timeline as demoTimeline } from './videos/demo/data';
import { Cover as DemoCover, CoverProps as DemoCoverProps, COVER_SIZE } from './videos/demo/Cover';

const dims = (l: FilmLayout) => ({ width: l.W, height: l.H });

// 每部片子两条轨：<id> 横屏 1920×1080、<id>-vert 竖屏 1080×1920，共用同一套组件与台本；
// 时长由各自的 voManifest.json 决定。渲染时用 --dir 选轨道。
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id={demoMeta.id}
      component={DemoVideo}
      defaultProps={{ bgm: 'auto', outro: 'dark' } as DemoProps}
      durationInFrames={demoTimeline.total}
      fps={FPS}
      {...dims(LANDSCAPE)}
    />
    <Composition
      id={`${demoMeta.id}-vert`}
      component={DemoVideo}
      defaultProps={{ bgm: 'auto', outro: 'dark' } as DemoProps}
      durationInFrames={demoTimeline.total}
      fps={FPS}
      {...dims(PORTRAIT)}
    />
    {/* 封面模板：16:9 / 4:3 / 9:16 三种比例 */}
    <Still id={`${demoMeta.id}-cover`} component={DemoCover} defaultProps={{ aspect: '16:9' } as DemoCoverProps} {...COVER_SIZE['16:9']} />
    <Still id={`${demoMeta.id}-cover-4x3`} component={DemoCover} defaultProps={{ aspect: '4:3' } as DemoCoverProps} {...COVER_SIZE['4:3']} />
    <Still id={`${demoMeta.id}-cover-9x16`} component={DemoCover} defaultProps={{ aspect: '9:16' } as DemoCoverProps} {...COVER_SIZE['9:16']} />
    {/* 裁切安全区指引：横屏录制素材放进竖屏成片时照着录 */}
    <Still id="kit-guide" component={SafeAreaGuide} width={1920} height={1080} />
  </>
);

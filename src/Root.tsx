import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS } from './kit/theme';
import { DemoVideo, DemoProps } from './videos/demo/Video';
import { meta as demoMeta, timeline as demoTimeline } from './videos/demo/data';
import { Cover as DemoCover, CoverProps as DemoCoverProps, COVER_SIZE } from './videos/demo/Cover';

// 每部片子一个合成，id 与 src/videos/<id>/meta.json 一致；时长由各自的 voManifest.json 决定
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id={demoMeta.id}
      component={DemoVideo}
      defaultProps={{ bgm: 'auto', outro: 'dark' } as DemoProps}
      durationInFrames={demoTimeline.total}
      fps={FPS}
      width={1920}
      height={1080}
    />
    {/* 封面模板：16:9 与 4:3 两种比例 */}
    <Still id={`${demoMeta.id}-cover`} component={DemoCover} defaultProps={{ aspect: '16:9' } as DemoCoverProps} {...COVER_SIZE['16:9']} />
    <Still id={`${demoMeta.id}-cover-4x3`} component={DemoCover} defaultProps={{ aspect: '4:3' } as DemoCoverProps} {...COVER_SIZE['4:3']} />
  </>
);

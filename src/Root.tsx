import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS } from './kit/theme';
import { LANDSCAPE, PORTRAIT, FilmLayout } from './kit/layout';
import { COVER_SIZE } from './kit/cover';
import { LandscapeInteractiveGuide, SafeAreaGuide } from './kit/guide';
import { DemoVideo, DemoProps } from './templates/demo/Video';
import { meta as demoMeta, timeline as demoTimeline } from './templates/demo/data';
import { Cover as DemoCover, CoverProps as DemoCoverProps } from './templates/demo/Cover';
import { ReleaseVideo, ReleaseProps } from './templates/release/Video';
import { meta as releaseMeta, timeline as releaseTimeline } from './templates/release/data';
import { Cover as ReleaseCover, CoverProps as ReleaseCoverProps } from './templates/release/Cover';

const dims = (l: FilmLayout) => ({ width: l.W, height: l.H });

// 公开框架默认入口：仅注册公开模板（demo / release）与安全区指引。
// 业务视频期次由 scripts/lib/resolve-video.mjs 按片子动态生成入口与隔离 publicDir，无需改动本文件。
export const RemotionRoot: React.FC = () => (
  <>
    {/* 通用暗色主题双轨示例 */}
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
    <Still id={`${demoMeta.id}-cover`} component={DemoCover} defaultProps={{ aspect: '16:9' } as DemoCoverProps} {...COVER_SIZE['16:9']} />
    <Still id={`${demoMeta.id}-cover-4x3`} component={DemoCover} defaultProps={{ aspect: '4:3' } as DemoCoverProps} {...COVER_SIZE['4:3']} />
    <Still id={`${demoMeta.id}-cover-9x16`} component={DemoCover} defaultProps={{ aspect: '9:16' } as DemoCoverProps} {...COVER_SIZE['9:16']} />

    {/* 裁切安全区指引：横屏录制素材放进竖屏成片时照着录 */}
    <Still id="kit-guide" component={SafeAreaGuide} width={1920} height={1080} />
    {/* 横屏 5 秒互动组件安全区指引（三连 / 关注 / 2 选项投票避让参考） */}
    <Still id="kit-guide-interactive" component={LandscapeInteractiveGuide} width={1920} height={1080} />

    {/* 版本速报模板示例 */}
    <Composition
      id={releaseMeta.id}
      component={ReleaseVideo}
      defaultProps={{ bgm: 'auto' } as ReleaseProps}
      durationInFrames={releaseTimeline.total}
      fps={FPS}
      {...dims(LANDSCAPE)}
    />
    <Still id={`${releaseMeta.id}-cover`} component={ReleaseCover} defaultProps={{ aspect: '16:9' } as ReleaseCoverProps} {...COVER_SIZE['16:9']} />
    <Still id={`${releaseMeta.id}-cover-4x3`} component={ReleaseCover} defaultProps={{ aspect: '4:3' } as ReleaseCoverProps} {...COVER_SIZE['4:3']} />
    <Still id={`${releaseMeta.id}-cover-9x16`} component={ReleaseCover} defaultProps={{ aspect: '9:16' } as ReleaseCoverProps} {...COVER_SIZE['9:16']} />
  </>
);

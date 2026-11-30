# Fairy Video Kit

开箱即用的绝区零 Fairy 风格 [Remotion](https://www.remotion.dev/) 暗色视频模板。只需 Node 24 与 ffmpeg 8，即可预览、渲染示例视频与封面；底乐、配音、实机录像、截图和头像全部按需补充，缺失时自动降级。

## 快速开始

```bash
npm install
npm run studio                # 浏览器预览
npm run render -- demo        # 渲染默认主题示例（out/*_原画.mp4 与 *_预览.mp4）
npm run cover -- demo         # 渲染 16:9 与 4:3 封面（out/covers/）
```

新建片子：复制 `src/videos/demo/` 为 `src/videos/<id>/`，改 `meta.json`、`lines.json`、`data.ts`、`Video.tsx`，在 `src/Root.tsx` 注册合成后执行 `npm run vo:sync -- <id>` 刷新时间轴。

## 用 Agent 制作

仓库为 Codex 与 Claude Code 各备了一份内容相同的项目说明和 `promo-video` Skill，在仓库目录启动即可。直接描述要做的视频，或显式调用：Codex 用 `$promo-video`，Claude Code 用 `/promo-video`。

## 目录结构

```text
AGENTS.md / CLAUDE.md                 # Agent 项目说明（Codex / Claude Code，内容相同）
.agents/skills/promo-video/           # 视频制作工作流 Skill（Codex）
.claude/skills/promo-video/           # 视频制作工作流 Skill（Claude Code）
public/sfx/                           # 内置程序合成音效与默认回退底乐 bed.wav
scripts/
  render.mjs                          # 统一渲染入口（render / cover / stills）
  sync_vo.mjs                         # 通用配音同步（计算时长与 60fps 口型包络）
  frames.mts                          # 查询章节与关键词全局帧
src/
  Root.tsx                            # 合成注册表
  kit/                                # 默认暗色主题与公共组件（扁平 8 文件）
  videos/demo/                        # 18 秒极简示例与封面模板
```

## 默认主题与组件（`src/kit/`）

- **配色（`theme.ts`）**：深夜蓝舞台 `#050A1C` / `#0A1438`、斜切面板蓝 `#2F5BFF → #0A1663`、主强调橙 `#FF8A1F`、辅助青 `#38BDF8`、告警红 `#FF4D6D`。
- **核心组件**：`FairyStage`（暗/浅双模舞台 + 可配四角 HUD）、`FairyEye`（纯 SVG 电子瞳，由 `power` / `upperLid` / `squint` / `think` / `talk` 驱动）、`Subtitle`（自动分屏与关键词高亮）、`SceneTitle`、`ShotWindow`、`ClipWindow`、`Tag`、`Sfx`、`OpenScene`、`OutroScene`、`SlantPanel`、`CyberBurst`、`StepCapsule`、`TerminalStamp`。
- **时间轴（`timeline.ts`）**：`buildTimeline` 按 `voManifest.json` 排帧；`makeSayAt` 将动画和音效对齐到台词中的具体字（无逐字时间戳时自动按字数比例估算）。

## 外置素材（全部可选，不入库）

| 路径 | 用途 | 缺失时的自动行为 | 补充方式 |
|---|---|---|---|
| `public/bgm/*` | 外置底乐（不强制，按视频风格自选） | 自动回退到内置 `public/sfx/bed.wav` | 放入任意音频（wav/mp3/m4a/ogg/flac）即生效；也可传 `--props='{"bgm":"none"}'` 静音 |
| `public/videos/<id>/vo/` | 逐句配音（任意录音或 TTS，推荐 Qwen3-TTS） | 无声预览（仍按 `voManifest.json` 驱动时长与口型） | 按台词 id 放入 `<id>.(wav\|mp3\|m4a)` 后运行 `npm run vo:sync -- <id>` |
| `public/videos/<id>/clips/` | 实机录像片段 | `ClipWindow` 自动渲染同风格暗色占位框 | 放入静音、1280×720 的 mp4 文件 |
| `public/videos/<id>/shots/` | 界面截图 | `ShotWindow` 自动渲染暗色占位框 | 放入对应图片文件 |
| `public/avatars/<login>.png` | 成员 / 贡献者头像 | `OpenScene` 自动渲染同尺寸首字母徽章 | 按名单放入对应 png |

## 许可

代码采用 GPL-3.0 协议。

本项目是非官方同人项目，与米哈游 / HoYoverse 无关；游戏相关名称与形象权利归原权利人所有。

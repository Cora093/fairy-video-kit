# Fairy Video Kit

开箱即用的绝区零 Fairy 风格 [Remotion](https://www.remotion.dev/) 暗色视频模板。只需 Node 24 与 ffmpeg 8，即可预览、渲染示例视频与封面；底乐、配音、实机录像、截图和头像全部按需补充，缺失时自动降级。

## 快速开始

```bash
npm install
npm run studio                 # 浏览器预览（合成列表里 <id> 横屏、<id>-vert 竖屏）
npm run render -- demo         # 交互选择生成方向后渲染（out/*_原画.mp4 与 *_预览.mp4）
npm run render -- demo --dir=v # 直接指定：h 横屏 / v 竖屏 / both 双轨
npm run cover -- demo          # 渲染 16:9、4:3 与 9:16 封面（out/covers/）
npm run guide                  # 输出裁切安全区指引（out/guide/safe-area.png）
```

新建片子：复制 `src/videos/demo/` 为 `src/videos/<id>/`，改 `meta.json`、`lines.json`、`data.ts`、`Video.tsx`，在 `src/Root.tsx` 注册 `<id>`、`<id>-vert` 与三种封面后执行 `npm run vo:sync -- <id>` 刷新时间轴。

## 双轨画幅（横屏 / 竖屏）

同一份台本与组件出两种画幅，坏处没有、代价是一次性把布局令牌化：

- **合成**：`<id>` = `1920×1080`，`<id>-vert` = `1080×1920`，均 60fps，共用 `Video.tsx`。
- **布局令牌**（`src/kit/layout.ts`）：标题、字幕、成员墙、片尾卡、HUD 的字号与锚点按画幅各一套；组件用 `useLayout()` 从合成尺寸自动取，不需要传比例。
- **镜头坐标**：每部片子在自己的 `data.ts` 里用 `STAGE[orient]` / `EYE_POS[orient]` 各给一套（窗口位置、电子瞳走位、标签横排位置）。
- **字幕**：横屏每屏 20 字、竖屏 13 字，说话人标签在竖屏自动改为字幕上方。
- **渲染**：`npm run render -- <id>` 会先问方向；脚本化时传 `--dir=h|v|both`，竖屏或双轨输出文件名带 `_横屏` / `_竖屏` 便于区分（单横屏保持原命名）。

### 裁切安全区指引

竖屏成片里，16:9 实机素材整幅等比缩到 1080 宽、只占 607px 高（约 1/3 屏），上方是标题带、下方是字幕带。`npm run guide` 会输出一张 `out/guide/safe-area.png`，给录素材的人照着录：

- 画面内文字按源分辨率 ≥48px 写（缩到 1080 宽后才是成片 27px）。
- 关键数值、任务进度、UI 判定点放中央 60%；两侧各约 656px 在裁切与缩略预览里会丢。
- 中央 608×1080 竖条是「竖屏裁切安全区」：封面裁切、平台自动裁切、将来改放大裁切都只保这条。
- 竖屏底部约 220px 是平台 UI / 手势区，不放信息。

## 用 Agent 制作

仓库为 Codex 与 Claude Code 各备了一份内容相同的项目说明和 `promo-video` Skill，在仓库目录启动即可。直接描述要做的视频，或显式调用：Codex 用 `$promo-video`，Claude Code 用 `/promo-video`。

## 目录结构

```text
AGENTS.md / CLAUDE.md                 # Agent 项目说明（Codex / Claude Code，内容相同）
.agents/skills/promo-video/           # 视频制作工作流 Skill（Codex）
.claude/skills/promo-video/           # 视频制作工作流 Skill（Claude Code）
public/sfx/                           # 内置程序合成音效与默认回退底乐 bed.wav
scripts/
  render.mjs                          # 统一渲染入口（video / cover / stills / guide）
  sync_vo.mjs                         # 通用配音同步（计算时长与 60fps 口型包络）
  tts_qwen3.py                        # Fairy 参考语音合成脚本（Qwen3-TTS 零样本克隆）
  frames.mts                          # 查询章节与关键词全局帧
voice/fairy/                          # 精选 Fairy 参考干声（r0~r3）、清单与声纹均值基准
src/
  Root.tsx                            # 合成注册表（每片横屏 + 竖屏 + 三种封面）
  kit/                                # 默认暗色主题与公共组件（扁平 10 文件）
  videos/demo/                        # 18 秒极简示例、双轨坐标与封面模板
```

## 默认主题与组件（`src/kit/`）

- **画幅令牌（`layout.ts`）**：`LANDSCAPE` / `PORTRAIT` 两套，含标题、字幕、成员墙、片尾卡、HUD、步骤胶囊的字号与锚点；`useLayout()` 按合成宽高自动判定。
- **配色（`theme.ts`）**：深夜蓝舞台 `#050A1C` / `#0A1438`、斜切面板蓝 `#2F5BFF → #0A1663`、主强调橙 `#FF8A1F`、辅助青 `#38BDF8`、告警红 `#FF4D6D`。
- **核心组件**：`FairyStage`（暗/浅双模舞台 + 可配四角 HUD）、`FairyEye`（纯 SVG 电子瞳，由 `power` / `upperLid` / `squint` / `think` / `talk` 驱动）、`Subtitle`（自动分屏与关键词高亮）、`SceneTitle`、`ShotWindow`、`ClipWindow`、`Tag`、`Sfx`、`OpenScene`、`OutroScene`、`SlantPanel`、`CyberBurst`、`StepCapsule`、`TerminalStamp`、`SafeAreaGuide`（`guide.tsx`，裁切安全区指引注册为 `kit-guide` 静帧）。
- **时间轴（`timeline.ts`）**：`buildTimeline` 按 `voManifest.json` 排帧；`makeSayAt` 将动画和音效对齐到台词中的具体字（无逐字时间戳时自动按字数比例估算）。

## 外置素材（全部可选，不入库）

| 路径 | 用途 | 缺失时的自动行为 | 补充方式 |
|---|---|---|---|
| `public/bgm/*` | 外置底乐（不强制，按视频风格自选） | 自动回退到内置 `public/sfx/bed.wav` | 放入任意音频（wav/mp3/m4a/ogg/flac）即生效；也可传 `--props='{"bgm":"none"}'` 静音 |
| `voice/fairy-local/` | 本机替换用的 Fairy 参考干声（格式同 `voice/fairy/`：`refs.json`、参考 wav、可选 `centroid_qwen3.npz`） | `scripts/tts_qwen3.py` 使用仓库内置 `voice/fairy/` | 按 `voice/fairy/refs.json` 的格式放入参考干声与清单，存在 `refs.json` 即优先使用 |
| `public/videos/<id>/vo/` | 逐句配音（任意录音或 TTS，可用 `scripts/tts_qwen3.py` 合成） | 无声预览（仍按 `voManifest.json` 驱动时长与口型） | 运行 `python scripts/tts_qwen3.py <id>` 自动生成并同步，或手动放入 `<id>.(wav\|mp3\|m4a)` 后运行 `npm run vo:sync -- <id>` |
| `public/videos/<id>/clips/` | 实机录像片段 | `ClipWindow` 自动渲染同风格暗色占位框 | 放入静音、1280×720 的 mp4 文件 |
| `public/videos/<id>/shots/` | 界面截图 | `ShotWindow` 自动渲染暗色占位框 | 放入对应图片文件 |
| `public/avatars/<login>.png` | 成员 / 贡献者头像 | `OpenScene` 自动渲染同尺寸首字母徽章 | 按名单放入对应 png |

## Fairy 语音合成（可选）

仓库内置精选 Fairy 参考干声与声纹均值基准（`voice/fairy/`）以及基于 **Qwen3-TTS** 的参考脚本 `scripts/tts_qwen3.py`。在独立 Python（>= 3.9）环境中安装依赖并下载推荐模型 `Qwen/Qwen3-TTS-12Hz-1.7B-Base` 即可直接按台本合成：

```bash
pip install -U qwen-tts
# 国内推荐先用 ModelScope 下载到本地 models/ 目录；海外也可跳过此步，首次运行自动从 Hugging Face 拉取
pip install -U modelscope
modelscope download --model Qwen/Qwen3-TTS-12Hz-1.7B-Base --local_dir models/Qwen3-TTS-12Hz-1.7B-Base

python scripts/tts_qwen3.py demo    # 合成 demo 台本并自动刷新 voManifest.json
```

本机存在 `voice/fairy-local/refs.json` 时优先使用该目录（见外置素材表）。支持通过 `--ref <键名>`（见所用目录的 `refs.json`，内置为 r0~r3）切换参考风格、`--n 3` 多抽按声纹相似度自动择优，或传 `--model Qwen/Qwen3-TTS-12Hz-0.6B-Base` 使用轻量模型。

## 许可

代码采用 GPL-3.0 协议。

本项目是非官方同人项目，与米哈游 / HoYoverse 无关；游戏相关名称与形象权利归原权利人所有。

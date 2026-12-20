# Fairy Video Kit

开箱即用的绝区零 Fairy 风格 [Remotion](https://www.remotion.dev/) 暗色视频制作框架。只需 Node 24 与 ffmpeg 8，即可预览、渲染示例视频与封面；底乐、配音、实机录像、截图和头像全部按需补充，缺失时自动降级。

框架采用**单期隔离渲染**（自动生成单期动态入口与按片子挂载的临时 `publicDir`），公开框架仓与私有业务期次仓（默认 `workspace/`，可通过 `--content-dir` 或 `FAIRY_CONTENT_DIR` 指向任意平级仓库）完全解耦。

## 快速开始

```bash
npm install
npm run studio                 # 浏览器预览公开模板；传入 <id> 可单期隔离预览
npm run render -- demo         # 交互选择生成方向后渲染（out/demo/）
npm run render -- demo --dir=v # 直接指定：h 横屏 / v 竖屏 / both 双轨
npm run cover -- demo          # 渲染 16:9、4:3 与 9:16 封面（out/demo/）
npm run guide                  # 输出竖屏裁切与横屏互动安全区指引（scratch/guide/）
```

新建业务片子：在私有内容仓 `workspace/episodes/<系列>/<id>/` 下复制 `src/templates/demo/`（或 `src/templates/release/`），使用 `@kit/*` 导入公共组件，配置 `meta.json`、`lines.json`、`data.ts`、`Video.tsx`、`publish.md` 后直接运行 `npm run vo:sync -- <id>` 与 `npm run render -- <id>`，**无需修改公开仓 `src/Root.tsx`**。

## 双轨画幅（横屏 / 竖屏）

同一份台本与组件出两种画幅：

- **合成**：`<id>` = `1920×1080`，`<id>-vert` = `1080×1920`，均 60fps，共用 `Video.tsx`。
- **布局令牌**（`src/kit/layout.ts`）：标题、字幕、成员墙、片尾卡、HUD 的字号与锚点按画幅各一套；组件用 `useLayout()` 从合成尺寸自动取。
- **镜头坐标**：每部片子在自己的 `data.ts` 里用 `STAGE[orient]` / `EYE_POS[orient]` 各给一套。
- **字幕**：横屏每屏 20 字、竖屏 13 字，说话人标签在竖屏自动改为字幕上方。
- **渲染**：`npm run render -- <id>` 会先问方向；脚本化时传 `--dir=h|v|both`，竖屏或双轨输出文件名带 `_横屏` / `_竖屏`。

### 安全区指引（竖屏裁切 & 横屏 5 秒互动区）

运行 `npm run guide`（可用 `--only=crop|interactive` 单独出图）会输出两张指引图到 `scratch/guide/`：

1. **竖屏裁切安全区（`scratch/guide/safe-area.png`）**：
   - 竖屏成片里，16:9 实机素材整幅等比缩到 1080 宽、只占 607px 高（约 1/3 屏），上方是标题带、下方是字幕带。
   - 画面内文字按源分辨率 ≥48px 写（缩到 1080 宽后才是成片 27px）。
   - 关键数值、任务进度、UI 判定点放中央 60%；两侧各约 656px 在裁切与缩略预览里会丢。
   - 中央 608×1080 竖条是「竖屏裁切安全区」；竖屏底部约 220px 是平台 UI / 手势区，不放信息。

2. **横屏 5 秒互动组件安全区（`scratch/guide/interactive-safe-area.png`，按需留出）**：
   - 平台互动组件（例如 B 站三连/关注卡片、关联视频）与引导性问答投票均在**平台后台外置添加**，不画进视频画面里。
   - 横屏 `1920×1080` 看每期内容与投放情况**按需留出约 5 秒**（`LANDSCAPE_INTERACTIVE_FRAMES = 300` 帧 @ 60fps）无关键字幕的避让段（放片尾或中段均可；不计划投放时不必强留，竖屏不额外加此段）。
   - **时长与复用工具**：片尾需留 5 秒时可用 `withInteractiveTail(GAPS)`（中段留白可在 `lines.json` 用 `pause: 5`）；留出该段时总时长预算 = 正片时长 + 5 秒。
   - **空间避让参考**（常量见 `LANDSCAPE_INTERACTIVE_SAFE`）：核心标题/Logo 落在核心安全区（`x: 120–1280, y: 120–780`），为右侧外置互动区（`x: 1320–1800, y: 160–780`）或无字幕底部互动区（`x: 360–1560, y: 800–944`）让位；底部 120px 为播放器控制条禁区。
   - **片尾让位与审片预览**：`OutroScene` 按需支持 `interactiveLayout="compact-top" | "shift-left"`（默认 `"default"`）；`InteractiveSafeOverlay` 默认关闭，仅在 Studio 或 `npm run stills -- <id> - <帧号> --dir=h --safe-area` 审片核对时显示，正式成片不导出。
   - **引导性问答投票（可选 · 平台后台配置）**：每期可设计 **1 个引导性问答投票（一般 2 个选项）**，把问题、选项 A、选项 B 与投放位置/时间点记入 `publish.md` 供发布时在平台后台配置；无需求直接写「无 / 暂不启用」。

## 用 Agent 制作

仓库为 Codex 与 Claude Code 各备了一份内容相同的项目说明和 `promo-video` Skill，在仓库目录启动即可。直接描述要做的视频，或显式调用：Codex 用 `$promo-video`，Claude Code 用 `/promo-video`。

## 目录结构

```text
AGENTS.md / CLAUDE.md                 # Agent 项目说明（Codex / Claude Code，内容相同）
.agents/skills/promo-video/           # 视频制作工作流 Skill（Codex）
.claude/skills/promo-video/           # 视频制作工作流 Skill（Claude Code）
config.example.json                   # 本机路径配置模板（可覆盖 contentDir / mediaDir 等）
public/sfx/                           # 内置程序合成音效与默认回退底乐 bed.wav
scripts/
  lib/resolve-video.mjs               # 片子路径解析、单期动态入口与 staging publicDir 隔离
  render.mjs                          # 统一渲染入口（video / cover / stills / guide）
  studio.mjs                          # 单期/模板 Remotion Studio 预览入口
  sync_vo.mjs                         # 通用配音同步（计算时长与 60fps 口型包络）
  tts_qwen3.py                        # Fairy 参考语音合成脚本（Qwen3-TTS 零样本克隆）
  frames.mts                          # 查询章节与关键词全局帧
voice/fairy/                          # 精选 Fairy 参考干声（r0~r3）、清单与声纹均值基准
src/
  Root.tsx                            # 公开模板默认入口（仅注册 demo / release / kit-guide）
  kit/                                # 默认暗色主题与公共组件（含 cover.tsx / release.tsx）
  templates/
    demo/                             # 18 秒极简双轨示例与封面模板
    release/                          # 版本速报模板示例（内容由 release.json 驱动）
```

> 私有业务期次、大体积媒体、最终成片与封面以及临时审片产物分别放在本地忽略的 `workspace/`、`media/<id>/`（含 `media/shared/`、`media/references/`）、`out/<id>/` 与 `scratch/`，不进入本公开仓库。

## 默认主题与组件（`src/kit/`）

- **画幅令牌（`layout.ts`）**：`LANDSCAPE` / `PORTRAIT` 两套，含标题、字幕、成员墙、片尾卡、HUD、步骤胶囊的字号与锚点，以及横屏 5 秒互动安全区常量 `LANDSCAPE_INTERACTIVE_SAFE` 与 `InteractivePoll` 类型；`useLayout()` 按合成宽高自动判定。
- **配色（`theme.ts`）**：深夜蓝舞台 `#050A1C` / `#0A1438`、斜切面板蓝 `#2F5BFF → #0A1663`、主强调橙 `#FF8A1F`、辅助青 `#38BDF8`、告警红 `#FF4D6D`。
- **封面原语（`cover.tsx`）**：`Big`、`Chip`、`INK`、`COVER_SIZE`、`CoverAspect`、`CoverProps`，供所有片子封面直接从 `@kit/cover` 导入。
- **核心组件**：`FairyStage`、`FairyEye`、`Subtitle`、`SceneTitle`、`ShotWindow`、`ClipWindow`、`Tag`、`Sfx`、`OpenScene`、`OutroScene`（支持 `interactiveLayout`）、`SlantPanel`、`CyberBurst`、`StepCapsule`、`TerminalStamp`、`SafeAreaGuide`、`LandscapeInteractiveGuide`、`InteractiveSafeOverlay`。
- **时间轴（`timeline.ts`）**：`buildTimeline`、`withInteractiveTail`、`tailInteractiveWindow`、`makeSayAt`、`makeCueAt`、`talkAt`。
- **版本速报模板（`release.tsx`）**：`ReleaseHero`、`ChangeOverview`、`ChangeRail`、`ChangeCard`、`NoticeBoard`。

## 外置素材（全部可选，不入库）

| 路径 | 用途 | 缺失时的自动行为 | 补充方式 |
|---|---|---|---|
| `public/bgm/*` | 全局外置底乐 | 自动回退到内置 `public/sfx/bed.wav` | 放入任意音频即生效；也可传 `--props='{"bgm":"none"}'` 静音 |
| `public/avatars/<login>.png` | 成员 / 贡献者头像 | `OpenScene` 自动渲染同尺寸首字母徽章 | 按名单放入对应 png |
| `voice/fairy-local/` | 本机替换用 Fairy 参考干声（格式同 `voice/fairy/`） | `scripts/tts_qwen3.py` 使用内置 `voice/fairy/` | 放入参考干声与 `refs.json`，存在即优先使用 |
| `media/<id>/vo/`（全新克隆可用 `public/videos/<id>/vo/`） | 逐句配音 | 无声预览（按 `voManifest.json` 驱动时长与口型） | 运行 `python scripts/tts_qwen3.py <id>` 或手动放入音频后运行 `npm run vo:sync -- <id>` |
| `media/<id>/clips/` | 实机录像片段 | `ClipWindow` 自动渲染同风格暗色占位框 | 放入静音、1280×720 的 mp4 文件 |
| `media/<id>/shots/` | 界面截图 | `ShotWindow` 自动渲染暗色占位框 | 放入对应图片文件 |
| `media/shared/` | 跨期复用素材（在 `meta.json` 的 `mediaDeps` 声明 `"shared"`） | 自动降级占位 | 放入共用录像/图片后在目标片 `meta.json` 声明 `mediaDeps` |

## Fairy 语音合成（可选）

仓库内置精选 Fairy 参考干声与声纹均值基准（`voice/fairy/`）以及基于 **Qwen3-TTS** 的参考脚本 `scripts/tts_qwen3.py`：

```bash
pip install -U qwen-tts
# 国内推荐先用 ModelScope 下载到本地 models/ 目录；海外也可跳过此步，首次运行自动从 Hugging Face 拉取
pip install -U modelscope
modelscope download --model Qwen/Qwen3-TTS-12Hz-1.7B-Base --local_dir models/Qwen3-TTS-12Hz-1.7B-Base

python scripts/tts_qwen3.py demo    # 合成 demo 台本并自动刷新 voManifest.json
```

本机存在 `voice/fairy-local/refs.json` 时优先使用该目录。支持 `--ref <键名>`、`--n 3` 多抽声纹择优、`--content-dir <路径>` 与 `--model Qwen/Qwen3-TTS-12Hz-0.6B-Base`。

## 许可

代码采用 GPL-3.0 协议。

本项目是非官方同人项目，与米哈游 / HoYoverse 无关；游戏相关名称与形象权利归原权利人所有。

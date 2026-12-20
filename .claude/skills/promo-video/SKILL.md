---
name: promo-video
description: >-
  本仓库的轻量 Remotion 视频制作工作流，双轨画幅（横屏 1920×1080 / 竖屏 1080×1920）与单期隔离渲染。在新建视频、改台本或场景、同步配音音频、查帧核对画面、或渲染成片与封面时使用。
---

# 视频制作工作流

基于 `src/kit/` 默认暗色主题与 `src/templates/{demo,release}/` 模板制作视频。所有外置素材（配音、底乐、实机录像、截图、头像）均为可选，由 `src/kit/assets.ts` 自动探测并降级。

所有渲染/核对帧/封面命令均由 `scripts/lib/resolve-video.mjs` 自动组装单期动态入口与按片子隔离的 staging `publicDir`，**新增业务期次无需修改公开仓 `src/Root.tsx`**。

## 核心步骤

按顺序执行；每步满足完成判据后再进入下一步。

### 1. 定方向、定范围或建目录
- **先定生成方向**（必问，不要默认横屏）：横屏 `1920×1080`、竖屏 `1080×1920`，还是双轨各出一版。方向决定摆位、时长预算与素材要求，改口比改片便宜。
- **排期与互动留白（看情况按需留出）**：
  - 平台互动组件（三连/关注卡片、关联视频）和引导性问答投票都是**平台后台外置添加**，不要画进视频画面里。
  - **横屏 `1920×1080`**：看每期内容与投放计划决定是否留出约 **5 秒**（300 帧 @ 60fps）无关键字幕的互动安全区，以及放片尾还是放中段；仅在决定留出时把这 5 秒计入总时长预算，无需投放则不必硬加。
  - **竖屏 `1080×1920`**：不额外加横屏互动段，按竖屏节奏收尾即可（底部预留约 220px 平台 UI/手势区）。
- **引导性问答投票（可选 · 平台后台配置）**：每期可设计 **1 个引导性问答投票（一般 2 个选项）**，把文案与投放位记入 `publish.md` 供发布时在平台后台添加；无需求直接标「无 / 暂不启用」。
- **修改已有片子**：明确目标目录（业务期次在 `workspace/episodes/<系列>/<id>/`，公开模板在 `src/templates/<id>/`）、要改动的章节 id 与台词 id。
- **新建业务片子**：在 `workspace/episodes/<系列>/<id>/` 下复制 `src/templates/demo/`（或版本速报复制 `src/templates/release/`，模板已自带 `publish.md` 模板与可选互动安全区预览挂载），将组件导入统一写成 `@kit/*`（封面原语从 `@kit/cover` 导入），配置 `meta.json`（`id`、`title`、`tracks`、`covers`、`mediaDeps`）并填写 `publish.md`。
- **多期并行制作**：在 `workspace/` 私有仓建 `git worktree`，运行框架命令时附带 `--content-dir <worktree路径>` 即可共享根仓 `node_modules` 与脚本。
- **完成判据**：已问过方向；目标片子路径、`meta.json`、`publish.md`（含是否按需留出横屏互动区及投票状态）、章节 id 与台词 id 已明确；未修改公开仓 `src/Root.tsx`。

### 2. 改台本并同步时间轴
- 编写或润色 Fairy 风格旁白前，先读取 `references/fairy-persona.md`（人设称呼、句式节奏、OOC 禁区与正反例）。
- 编辑片子目录下的 `lines.json`（每句含 `id`、`scene`、`text`；需调整 TTS 停顿或读音时可加可选 `tts` 字段，`text` 仍驱动字幕与对位；画面需要演示时间或中段外置互动停留时可加可选 `pause` 字段，单位为秒）。
- **横屏 5 秒互动段排期（按需）**：若本期计划在横屏片尾投放平台外置互动组件，可在 `data.ts` 用 `withInteractiveTail(GAPS)` 留足片尾 300 帧（并用 `tailInteractiveWindow(timeline)` 获取区间），核心结论与关键字幕在互动段前说完；若放中段则给对应台词加 `pause: 5`；不计划投放则保持常规节奏即可。
- 修改任意句子的 `text` 后，核对该片 TSX 文件中所有 `sayAt(lineId, word)`，确保每个 `word` 都原样出现在对应 `text` 中（缺失会在运行时抛错）。
- 增删台词或增改配音后，运行 `npm run vo:sync -- <id>` 刷新 `voManifest.json`（自动从 `media/<slug>/vo/` 读取音频；无音频句子自动估算占位时长）。
- **完成判据**：`voManifest.json` 与 `lines.json` 一致，且 `npm run typecheck`（业务片另跑 `npx tsc -p workspace/tsconfig.json --noEmit`）通过。

### 3. 编排场景
- 直接通过 `@kit/*` 复用 `src/kit/` 组件（`FairyStage`、`FairyEye`、`Subtitle`、`SceneTitle`、`ClipWindow`、`ShotWindow`、`Tag`、`Sfx`、`OpenScene`、`OutroScene`、`SlantPanel`、`CyberBurst`、`StepCapsule`、`TerminalStamp`、`InteractiveSafeOverlay`、`cover.tsx`）。这些组件的字号与锚点由 `useLayout()` 自动取，不用传比例参数。
- **横屏 5 秒互动组件安全区参考（按需）**（详见 `LANDSCAPE_INTERACTIVE_SAFE` 与 `npm run guide` → `scratch/guide/interactive-safe-area.png`）：
  - 互动卡片和投票均在平台后台外置添加；若本期留出了互动窗口，将窗口内关键标题、Logo、主视觉落在核心内容安全区（`x: 120–1280, y: 120–780`），为右侧外置互动区（`x: 1320–1800, y: 160–780`）、底部备选互动区（`x: 360–1560, y: 800–944`，无字幕时用）及底边 120px 播放器控制条禁区让位。
  - 片尾需给外置组件让位时，`OutroScene` 可按需传 `interactiveLayout="compact-top"`（品牌卡上收，让出底部）或 `interactiveLayout="shift-left"`（品牌卡左移，让出右侧）；不传则保持 `"default"`。
  - 横屏视频组件可挂载 `<InteractiveSafeOverlay show={showSafeArea} from={interactiveWindow.from} durationFrames={interactiveWindow.dur} />` 方便核对，`showSafeArea` 必须默认 `false`，确保正式成片永不导出辅助线。
- **镜头坐标横竖各一套**：在该片 `data.ts` 里按 `Record<Orient, …>` 写 `STAGE` 与 `EYE_POS`。竖屏画布 1080 宽，电子瞳直径通常要放大到接近画宽才撑得住构图，不能沿用横屏 380px。
- **竖屏构图约定**：16:9 实机素材走全幅通栏 `x=0, w=1080`，高 607（约 1/3 屏），`y≈520`；标题带在上（180–430），字幕带走 `L.subtitle.bottom≈300`；片尾卡竖排居中。上下留白用标题与字幕填，不做裁切放大。
- **录制规范**：竖屏用到的实机素材按「裁切安全区指引」录（运行 `npm run guide` 生成 `scratch/guide/safe-area.png`）：关键数值/UI 判定点放中央 60%，画面内文字源字号 ≥48px，四周 5% 与底部 220px 不放信息。
- **跨期素材引用**：如需复用其他期次的实机素材，将其放入 `media/shared/` 并在本片 `meta.json` 添加 `"mediaDeps": ["shared"]`，代码中引用 `videos/shared/...`。
- 动画入场、标签弹出与音效时刻统一用 `sayAt(lineId, word)` 锚定；换场保持 `FairyStage` 连续，场景主体包在 `SceneFade` 中并配 `whoosh` 音效。
- **完成判据**：类型检查零错误；若本期留出了横屏互动安全区，核对窗口内核心信息无遮挡；若出竖屏，核对帧里字幕不超两行、无元素越界。

### 4. 核对、渲染与收尾
- 查章节区间、关键词全局帧与横屏片尾静默参考：`npm run frames -- <id> [lineId:word ...]`。
- 输出半分辨率核对图到 `scratch/check/<id>/`：`npm run stills -- <id> - <帧1,帧2,...> --dir=h|v|both`，逐张查看生成图片，确认对位准确、文字清晰、元素无遮挡。双轨时两条都看。
- 若本期留出了横屏互动安全区，可追加 `--safe-area` 核对外置组件避让（仅作用于 `stills`，不影响正式渲染）：`npm run stills -- <id> - <目标帧号> --dir=h --safe-area`。
- 渲染定稿成品（方向按第 1 步的结论传，不要默认横屏）：
  - 正片：`npm run render -- <id> --dir=h|v|both [备注]` → `out/<slug>/<标题>_<时间>[_横屏|_竖屏][_<备注>]_原画.mp4` 与 `_预览.mp4`。
  - 封面：`npm run cover -- <id>`（可用 `--only=16x9|4x3|9x16`）→ `out/<slug>/<id>_cover_<比例>.png`。
  - 安全区指引：`npm run guide`（可用 `--only=crop|interactive`）→ `scratch/guide/safe-area.png`（竖屏裁切）与 `scratch/guide/interactive-safe-area.png`（横屏外置互动区参考）。
- 更新 `publish.md` 记录定稿成片/封面清单、标题、简介、标签、横屏外置互动区留白说明、平台后台引导性问答投票（无需求标「无 / 暂不启用」）与发布状态，同步副本至 `out/<slug>/publish.md`。
- **完成判据**：核对图已逐张目视确认、成品文件已输出到 `out/<slug>/`、`publish.md` 已更新。

## `publish.md` 引导性问答投票字段模板

投票与互动卡片均在**平台后台外置添加**（不画进视频画面）。每期可选设计 **1 个引导性问答投票（一般 2 个选项）** 写入 `publish.md`，无需求时整节标注「无 / 暂不启用」：

```markdown
## 引导性问答投票（可选 · 平台后台外置添加 · 每期最多 1 个，一般 2 个选项）

- **状态**：启用 / 无（暂不启用）
- **问题**：<引导性问题，简短口语化，便于 3 秒内看懂>
- **选项 A**：<选项一>
- **选项 B**：<选项二>
- **平台后台投放位置 / 时间点**：<例如：B 站互动投票组件，横屏片尾 5 秒右侧预留区或中段停顿处>
```

## 封面产出要求

先明确视频属于「普通视频」还是「课程」，按对应规格输出到 `out/<slug>/`；排版保持右下角留空给平台时长或状态角标，导出后逐张目视核对。

| 类型 | 封面版本 | 尺寸与比例 | 格式与大小 | 渲染方式 |
|---|---|---|---|---|
| 普通视频 | 16:9（1 张） | `1920×1080`（16:9） | PNG / JPEG | `npm run cover -- <id>` → `out/<slug>/<id>_cover_16x9.png` |
| 普通视频 | 4:3（1 张） | `1440×1080`（4:3） | PNG / JPEG | `npm run cover -- <id>` → `out/<slug>/<id>_cover_4x3.png` |
| 普通视频 | 9:16（1 张，竖屏成片必备） | `1080×1920`（9:16） | PNG / JPEG | `npm run cover -- <id>` → `out/<slug>/<id>_cover_9x16.png` |
| 课程 | 横版封面（1 张） | 建议 ≥ `1146×717`，最低 ≥ `960×600`（16:10） | PNG / JPEG，≤ 5 MB | 在片子 `register.tsx` 注册 `<Still>` 后用 `npx remotion still` 渲染 |
| 课程 | 竖版封面（1 张） | 建议 `412×550`（约 3:4） | PNG / JPEG，≤ 5 MB | 在片子 `register.tsx` 注册 `<Still>` 后用 `npx remotion still` 渲染 |

- 课程竖版封面不可直接横图裁切，需按竖构图单独排版。
- 课程封面导出后检查单张体积 ≤ 5 MB；PNG 超限时改用 `--image-format=jpeg` 导出。

## 可选素材约定（按需放入，缺省自动降级）

- **配音（`media/<slug>/vo/<lineId>.(wav|mp3|m4a|ogg|flac|aac)`）**：增改音频后必须运行 `npm run vo:sync -- <id>`。
- **底乐（`public/bgm/*`）**：默认 `bgm: "auto"` 播放 `public/bgm/` 下首个音频，目录为空回退内置 `public/sfx/bed.wav`。
- **实机与截图（`media/<slug>/clips/*.mp4`、`shots/*.png`）**：缺文件时 `ClipWindow` / `ShotWindow` 自动渲染同风格暗色占位框。
- **跨期共享素材（`media/shared/`）**：在目标片 `meta.json` 声明 `"mediaDeps": ["shared"]`，代码中引用 `videos/shared/...`。
- **头像（`public/avatars/<login>.png`）**：缺文件时 `OpenScene` 自动渲染同尺寸暗色首字母徽章。

## Fairy 配音合成（参考流程）

仓库内置精选 Fairy 参考干声与声纹均值基准（`voice/fairy/`）以及基于 **Qwen3-TTS** 的合成脚本 `scripts/tts_qwen3.py`。本机存在 `voice/fairy-local/refs.json`（不入库）时自动优先使用。

```bash
python scripts/tts_qwen3.py <id>                 # 合成全部缺失台词并刷新 voManifest.json
python scripts/tts_qwen3.py <id> r01 r02         # 仅重录指定台词（自动覆盖旧文件）
python scripts/tts_qwen3.py <id> --ref r2 --n 5  # 切换参考风格并按声纹相似度择优
```

## 硬性约定

- **严禁把各期大体积视频或临时文件放入 `public/`**；`public/` 仅保留全局轻量公共底包（`sfx/`、`bgm/`、`avatars/`），临时审片图、候选 `.npy`、日志一律放 `scratch/`，最终成片与封面一律放 `out/<slug>/`。
- 每次新增或替换配音文件后立即执行 `npm run vo:sync -- <id>`，避免旧 `voManifest.json` 导致口型错位或音频截断。
- 框架改动提交到根仓，业务期次提交到 `workspace/` 私有仓；保持两者完全独立。

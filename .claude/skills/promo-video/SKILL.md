---
name: promo-video
description: >-
  本仓库的轻量 Remotion 视频制作工作流。在新建视频、修改台本或场景、同步配音音频、查帧核对画面、或渲染成片与封面时使用。
---

# 视频制作工作流

基于 `src/kit/` 默认暗色主题与 `src/videos/demo/` 模板制作视频。所有外置素材（配音、底乐、实机录像、截图、头像）均为可选，由 `src/kit/assets.ts` 自动探测并降级。

## 核心步骤

按顺序执行；每步满足完成判据后再进入下一步。

### 1. 定范围或建目录
- **修改已有片子**：明确目标目录 `src/videos/<id>/`、要改动的章节 id 与台词 id。
- **新建片子**：复制 `src/videos/demo/` 为 `src/videos/<id>/`，更新 `meta.json`（`id`、`title`）、`data.ts`（`SceneId`、`EYE_POS`、`KEYWORDS`），并在 `src/Root.tsx` 注册 `<id>`、`<id>-cover`、`<id>-cover-4x3`。
- **新建版本速报**：复制 `src/videos/release/`，改 `meta.json`、`release.json`（版本号、更新路径、更新项、注意事项、反馈渠道）与 `lines.json`。每个更新项对应一个章节 `c1…cN`；锚点写成 `"台词id:词"`，该词必须原样出现在对应台词里。同样在 `src/Root.tsx` 注册三个 id。
- **完成判据**：目标片子 id、章节 id、台词 id 已明确，且已在 `src/Root.tsx` 注册。

### 2. 改台本并同步时间轴
- 编写或润色 Fairy 风格旁白前，先读取 `references/fairy-persona.md`（人设称呼、句式节奏、OOC 禁区与正反例）。
- 编辑 `src/videos/<id>/lines.json`（每句含 `id`、`scene`、`text`；需调整 TTS 停顿或读音时可加可选 `tts` 字段，`text` 仍驱动字幕与对位）。
- 修改任意句子的 `text` 后，核对该片 TSX 文件中所有 `sayAt(lineId, word)`，确保每个 `word` 都原样出现在对应 `text` 中（缺失会在运行时抛错）。
- 增删台词或增改配音后，运行 `npm run vo:sync -- <id>` 刷新 `voManifest.json`（无音频的句子自动估算占位时长并用合成波形驱动口型）。
- **完成判据**：`voManifest.json` 与 `lines.json` 一致，且 `npm run typecheck` 通过。

### 3. 编排场景
- 直接复用 `src/kit/` 组件（`FairyStage`、`FairyEye`、`Subtitle`、`SceneTitle`、`ClipWindow`、`ShotWindow`、`Tag`、`Sfx`、`OpenScene`、`OutroScene`、`SlantPanel`、`CyberBurst`、`StepCapsule`、`TerminalStamp`）。
- 动画入场、标签弹出与音效时刻统一用 `sayAt(lineId, word)` 锚定，换配音后节奏自动跟随。
- 换场保持 `FairyStage` 连续，场景主体包在 `SceneFade` 中并配 `whoosh` 音效。
- **完成判据**：`npm run typecheck` 零错误。

### 4. 核对、渲染与收尾
- 查章节区间与关键词全局帧：`npm run frames -- <id> [lineId:word ...]`。
- 输出半分辨率核对图到 `out/_check`：`npm run stills -- <id> out/_check <帧1,帧2,...>`，逐张查看生成图片，确认对位准确、文字清晰、元素无遮挡。
- 渲染成品：
  - 正片：`npm run render -- <id> [备注]` → `out/<标题>_<时间>[_<备注>]_原画.mp4` 与 `_预览.mp4`。
  - 封面：按下方「封面产出要求」对应视频类型输出到 `out/covers/`（普通视频运行 `npm run cover -- <id>`）。
- 交付前删除临时核对目录 `out/_check`。
- **完成判据**：核对图已逐张目视确认、成品文件已生成在 `out/`、临时核对目录已清理。

## 封面产出要求

先明确视频属于「普通视频」还是「课程」，按对应规格输出到 `out/covers/`；排版保持右下角留空给平台时长或状态角标，导出后逐张目视核对。

| 类型 | 封面版本 | 尺寸与比例 | 格式与大小 | 渲染方式 |
|---|---|---|---|---|
| 普通视频 | 16:9（1 张） | `1920×1080`（16:9） | PNG / JPEG | `npm run cover -- <id>` → `out/covers/<id>_cover_16x9.png` |
| 普通视频 | 4:3（1 张） | `1440×1080`（4:3） | PNG / JPEG | `npm run cover -- <id>` → `out/covers/<id>_cover_4x3.png` |
| 课程 | 横版封面（1 张） | 建议 ≥ `1146×717`，最低 ≥ `960×600`（16:10） | PNG / JPEG，≤ 5 MB | 在 `src/Root.tsx` 注册 `<Still>` 后用 `npx remotion still` 渲染 |
| 课程 | 竖版封面（1 张） | 建议 `412×550`（约 3:4） | PNG / JPEG，≤ 5 MB | 在 `src/Root.tsx` 注册 `<Still>` 后用 `npx remotion still` 渲染 |

- 课程竖版封面不可直接横图裁切，需按竖构图单独排版。
- 课程封面导出后检查单张体积 ≤ 5 MB；PNG 超限时改用 `--image-format=jpeg` 导出。

## 可选素材约定（按需放入，缺省自动降级）

- **配音（`public/videos/<id>/vo/<lineId>.(wav|mp3|m4a|ogg|flac|aac)`）**：不限录音或 TTS；如需 Fairy 音色可直接按下方「Fairy 配音合成」生成。增改音频后必须运行 `npm run vo:sync -- <id>`。需要精确字级对位时，可将 `{ [lineId]: number[] }` 写入 `voCharTimes.json` 并传入 `makeSayAt`；使用 AI 配音时通过 `voBadge` 标注，真人配音传 `""` 隐藏。
- **底乐（`public/bgm/*`）**：默认 `bgm: "auto"` 播放 `public/bgm/` 下首个音频并自动压低与淡入淡出，目录为空时回退内置 `public/sfx/bed.wav`。渲染时可用 `--props='{"bgm":"synth"}'` 或 `'{"bgm":"none"}'` 覆盖。
- **实机与截图（`public/videos/<id>/clips/*.mp4`、`shots/*.png`）**：缺文件时 `ClipWindow` / `ShotWindow` 自动渲染同风格暗色占位框并提示路径。自录片段建议静音、1280×720、模糊隐私信息。
- **头像（`public/avatars/<login>.png`）**：缺文件时 `OpenScene` 自动渲染同尺寸暗色首字母徽章。

## Fairy 配音合成（参考流程）

仓库内置精选 Fairy 参考干声与声纹均值基准（`voice/fairy/`，目录清单见 `voice/fairy/refs.json`）以及参考合成脚本 `scripts/tts_qwen3.py`。本机存在 `voice/fairy-local/refs.json`（不入库，格式相同）时，脚本优先使用该目录，运行日志的「参考音频」一行会显示所用目录。

- **推荐模型**：
  - 首选：`Qwen/Qwen3-TTS-12Hz-1.7B-Base`（零样本中文克隆效果最佳，推荐 NVIDIA GPU）。
  - 轻量备选：`Qwen/Qwen3-TTS-12Hz-0.6B-Base`（显存受限时使用，传 `--model Qwen/Qwen3-TTS-12Hz-0.6B-Base`）。
- **准备环境与下载模型**（建议独立 Python >= 3.9 虚拟环境）：
  ```bash
  pip install -U qwen-tts
  # 国内推荐先用 ModelScope 下载到本地 models/（已被 .gitignore 忽略）；也可跳过此步，首次运行自动从 Hugging Face 拉取
  pip install -U modelscope
  modelscope download --model Qwen/Qwen3-TTS-12Hz-1.7B-Base --local_dir models/Qwen3-TTS-12Hz-1.7B-Base
  ```
- **合成配音并自动同步**：
  ```bash
  python scripts/tts_qwen3.py <id>                 # 合成全部缺失台词，输出到 public/videos/<id>/vo/ 并刷新 voManifest.json
  python scripts/tts_qwen3.py <id> d01 d02         # 仅重录指定台词（自动覆盖旧文件）
  python scripts/tts_qwen3.py <id> --ref r2 --n 5  # 切换参考风格（键名见所用目录的 refs.json），每句抽 5 版按声纹相似度挑最佳
  ```
  - 模型查找顺序：`--model` 参数 > 环境变量 `QWEN_TTS_MODEL` > 本地 `models/Qwen3-TTS-12Hz-1.7B-Base` > 自动拉取 `Qwen/Qwen3-TTS-12Hz-1.7B-Base`。
  - 遇到读音不准或停顿生硬时，在 `lines.json` 对应句加 `tts` 字段改写读法（字幕和 `sayAt` 仍按 `text`），再按台词 id 单句重录。

## 硬性约定

- 临时截图与候选素材一律放在 `out/` 下，保持 `public/` 仅含视频实际引用的文件（Remotion 每次渲染会打包整个 `public/`）。
- 每次新增或替换配音文件后立即执行 `npm run vo:sync -- <id>`，避免旧 `voManifest.json` 导致口型错位或音频截断。

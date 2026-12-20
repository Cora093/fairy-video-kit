# Fairy Video Kit

基于 Remotion 的视频制作框架。**双轨画幅**：横屏 `1920×1080`、竖屏 `1080×1920`，均为 60fps。常用命令见 `package.json`，目录说明与外置素材表见 `README.md`。

制作或修改视频（台本、场景、配音、核对帧、成片、封面）时，使用 `promo-video` skill。

## 架构与双仓约定

- **公开框架仓与私有业务仓解耦**：
  - 根仓（`fairy-video-kit`，公开）只跟踪框架代码（`src/kit/`、`src/templates/{demo,release}/`、`src/Root.tsx`、`scripts/`、`public/sfx/`、`voice/fairy/` 与 Agent/Skill 文档）。
  - 业务视频期次源码、台本、`publish.md` 与业务脚本放在独立的私有 Git 仓 `workspace/`（默认内嵌在根仓目录下并被根仓 `.gitignore` 忽略；也可通过 `--content-dir` / `FAIRY_CONTENT_DIR` / `config.local.json` 指向任意平级目录或 worktree）。
  - **提交红线**：框架改动提交在根仓，业务期次提交在 `workspace/`，严禁把业务期次注册进根仓 `src/Root.tsx` 或提交进公开仓。
- **单期隔离渲染**：`scripts/lib/resolve-video.mjs` 在每次渲染/核对帧/封面/Studio 时自动生成单期动态入口与按片子挂载的临时 `scratch/_staging/` `publicDir`（Windows 目录联接，退出时只解除联接绝不删源目录）。新增业务片无需改动 `src/Root.tsx`；跨期复用素材统一放 `media/shared/` 并在该片 `meta.json` 声明 `mediaDeps`。
- **目录分工**：
  - `public/`：仅放全局轻量公共底包（`sfx/`、`bgm/`、`avatars/`），不放各期大体积视频。
  - `media/<id>/`（含 `media/shared/` 与 `media/references/`）：各期次素材、跨期复用素材与公共参考库（双仓均忽略）。
  - `out/<id>/`：最终可发布定稿成片、封面与 `publish.md` 平铺输出区。
  - `scratch/`：临时核对帧（`scratch/check/<id>/`）、录制安全区指引（`scratch/guide/safe-area.png`）、审片过程与缓存，可随时清理。
- **公共组件导入**：业务片统一通过 `@kit/*`（如 `@kit/theme`、`@kit/cover`、`@kit/scene`）导入框架组件，禁止相对路径跨目录导入或反向依赖 `demo` 示例。

## 制作约定

- **双轨同源**：每部片子按 `meta.json` 的 `tracks` 注册 `<id>`（横屏）与 `<id>-vert`（竖屏），共用 `Video.tsx` 与台本；组件用 `useLayout()`（`src/kit/layout.ts`）自动取当前画幅令牌，镜头坐标在 `data.ts` 的 `STAGE` / `EYE_POS` 里按 `orient` 各给一套。渲染时必须先问用户方向（`--dir=h|v|both`），不要默认出横屏。
- **横屏 5 秒互动组件安全区（按需留出）**：平台互动组件（例如 B 站三连/关注卡片、关联视频、投票组件）均在**平台后台外置添加**，不画进视频画面。横屏 `1920×1080` 视每期内容与投放情况决定是否预留约 **5 秒**（300 帧 @ 60fps），以及放片尾（`withInteractiveTail(GAPS)`）或放中段（`pause: 5`）；留出时将此 5 秒计入总时长预算（竖屏不额外加）。需避让时，核心画面/字幕/Logo 避开右侧（`x: 1320–1800, y: 160–780`）或底部无字幕区（`x: 360–1560, y: 800–944`）与底边 120px 播放器控制条，可按需配合 `OutroScene` `interactiveLayout` 与 `InteractiveSafeOverlay`（仅核对帧 `--safe-area` 预览，正式成片默认关闭）。静态参考见 `npm run guide` → `scratch/guide/interactive-safe-area.png`。
- **引导性问答投票（可选 · 平台外置）**：每期视频可设计 **1 个引导性问答投票（一般 2 个选项）**，将问题、选项 A、选项 B 与投放位置/时间点记入 `publish.md`，发布时在平台后台外置添加（不画进画面）；无需求时标「无 / 暂不启用」。
- **竖屏内容侧**：16:9 实机素材在竖屏只占 1080×607（约 1/3 屏），上方标题带、下方字幕带。录制规范见「裁切安全区指引」（`npm run guide` → `scratch/guide/safe-area.png`）。
- **全新克隆可渲染**：外置素材全部可选且不入库。新增素材类型时，同时实现缺失降级，并更新 `README.md` 的外置素材表。
- **生成文件**：`voManifest.json` 只由 `npm run vo:sync -- <id>` 生成。
- **验证**：改动框架代码后运行 `npm run typecheck`；改动业务期次后运行 `npx tsc -p workspace/tsconfig.json --noEmit`。改动画面时再输出核对帧到 `scratch/check/<id>/` 并目视检查；改过双轨布局要横竖各看一遍。
- **Commit message**：`<type>(<scope>):<中文描述>`（不附加任何 AI/工具署名行）。

## 维护 Agent 文件

以下两组文件各自内容完全相同，修改或新增时两份一起写：

- `AGENTS.md`（Codex）与 `CLAUDE.md`（Claude Code）。
- `.agents/skills/<name>/`（Codex）与 `.claude/skills/<name>/`（Claude Code）下的 `SKILL.md` 及 `references/`。

`agents/openai.yaml` 只放在 `.agents/` 一侧。

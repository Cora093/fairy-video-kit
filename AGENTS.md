# Fairy Video Kit

基于 Remotion 的视频制作框架。**双轨画幅**：横屏 `1920×1080`、竖屏 `1080×1920`，均为 60fps。常用命令见 `package.json`，目录说明与外置素材表见 `README.md`。

制作或修改视频（台本、场景、配音、核对帧、成片、封面）时，使用 `promo-video` skill。

## 约定

- **双轨同源**：每部片子注册 `<id>`（横屏）与 `<id>-vert`（竖屏）两条合成，共用 `Video.tsx` 与台本；组件用 `useLayout()`（`src/kit/layout.ts`）自动取当前画幅令牌，镜头坐标在 `data.ts` 的 `STAGE` / `EYE_POS` 里按 `orient` 各给一套。渲染时必须先问用户方向（`--dir=h|v|both`），不要默认出横屏。
- **竖屏内容侧**：16:9 实机素材在竖屏只占 1080×607（约 1/3 屏），上方标题带、下方字幕带。录制规范见「裁切安全区指引」（`npm run guide` → `out/guide/safe-area.png`）。
- **公共与单片分层**：`src/kit/` 被所有片子共用；只影响一部片子的改动放在 `src/videos/<id>/`。
- **全新克隆可渲染**：外置素材全部可选且不入库。新增素材类型时，同时实现缺失降级，并更新 `README.md` 的外置素材表。
- **公开仓库**：提交内容限于代码、程序合成音效与 `voice/fairy/` 内精选参考干声。生成的成片配音、模型权重、底乐、录像、截图、头像留在本地，忽略规则见 `.gitignore`。
- **生成文件**：`voManifest.json` 只由 `npm run vo:sync -- <id>` 生成。
- **验证**：改动代码后运行 `npm run typecheck`（仓库没有测试和 lint；它只检查 `src/`）。改动画面时再输出核对帧并目视检查；改过双轨布局要横竖各看一遍。
- **Commit message**：`<type>(<scope>):<中文描述>`。

## 维护 Agent 文件

以下两组文件各自内容完全相同，修改或新增时两份一起写：

- `AGENTS.md`（Codex）与 `CLAUDE.md`（Claude Code）。
- `.agents/skills/<name>/`（Codex）与 `.claude/skills/<name>/`（Claude Code）下的 `SKILL.md` 及 `references/`。

`agents/openai.yaml` 只放在 `.agents/` 一侧。

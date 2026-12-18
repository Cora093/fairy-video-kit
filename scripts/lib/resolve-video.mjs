// 视频解析、单期动态入口生成与按片子隔离 staging publicDir（Windows Junction 安全清理）。
// 同时支持方案 B（默认 ./workspace）与方案 A（--content-dir / FAIRY_CONTENT_DIR / config.local.json 指向外部仓）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '../..');

function readLocalConfig() {
  const file = path.join(ROOT, 'config.local.json');
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch (err) {
    throw new Error(`无法解析 ${file}：${err.message}`);
  }
}

function resolveMaybeRelative(p, fallback) {
  const raw = p || fallback;
  return path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(ROOT, raw);
}

/** 提取通用路径/渲染参数，返回 { flags, rest } */
export function takeFlags(argv) {
  const flags = {};
  const rest = [];
  const valueFlags = new Set([
    '--dir',
    '--only',
    '--out',
    '--content-dir',
    '--media-dir',
    '--deliverables-dir',
    '--scratch-dir',
  ]);
  const boolFlags = new Set(['--include-archive', '--keep-staging']);

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (boolFlags.has(a)) {
      flags[a.slice(2)] = true;
      continue;
    }
    const eq = a.indexOf('=');
    if (eq > 0 && valueFlags.has(a.slice(0, eq))) {
      flags[a.slice(2, eq)] = a.slice(eq + 1);
      continue;
    }
    if (valueFlags.has(a)) {
      const v = argv[++i];
      if (!v || v.startsWith('--')) {
        console.error(`${a} 缺少参数值`);
        process.exit(1);
      }
      flags[a.slice(2)] = v;
      continue;
    }
    rest.push(a);
  }
  return { flags, rest };
}

/** 统一解析内容仓、媒体区、交付区、临时区路径（CLI > 环境变量 > config.local.json > 默认值） */
export function getPaths(flags = {}) {
  const cfg = readLocalConfig();
  return {
    root: ROOT,
    publicDir: path.join(ROOT, 'public'),
    templatesDir: path.join(ROOT, 'src', 'templates'),
    legacyVideosDir: path.join(ROOT, 'src', 'videos'),
    contentDir: resolveMaybeRelative(flags['content-dir'] || process.env.FAIRY_CONTENT_DIR || cfg.contentDir, 'workspace'),
    mediaDir: resolveMaybeRelative(flags['media-dir'] || process.env.FAIRY_MEDIA_DIR || cfg.mediaDir, 'media'),
    deliverablesDir: resolveMaybeRelative(
      flags['deliverables-dir'] || process.env.FAIRY_DELIVERABLES_DIR || cfg.deliverablesDir,
      'deliverables',
    ),
    scratchDir: resolveMaybeRelative(flags['scratch-dir'] || process.env.FAIRY_SCRATCH_DIR || cfg.scratchDir, 'scratch'),
  };
}

function isVideoDir(dir) {
  return (
    fs.existsSync(path.join(dir, 'meta.json')) ||
    fs.existsSync(path.join(dir, 'Video.tsx')) ||
    fs.existsSync(path.join(dir, 'Cover.tsx')) ||
    fs.existsSync(path.join(dir, 'lines.json'))
  );
}

function readJsonSafe(file) {
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

function scanEpisodeDirs(baseDir, includeArchive = false, maxDepth = 3) {
  if (!fs.existsSync(baseDir)) return [];
  const found = [];
  function walk(dir, relParts, depth) {
    if (depth > maxDepth) return;
    if (relParts.length > 0 && isVideoDir(dir)) {
      found.push({ dir, rel: relParts.join('/') });
      return;
    }
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
      if (!includeArchive && ent.name === '_archive') continue;
      walk(path.join(dir, ent.name), [...relParts, ent.name], depth + 1);
    }
  }
  walk(baseDir, [], 0);
  return found;
}

function buildDescriptor(dir, kind, paths, rel = '') {
  const meta = readJsonSafe(path.join(dir, 'meta.json'));
  const slug = path.basename(dir);
  const id = meta.id || slug;
  const aliases = Array.isArray(meta.aliases) ? meta.aliases : [];
  const mediaKey = meta.mediaId || slug;

  // 解析读取用媒体目录（优先 media/active，其次 media/archive，兼容旧 public/videos）
  const readCandidates = [
    path.join(paths.mediaDir, 'active', mediaKey),
    path.join(paths.mediaDir, 'active', slug),
    path.join(paths.mediaDir, 'active', id),
    path.join(paths.mediaDir, 'archive', mediaKey),
    path.join(paths.mediaDir, 'archive', slug),
    path.join(paths.mediaDir, 'archive', id),
    path.join(paths.publicDir, 'videos', id),
    path.join(paths.publicDir, 'videos', slug),
  ];
  const existingMediaRoot = readCandidates.find((p) => fs.existsSync(p)) || null;

  // 写入 vo 时的目标目录：公开模板在无 media/active 时回落 public/videos/<id>/vo，保持全新克隆体验
  const defaultMediaRoot =
    kind === 'template' && !fs.existsSync(path.join(paths.mediaDir, 'active'))
      ? path.join(paths.publicDir, 'videos', id)
      : path.join(paths.mediaDir, 'active', mediaKey);

  return {
    id,
    slug,
    rel,
    kind,
    title: meta.title || id,
    aliases,
    meta,
    videoDir: dir,
    hasVideo: fs.existsSync(path.join(dir, 'Video.tsx')),
    hasCover: fs.existsSync(path.join(dir, 'Cover.tsx')),
    hasData: fs.existsSync(path.join(dir, 'data.ts')),
    hasLines: fs.existsSync(path.join(dir, 'lines.json')),
    hasRegister: fs.existsSync(path.join(dir, 'register.tsx')),
    mediaKey,
    mediaRoot: existingMediaRoot,
    voWriteDir: path.join(existingMediaRoot || defaultMediaRoot, 'vo'),
    mediaDeps: Array.isArray(meta.mediaDeps) ? meta.mediaDeps : [],
    deliverablesDir: path.join(paths.deliverablesDir, slug),
    scratchCheckDir: path.join(paths.scratchDir, 'check', slug),
  };
}

/** 列出当前所有可见视频（业务期次 + 公开模板） */
export function listVideos(paths, { includeArchive = false } = {}) {
  const list = [];
  const episodesBase = path.join(paths.contentDir, 'episodes');
  for (const item of scanEpisodeDirs(episodesBase, includeArchive)) {
    list.push(buildDescriptor(item.dir, 'episode', paths, item.rel));
  }
  if (fs.existsSync(paths.templatesDir)) {
    for (const ent of fs.readdirSync(paths.templatesDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const d = path.join(paths.templatesDir, ent.name);
      if (isVideoDir(d)) list.push(buildDescriptor(d, 'template', paths, ent.name));
    }
  }
  if (fs.existsSync(paths.legacyVideosDir)) {
    for (const ent of fs.readdirSync(paths.legacyVideosDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const d = path.join(paths.legacyVideosDir, ent.name);
      if (!isVideoDir(d)) continue;
      const desc = buildDescriptor(d, 'legacy', paths, ent.name);
      if (!list.some((x) => x.id === desc.id || x.slug === desc.slug)) {
        list.push(desc);
      }
    }
  }
  return list;
}

/** 按片子 id、目录名、别名或 episodes 相对路径解析目标视频 */
export function resolveVideo(query, flags = {}) {
  const paths = getPaths(flags);
  const normQuery = String(query).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const includeArchive = Boolean(flags['include-archive']) || normQuery.includes('_archive/');
  const all = listVideos(paths, { includeArchive });

  const matched =
    all.find((v) => v.rel === normQuery) ||
    all.find((v) => v.slug === normQuery) ||
    all.find((v) => v.id === normQuery) ||
    all.find((v) => v.aliases.includes(normQuery));

  if (!matched) {
    const names = all.map((v) => (v.slug === v.id ? v.id : `${v.slug}(${v.id})`)).join(', ') || '(无)';
    throw new Error(`找不到片子「${query}」（contentDir=${paths.contentDir}）。当前可用：${names}`);
  }
  return { video: matched, paths };
}

/** 统一 Webpack 配置覆盖：支持 @kit/* 别名与跨目录 worktree 解析根仓 node_modules */
export function kitWebpackOverride(current) {
  return {
    ...current,
    resolve: {
      ...current.resolve,
      alias: {
        ...(current.resolve?.alias ?? {}),
        '@kit': path.resolve(ROOT, 'src/kit'),
      },
      modules: [
        path.resolve(ROOT, 'node_modules'),
        ...(current.resolve?.modules ?? ['node_modules']),
      ],
    },
  };
}

function toImportPath(absPath) {
  return absPath.replace(/\\/g, '/');
}

function resolveMediaDepTarget(depName, paths) {
  const candidates = [
    path.join(paths.mediaDir, 'active', depName),
    path.join(paths.mediaDir, 'archive', depName),
    path.join(paths.publicDir, 'videos', depName),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

/** 防御式清理目录内所有 junction/symlink（绝不跟随删除目标源目录） */
export function safeCleanupStagingDir(stagingRoot, createdJunctions = []) {
  // 1. 先按记录逆序解除所有显式创建的 junction
  for (let i = createdJunctions.length - 1; i >= 0; i--) {
    const j = createdJunctions[i];
    try {
      const st = fs.lstatSync(j);
      if (st.isSymbolicLink()) {
        fs.unlinkSync(j);
      }
    } catch {
      // 已不存在则跳过
    }
  }

  // 2. 防御性遍历整个 stagingRoot：若发现任何残留 symlink/junction 先单独 unlink
  function stripSymlinks(dir) {
    if (!fs.existsSync(dir)) return;
    const st = fs.lstatSync(dir);
    if (st.isSymbolicLink()) {
      fs.unlinkSync(dir);
      return;
    }
    if (!st.isDirectory()) return;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const childSt = fs.lstatSync(full);
      if (childSt.isSymbolicLink()) {
        fs.unlinkSync(full);
      } else if (childSt.isDirectory()) {
        stripSymlinks(full);
      }
    }
  }

  stripSymlinks(stagingRoot);

  // 3. 确认无任何联接后再删除空 staging 目录与生成的临时入口文件
  if (fs.existsSync(stagingRoot)) {
    fs.rmSync(stagingRoot, { recursive: true, force: true });
  }
}

/** 创建单期隔离渲染会话：包含仅挂载本片素材的 staging publicDir 与单期动态 entry.tsx */
export function prepareRenderSession(video, paths, { keepStaging = false } = {}) {
  const tag = `${video.slug}-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const stagingRoot = path.join(paths.scratchDir, '_staging', tag);
  const stagedPublicDir = path.join(stagingRoot, 'public');
  const stagedVideosDir = path.join(stagedPublicDir, 'videos');
  fs.mkdirSync(stagedVideosDir, { recursive: true });

  const createdJunctions = [];
  const mounted = [];

  function mountJunction(targetDir, linkPath, label) {
    if (!targetDir || !fs.existsSync(targetDir)) return;
    if (fs.existsSync(linkPath)) return;
    fs.symlinkSync(targetDir, linkPath, 'junction');
    createdJunctions.push(linkPath);
    mounted.push({ label, target: targetDir });
  }

  // 1. 挂载全局轻量底包（sfx / bgm / avatars）
  mountJunction(path.join(paths.publicDir, 'sfx'), path.join(stagedPublicDir, 'sfx'), 'sfx');
  mountJunction(path.join(paths.publicDir, 'bgm'), path.join(stagedPublicDir, 'bgm'), 'bgm');
  mountJunction(path.join(paths.publicDir, 'avatars'), path.join(stagedPublicDir, 'avatars'), 'avatars');

  // 2. 仅挂载本片素材目录（兼容 id 与 slug 两种静态路径引用）
  if (video.mediaRoot) {
    mountJunction(video.mediaRoot, path.join(stagedVideosDir, video.id), `videos/${video.id}`);
    if (video.slug !== video.id) {
      mountJunction(video.mediaRoot, path.join(stagedVideosDir, video.slug), `videos/${video.slug}`);
    }
  }

  // 3. 按 meta.json 的 mediaDeps 挂载显式声明的共享/跨期素材
  for (const dep of video.mediaDeps) {
    const fromName = typeof dep === 'string' ? dep : dep.from;
    const asName = typeof dep === 'string' ? dep : dep.as || dep.from;
    const target = resolveMediaDepTarget(fromName, paths);
    if (target) {
      mountJunction(target, path.join(stagedVideosDir, asName), `videos/${asName}`);
    }
  }

  // 4. 生成单期动态 Remotion 入口（按 slug 固定路径复用 Webpack 缓存，避免每次随机路径导致缓存膨胀）
  const entriesDir = path.join(paths.scratchDir, '_staging', '_entries');
  fs.mkdirSync(entriesDir, { recursive: true });
  const entryPath = path.join(entriesDir, `${video.slug}.entry.tsx`);
  const stylePath = toImportPath(path.join(ROOT, 'src', 'style.css'));
  const themePath = toImportPath(path.join(ROOT, 'src', 'kit', 'theme.ts'));
  const layoutPath = toImportPath(path.join(ROOT, 'src', 'kit', 'layout.ts'));
  const coverKitPath = toImportPath(path.join(ROOT, 'src', 'kit', 'cover.tsx'));
  const guidePath = toImportPath(path.join(ROOT, 'src', 'kit', 'guide.tsx'));

  let entrySource;
  if (video.hasRegister) {
    const regPath = toImportPath(path.join(video.videoDir, 'register.tsx'));
    entrySource = [
      `import React from 'react';`,
      `import { registerRoot, Still } from 'remotion';`,
      `import '${stylePath}';`,
      `import { SafeAreaGuide } from '${guidePath}';`,
      `import { RegisterCompositions } from '${regPath}';`,
      `const DynamicRoot: React.FC = () => (`,
      `  <>`,
      `    <RegisterCompositions />`,
      `    <Still id="kit-guide" component={SafeAreaGuide} width={1920} height={1080} />`,
      `  </>`,
      `);`,
      `registerRoot(DynamicRoot);`,
      ``,
    ].join('\n');
  } else {
    const videoModPath = video.hasVideo ? toImportPath(path.join(video.videoDir, 'Video.tsx')) : null;
    const dataModPath = video.hasData ? toImportPath(path.join(video.videoDir, 'data.ts')) : null;
    const coverModPath = video.hasCover ? toImportPath(path.join(video.videoDir, 'Cover.tsx')) : null;
    const tracks = Array.isArray(video.meta.tracks) ? video.meta.tracks : video.hasVideo ? ['h', 'v'] : [];
    const covers = Array.isArray(video.meta.covers) ? video.meta.covers : video.hasCover ? ['16:9', '4:3', '9:16'] : [];
    const defaultProps = video.meta.defaultProps ?? { bgm: 'auto' };
    const coverProps = video.meta.coverProps ?? {};

    const lines = [
      `import React from 'react';`,
      `import { Composition, Still, registerRoot } from 'remotion';`,
      `import '${stylePath}';`,
      `import { FPS } from '${themePath}';`,
      `import { LANDSCAPE, PORTRAIT } from '${layoutPath}';`,
      `import { COVER_SIZE as KIT_COVER_SIZE } from '${coverKitPath}';`,
      `import { SafeAreaGuide } from '${guidePath}';`,
    ];
    if (videoModPath) lines.push(`import * as videoMod from '${videoModPath}';`);
    if (dataModPath) lines.push(`import * as dataMod from '${dataModPath}';`);
    if (coverModPath) lines.push(`import * as coverMod from '${coverModPath}';`);

    lines.push(
      `const pickComponent = (mod: Record<string, unknown> | undefined, names: string[]) => {`,
      `  if (!mod) return null;`,
      `  for (const n of names) if (typeof mod[n] === 'function') return mod[n] as React.FC<any>;`,
      `  for (const v of Object.values(mod)) if (typeof v === 'function') return v as React.FC<any>;`,
      `  return null;`,
      `};`,
      `const VideoComp = ${videoModPath ? `pickComponent(videoMod, ['default', 'Video', 'ReleaseVideo', 'DemoVideo'])` : 'null'};`,
      `const CoverComp = ${coverModPath ? `pickComponent(coverMod, ['default', 'Cover'])` : 'null'};`,
      `const coverSizes: Record<string, { width: number; height: number }> = ${coverModPath ? `(coverMod as any).COVER_SIZE || KIT_COVER_SIZE` : 'KIT_COVER_SIZE'};`,
      `const compId = ${JSON.stringify(video.id)};`,
      `const totalFrames = ${dataModPath ? `(dataMod as any).timeline?.total ?? 60` : '60'};`,
      `const tracks: string[] = ${JSON.stringify(tracks)};`,
      `const covers: string[] = ${JSON.stringify(covers)};`,
      `const defaultProps = ${JSON.stringify(defaultProps)};`,
      `const coverExtraProps = ${JSON.stringify(coverProps)};`,
      `const ASPECT_SUFFIX: Record<string, string> = { '16:9': '', '4:3': '-4x3', '9:16': '-9x16' };`,
      `const DynamicRoot: React.FC = () => (`,
      `  <>`,
      `    {VideoComp && tracks.includes('h') && (`,
      `      <Composition id={compId} component={VideoComp} defaultProps={defaultProps} durationInFrames={totalFrames} fps={FPS} width={LANDSCAPE.W} height={LANDSCAPE.H} />`,
      `    )}`,
      `    {VideoComp && tracks.includes('v') && (`,
      `      <Composition id={compId + '-vert'} component={VideoComp} defaultProps={defaultProps} durationInFrames={totalFrames} fps={FPS} width={PORTRAIT.W} height={PORTRAIT.H} />`,
      `    )}`,
      `    {CoverComp && covers.map((aspect) => {`,
      `      const sz = coverSizes[aspect] || KIT_COVER_SIZE[aspect as keyof typeof KIT_COVER_SIZE];`,
      `      return (`,
      `        <Still key={aspect} id={compId + '-cover' + (ASPECT_SUFFIX[aspect] ?? ('-' + aspect.replace(':', 'x')))} component={CoverComp} defaultProps={{ aspect, ...coverExtraProps }} width={sz.width} height={sz.height} />`,
      `      );`,
      `    })}`,
      `    <Still id="kit-guide" component={SafeAreaGuide} width={1920} height={1080} />`,
      `  </>`,
      `);`,
      `registerRoot(DynamicRoot);`,
      ``,
    );
    entrySource = lines.join('\n');
  }

  if (!fs.existsSync(entryPath) || fs.readFileSync(entryPath, 'utf-8') !== entrySource) {
    fs.writeFileSync(entryPath, entrySource, 'utf-8');
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned || keepStaging) return;
    cleaned = true;
    safeCleanupStagingDir(stagingRoot, createdJunctions);
  };

  const onSignal = () => {
    cleanup();
    process.exit(130);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  return {
    stagingRoot,
    stagedPublicDir,
    entryPath,
    mounted,
    createdJunctions,
    cleanup: () => {
      process.removeListener('SIGINT', onSignal);
      process.removeListener('SIGTERM', onSignal);
      cleanup();
    },
  };
}

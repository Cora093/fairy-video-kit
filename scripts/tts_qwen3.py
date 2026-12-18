#!/usr/bin/env python3
"""使用 Qwen3-TTS 与仓库内置 Fairy 参考干声，按台本批量合成配音。

环境准备（独立 Python >= 3.9 虚拟环境，无需改动 Node 依赖）：
  pip install -U qwen-tts

模型下载（二选一）：
  1. 首次运行自动从 Hugging Face 下载 Qwen/Qwen3-TTS-12Hz-1.7B-Base；
  2. 国内推荐先用 ModelScope 下载到本地 models/ 目录，再离线运行：
       pip install -U modelscope
       modelscope download --model Qwen/Qwen3-TTS-12Hz-1.7B-Base --local_dir models/Qwen3-TTS-12Hz-1.7B-Base

用法示例：
  python scripts/tts_qwen3.py demo                    # 为 demo 合成全部缺失台词并刷新 voManifest.json
  python scripts/tts_qwen3.py demo d01 d02            # 重录指定台词（显式指定 id 时自动覆盖）
  python scripts/tts_qwen3.py demo --ref r2 --n 5     # 换参考风格，每句抽 5 版按声纹择优
  python scripts/tts_qwen3.py demo --content-dir ../my-studio
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import statistics
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# 本机放了 voice/fairy-local/refs.json（不入库，格式同 voice/fairy/）时优先使用，否则用仓库内置参考干声
LOCAL_VOICE_DIR = ROOT / "voice" / "fairy-local"
VOICE_DIR = LOCAL_VOICE_DIR if (LOCAL_VOICE_DIR / "refs.json").exists() else ROOT / "voice" / "fairy"
DEFAULT_MODEL_ID = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
LOCAL_MODEL_DIR = ROOT / "models" / "Qwen3-TTS-12Hz-1.7B-Base"


def load_local_config() -> dict:
    cfg_file = ROOT / "config.local.json"
    if not cfg_file.exists():
        return {}
    return json.loads(cfg_file.read_text(encoding="utf-8"))


def resolve_path(raw: str | None, default_rel: str) -> Path:
    val = raw or default_rel
    p = Path(val)
    return p.resolve() if p.is_absolute() else (ROOT / p).resolve()


def resolve_video_paths(video_query: str, content_dir: Path, media_dir: Path) -> tuple[Path, Path, str]:
    """解析片子源码目录与默认配音输出目录，兼容 workspace/episodes/**、src/templates/* 与旧 src/videos/*。"""
    norm = video_query.replace("\\", "/").strip("/")
    candidates: list[tuple[Path, str, str]] = []

    episodes_base = content_dir / "episodes"
    if episodes_base.exists():
        for meta_or_lines in list(episodes_base.rglob("lines.json")):
            d = meta_or_lines.parent
            rel = d.relative_to(episodes_base).as_posix()
            if "_archive/" in f"{rel}/" and "_archive/" not in norm:
                continue
            candidates.append((d, "episode", rel))

    templates_base = ROOT / "src" / "templates"
    if templates_base.exists():
        for d in templates_base.iterdir():
            if d.is_dir() and (d / "lines.json").exists():
                candidates.append((d, "template", d.name))

    legacy_base = ROOT / "src" / "videos"
    if legacy_base.exists():
        for d in legacy_base.iterdir():
            if d.is_dir() and (d / "lines.json").exists():
                candidates.append((d, "legacy", d.name))

    matched: tuple[Path, str, dict] | None = None
    for d, kind, rel in candidates:
        meta_file = d / "meta.json"
        meta = json.loads(meta_file.read_text(encoding="utf-8")) if meta_file.exists() else {}
        vid_id = meta.get("id") or d.name
        aliases = meta.get("aliases") or []
        if norm in (rel, d.name, vid_id, *aliases):
            matched = (d, kind, meta)
            break

    if not matched:
        sys.exit(f"找不到台本：{video_query}（已搜索 {episodes_base} 与 {templates_base}）")

    vdir, kind, meta = matched
    slug = vdir.name
    vid_id = meta.get("id") or slug
    media_key = meta.get("mediaId") or slug

    # 优先沿用已有 vo 目录，否则写到 media/active/<slug>/vo（公开模板无 media/active 时回落 public/videos/<id>/vo）
    existing = [
        media_dir / "active" / media_key / "vo",
        media_dir / "active" / slug / "vo",
        media_dir / "active" / vid_id / "vo",
        ROOT / "public" / "videos" / vid_id / "vo",
        ROOT / "public" / "videos" / slug / "vo",
    ]
    out_dir = next((p for p in existing if p.exists()), None)
    if out_dir is None:
        if kind == "template" and not (media_dir / "active").exists():
            out_dir = ROOT / "public" / "videos" / vid_id / "vo"
        else:
            out_dir = media_dir / "active" / media_key / "vo"

    return vdir, out_dir, slug


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="按片子 lines.json 用 Qwen3-TTS 批量合成 Fairy 配音。"
    )
    p.add_argument("video", help="片子 id 或目录名（支持 workspace/episodes/** 与 src/templates/*）")
    p.add_argument("line_ids", nargs="*", help="仅合成指定台词 id（省略则合成全部；指定时自动覆盖旧文件）")
    p.add_argument("--content-dir", default=None, help="覆盖业务内容仓目录（默认读 FAIRY_CONTENT_DIR / config.local.json / ./workspace）")
    p.add_argument("--media-dir", default=None, help="覆盖媒体根目录（默认读 FAIRY_MEDIA_DIR / config.local.json / ./media）")
    p.add_argument(
        "--model",
        default=None,
        help=(
            "模型本地目录或 Hugging Face ID。"
            "默认依次尝试：$QWEN_TTS_MODEL -> ./models/Qwen3-TTS-12Hz-1.7B-Base -> Qwen/Qwen3-TTS-12Hz-1.7B-Base"
        ),
    )
    p.add_argument("--ref", default=None, help="参考干声键名（见 voice/fairy-local/ 或 voice/fairy/ 的 refs.json，默认 r0）")
    p.add_argument("--ref-audio", default=None, help="自定义参考音频路径（覆盖 --ref，需配合 --ref-text）")
    p.add_argument("--ref-text", default=None, help="自定义参考音频对应的文本")
    p.add_argument("--n", type=int, default=3, help="每句生成候选版数，取声纹相似度最佳的一版（默认 3）")
    p.add_argument("--temperature", type=float, default=0.7, help="采样温度（默认 0.7）")
    p.add_argument("--top-p", type=float, default=0.9, help="top_p（默认 0.9）")
    p.add_argument("--language", default="Chinese", help="目标语言（默认 Chinese）")
    p.add_argument("--device", default=None, help="推理设备，如 cuda:0 / cpu（默认有 CUDA 用 cuda:0）")
    p.add_argument("--dtype", choices=["bfloat16", "float16", "float32"], default=None, help="模型精度（默认 CUDA 用 bfloat16，CPU 用 float32）")
    p.add_argument("--overwrite", action="store_true", help="覆盖已存在的 wav 文件")
    p.add_argument("--out-dir", default=None, help="自定义输出目录（默认自动定位到 media/active/<slug>/vo 或 public/videos/<id>/vo）")
    p.add_argument("--no-sync", action="store_true", help="合成完成后不自动运行 scripts/sync_vo.mjs")
    return p.parse_args()


def resolve_model(arg_model: str | None) -> str:
    if arg_model:
        return arg_model
    env_model = os.environ.get("QWEN_TTS_MODEL")
    if env_model:
        return env_model
    if LOCAL_MODEL_DIR.exists():
        return str(LOCAL_MODEL_DIR)
    return DEFAULT_MODEL_ID


def load_reference(args: argparse.Namespace) -> tuple[Path, str, Path | None]:
    """返回 (参考音频路径, 参考文本, 声纹均值文件路径或 None)。"""
    if args.ref_audio:
        if not args.ref_text:
            sys.exit("使用 --ref-audio 时必须同时提供 --ref-text。")
        ref_path = Path(args.ref_audio)
        if not ref_path.exists():
            sys.exit(f"找不到自定义参考音频：{ref_path}")
        return ref_path, args.ref_text, None

    refs_file = VOICE_DIR / "refs.json"
    if not refs_file.exists():
        sys.exit(f"找不到内置参考清单：{refs_file}")
    cfg = json.loads(refs_file.read_text(encoding="utf-8"))
    key = args.ref or cfg["default"]
    if key not in cfg["refs"]:
        sys.exit(f"未知参考键名 {key!r}，可选：{', '.join(cfg['refs'])}")
    item = cfg["refs"][key]
    ref_path = VOICE_DIR / item["file"]
    if not ref_path.exists():
        sys.exit(f"找不到参考音频：{ref_path}")
    centroid_name = cfg.get("centroid")
    centroid_path = (VOICE_DIR / centroid_name) if centroid_name else None
    if centroid_path and not centroid_path.exists():
        centroid_path = None
    return ref_path, item["text"], centroid_path


def main() -> None:
    args = parse_args()
    if args.n < 1:
        sys.exit("--n 必须 >= 1")

    cfg = load_local_config()
    content_dir = resolve_path(args.content_dir or os.environ.get("FAIRY_CONTENT_DIR") or cfg.get("contentDir"), "workspace")
    media_dir = resolve_path(args.media_dir or os.environ.get("FAIRY_MEDIA_DIR") or cfg.get("mediaDir"), "media")
    video_dir, default_out, slug = resolve_video_paths(args.video, content_dir, media_dir)

    lines_file = video_dir / "lines.json"
    if not lines_file.exists():
        sys.exit(f"找不到台本：{lines_file}")
    lines = json.loads(lines_file.read_text(encoding="utf-8"))

    if args.line_ids:
        by_id = {ln["id"]: ln for ln in lines}
        missing = [i for i in args.line_ids if i not in by_id]
        if missing:
            sys.exit(f"{slug} 台本中不存在台词 id：{', '.join(missing)}")
        targets = [by_id[i] for i in args.line_ids]
        overwrite = True
    else:
        targets = lines
        overwrite = args.overwrite

    out_dir = Path(args.out_dir) if args.out_dir else default_out
    out_dir.mkdir(parents=True, exist_ok=True)

    pending = [ln for ln in targets if overwrite or not (out_dir / f"{ln['id']}.wav").exists()]
    if not pending:
        print(f"{slug}: 目标台词音频已全部存在（加 --overwrite 或指定台词 id 可重新合成）。")
        return

    ref_audio, ref_text, centroid_path = load_reference(args)
    model_source = resolve_model(args.model)

    try:
        import librosa
        import numpy as np
        import soundfile as sf
        import torch
        from qwen_tts import Qwen3TTSModel
    except ImportError as exc:
        sys.exit(
            f"缺少 Python 依赖（{exc.name}）。请在独立虚拟环境中执行：\n"
            "  pip install -U qwen-tts"
        )

    device = args.device or ("cuda:0" if torch.cuda.is_available() else "cpu")
    dtype_name = args.dtype or ("bfloat16" if device.startswith("cuda") else "float32")
    dtype = getattr(torch, dtype_name)

    print(f"加载模型：{model_source}（device={device}, dtype={dtype_name}）", flush=True)
    model = Qwen3TTSModel.from_pretrained(model_source, device_map=device, dtype=dtype)
    prompt = model.create_voice_clone_prompt(
        ref_audio=str(ref_audio),
        ref_text=ref_text,
        x_vector_only_mode=False,
    )

    enc_sr = getattr(model.model, "speaker_encoder_sample_rate", None)

    def embed(audio: np.ndarray, sr: int) -> np.ndarray:
        if sr != enc_sr:
            audio = librosa.resample(y=audio.astype(np.float32), orig_sr=sr, target_sr=enc_sr)
        with torch.inference_mode():
            vec = model.model.extract_speaker_embedding(audio=audio.astype(np.float32), sr=enc_sr)
        vec = vec.float().cpu().numpy().ravel()
        return vec / (float(np.linalg.norm(vec)) or 1.0)

    target_emb = None
    if args.n > 1 and enc_sr:
        ref_wav, ref_sr = sf.read(str(ref_audio), dtype="float32", always_2d=True)
        ref_emb = embed(ref_wav.mean(axis=1), ref_sr)
        if centroid_path:
            cached = np.load(centroid_path)["centroid"].astype(np.float32).ravel()
            if cached.shape == ref_emb.shape:
                target_emb = cached / (float(np.linalg.norm(cached)) or 1.0)
        if target_emb is None:
            target_emb = ref_emb

    gen_kw = {
        "temperature": args.temperature,
        "top_p": args.top_p,
        "subtalker_temperature": args.temperature,
        "subtalker_top_p": args.top_p,
    }

    print(f"参考音频：{ref_audio.parent.name}/{ref_audio.name}，待合成 {len(pending)}/{len(targets)} 句，每句抽 {args.n} 版", flush=True)
    for ln in pending:
        text = ln.get("tts") or ln["text"]
        max_tokens = int((len(text) * 0.45 + 3.0) * 12)
        cands: list[tuple[np.ndarray, int, float, float]] = []

        for _ in range(args.n):
            wavs, sr = model.generate_voice_clone(
                text=text,
                language=args.language,
                voice_clone_prompt=prompt,
                max_new_tokens=max_tokens,
                **gen_kw,
            )
            audio = np.asarray(wavs[0], dtype=np.float32)
            peak = float(np.abs(audio).max()) or 1.0
            audio = audio / peak * 0.89
            sec = len(audio) / sr
            sim = float(embed(audio, sr) @ target_emb) if target_emb is not None else 0.0
            cands.append((audio, sr, sec, sim))

        if len(cands) > 1:
            med_sec = statistics.median(c[2] for c in cands)
            normal = [c for c in cands if c[2] <= med_sec * 1.4] or cands
            best = max(normal, key=lambda c: c[3])
        else:
            best = cands[0]

        best_audio, best_sr, best_sec, best_sim = best
        dst = out_dir / f"{ln['id']}.wav"
        sf.write(str(dst), best_audio, best_sr, subtype="PCM_16")
        sim_note = f" sim={best_sim:.4f}" if target_emb is not None else ""
        print(f"  {ln['id']} -> {dst.name} ({best_sec:.2f}s{sim_note})  {text}", flush=True)

    if not args.no_sync and out_dir.resolve() == default_out.resolve():
        node = shutil.which("node")
        if node:
            sync_cmd = [node, str(ROOT / "scripts" / "sync_vo.mjs"), args.video]
            if args.content_dir:
                sync_cmd.extend(["--content-dir", args.content_dir])
            if args.media_dir:
                sync_cmd.extend(["--media-dir", args.media_dir])
            subprocess.run(sync_cmd, cwd=str(ROOT), check=True)
        else:
            print(f"提示：未检测到 node，请手动执行 npm run vo:sync -- {args.video}")


if __name__ == "__main__":
    main()

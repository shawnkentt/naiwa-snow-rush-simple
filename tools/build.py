#!/usr/bin/env python3
"""构建抖音小游戏包。

用法：
    python3 tools/build.py            # 拼接 game.js + 准备 assets/
    python3 tools/build.py --no-assets  # 只拼接 game.js

素材不在本仓库里（二进制文件），构建时从原 2D 仓库下载：
    https://github.com/shawnkentt/naiwa-snow-rush
如果同级目录有 ../naiwa-snow-rush 检出，优先用本地文件。
webp 会转成 jpg（抖音小游戏不收 .webp），需要 Pillow：pip install Pillow
"""
import argparse
import io
import shutil
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
ASSETS = ROOT / "assets"
RAW_BASE = "https://raw.githubusercontent.com/shawnkentt/naiwa-snow-rush/main"
LOCAL_ORIGINAL = ROOT.parent / "naiwa-snow-rush"

# 拼接顺序与原网页版 index.html 的 <script> 顺序一致，adapter 最前、ui 最后
BUNDLE_ORDER = [
    "adapter.js", "language.js", "scene.js", "expedition.js",
    "summit.js", "main.js", "club.js", "festival.js", "ui.js",
]

# (原文件名, 包内文件名, jpeg 质量或 None=原样复制, 最大宽度或 None)
ASSET_PLAN = [
    ("home.webp", "home.jpg", 82, 1400),
    ("alps.webp", "alps.jpg", 82, 1600),
    ("laugh.webp", "laugh.jpg", 88, 1100),
    ("officer.webp", "officer.jpg", 88, None),
    ("strong.webp", "strong.jpg", 88, None),
    ("mini.webp", "mini.jpg", 88, None),
    ("IMG_0670.webp", "IMG_0670.jpg", 90, None),
    ("IMG_0671.webp", "IMG_0671.jpg", 90, None),
    ("IMG_0672.png", "IMG_0672.jpg", 90, None),  # 尺寸不能改：scene.js 按原图坐标裁剪
    ("IMG_0673.png", "IMG_0673.jpg", 90, None),
    ("IMG_0674.webp", "IMG_0674.jpg", 90, None),
    ("IMG_0675.webp", "IMG_0675.jpg", 90, None),
    ("family.png", "family.png", None, None),     # 带透明通道，原样保留
    ("dudu.jpeg", "dudu.jpeg", None, None),
    ("niulai.jpeg", "niulai.jpeg", None, None),
    ("bgm.mp3", "bgm.mp3", None, None),
    ("strong.mp3", "strong.mp3", None, None),
    ("jump.wav", "jump.wav", None, None),
    ("duck.wav", "duck.wav", None, None),
    ("air.wav", "air.wav", None, None),
    ("gaga.wav", "gaga.wav", None, None),
    ("gajiao.wav", "gajiao.wav", None, None),
    ("dudu.wav", "dudu.wav", None, None),
    ("niulai.wav", "niulai.wav", None, None),
]


def fetch_original(name: str) -> bytes:
    local = LOCAL_ORIGINAL / name
    if local.exists():
        return local.read_bytes()
    url = f"{RAW_BASE}/{name}"
    print(f"  下载 {url}")
    with urllib.request.urlopen(url, timeout=60) as resp:
        return resp.read()


def build_assets() -> None:
    try:
        from PIL import Image
    except ImportError:
        sys.exit("需要 Pillow 转换 webp 素材：pip install Pillow")
    ASSETS.mkdir(exist_ok=True)
    total = 0
    for src_name, dst_name, quality, max_width in ASSET_PLAN:
        data = fetch_original(src_name)
        dst = ASSETS / dst_name
        if quality is None:
            dst.write_bytes(data)
        else:
            img = Image.open(io.BytesIO(data)).convert("RGB")
            if max_width and img.width > max_width:
                img = img.resize((max_width, round(img.height * max_width / img.width)),
                                   Image.LANCZOS)
            img.save(dst, "JPEG", quality=quality, optimize=True)
        total += dst.stat().st_size
        print(f"  {dst_name:16s} {dst.stat().st_size // 1024:5d} KB")
    print(f"assets 合计 {total / 1024 / 1024:.2f} MB")


def build_bundle() -> None:
    parts = ["/* 奶蛙酷跑 · 抖音小游戏版（由 tools/build.py 从 src/ 拼接生成，勿直接改本文件） */\n"]
    for name in BUNDLE_ORDER:
        parts.append(f"\n/* ===== src/{name} ===== */\n")
        parts.append((SRC / name).read_text(encoding="utf-8"))
    out = ROOT / "game.js"
    out.write_text("".join(parts), encoding="utf-8")
    print(f"game.js {out.stat().st_size // 1024} KB")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-assets", action="store_true", help="只拼接 game.js，不准备素材")
    args = ap.parse_args()
    build_bundle()
    if not args.no_assets:
        build_assets()
    size = sum(p.stat().st_size for p in ROOT.rglob("*")
               if p.is_file() and ".git" not in p.parts)
    print(f"工程目录合计 {size / 1024 / 1024:.2f} MB（抖音普通包上限 20 MB，src/tools/README 不打包）")


if __name__ == "__main__":
    main()

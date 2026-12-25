#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 圖片/角色/ 裡的原圖縮小成網頁顯示用的版本，放進各角色的 縮圖/ 資料夾。

為什麼要這樣：
  原圖一張好幾 MB，全部塞進線上版會超過上限，網頁載入也慢。
  但原圖要留著（將來印出來、給畫師看都用得到），所以縮圖另外放。
  網頁只讀縮圖。

用法：
    python3 產生縮圖.py
需要 Pillow：
    pip install Pillow
"""
import io, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "圖片", "角色")
MAX_SIDE = 900          # 長邊上限（像素）
QUALITY = 82

try:
    from PIL import Image
except ImportError:
    print("找不到 Pillow，請先執行：pip install Pillow")
    sys.exit(1)

EXT = (".png", ".jpg", ".jpeg", ".webp")
made = skipped = 0

for who in sorted(os.listdir(ROOT)):
    folder = os.path.join(ROOT, who)
    if not os.path.isdir(folder):
        continue
    out_dir = os.path.join(folder, "縮圖")
    os.makedirs(out_dir, exist_ok=True)

    for f in sorted(os.listdir(folder)):
        if not f.lower().endswith(EXT):
            continue
        src = os.path.join(folder, f)
        dest = os.path.join(out_dir, os.path.splitext(f)[0] + ".webp")
        # 原圖沒變就不用重做
        if os.path.exists(dest) and os.path.getmtime(dest) >= os.path.getmtime(src):
            skipped += 1
            continue
        im = Image.open(src)
        if im.mode in ("P", "LA"):
            im = im.convert("RGBA")
        elif im.mode == "CMYK":
            im = im.convert("RGB")
        scale = min(1.0, MAX_SIDE / max(im.width, im.height))
        if scale < 1.0:
            im = im.resize((round(im.width * scale), round(im.height * scale)),
                           Image.LANCZOS)
        im.save(dest, "WEBP", quality=QUALITY, method=5)
        made += 1
        print("  %s / %s  →  %d KB" % (who, f, os.path.getsize(dest) // 1024))

print("縮圖完成：新做 %d 張，沿用 %d 張" % (made, skipped))

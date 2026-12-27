#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把拆開的多檔專案合併成一個單檔，給 Claude Artifact 線上版用。

為什麼需要這支：
  Artifact 只吃單一檔案，而且它會自己補上 <!doctype>、<html>、<head>、<body>，
  所以我們要把這些外殼拿掉，只留裡面的內容。
用法：
  python3 產生線上版.py
  產出 線上版.html，再交給 Claude 發布。
"""
import io, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
# 樣式與程式的清單直接從 index.html 讀，才不會和它對不起來。
# （以前是手寫兩份，結果漏掉 視窗.js，線上版整個打不開。）

EXT = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg")

def read(p):
    return io.open(os.path.join(HERE, p), encoding="utf-8").read()

def _rows(sub):
    folder = os.path.join(HERE, "圖片", sub)
    if not os.path.isdir(folder):
        os.makedirs(folder)
    names = sorted(f for f in os.listdir(folder) if f.lower().endswith(EXT))
    rows = ",\n".join(
        '  {name:"%s", src:"圖片/%s/%s"}' % (os.path.splitext(f)[0], sub, f) for f in names)
    return names, rows

def scan_chars():
    """掃描 圖片/角色/<角色>/縮圖/，列成 CHAR_FILES。"""
    root = os.path.join(HERE, "圖片", "角色")
    groups = []
    if os.path.isdir(root):
        for who in sorted(os.listdir(root)):
            thumbs = os.path.join(root, who, "縮圖")
            if not os.path.isdir(thumbs):
                continue
            files = sorted(f for f in os.listdir(thumbs) if f.lower().endswith(EXT))
            if not files:
                continue
            rows = ",\n".join(
                '    {name:"%s", src:"圖片/角色/%s/縮圖/%s"}'
                % (os.path.splitext(f)[0], who, f) for f in files)
            groups.append('  "%s": [\n%s\n  ]' % (who, rows))
    print("角色圖 %d 組" % len(groups))
    return "const CHAR_FILES = {\n" + ",\n".join(groups) + "\n};\n"


def scan_pics():
    """把 圖片/桌布/ 和 圖片/角色/ 裡的圖片列成 圖片/清單.js。"""
    names, rows = _rows("桌布")
    io.open(os.path.join(HERE, "圖片", "清單.js"), "w", encoding="utf-8").write(
        "/* 這個檔是自動產生的，不要手改。放好圖片後執行 python3 產生線上版.py 就會更新。 */\n"
        "const WALL_FILES = [\n" + rows + "\n];\n" + "const GUIDE_FILES = [\n" + _rows("說明")[1] + "\n];\n" + scan_chars())
    print("桌布 %d 張" % len(names))

def embed_decor(text):
    """線上版沒有資料夾可讀，把圖片直接嵌進 HTML。"""
    import base64, mimetypes
    subs = ["圖片/桌布", "圖片/說明"]
    root = os.path.join(HERE, "圖片", "角色")
    if os.path.isdir(root):
        for who in sorted(os.listdir(root)):
            if os.path.isdir(os.path.join(root, who, "縮圖")):
                subs.append("圖片/角色/%s/縮圖" % who)
    for sub in subs:
        folder = os.path.join(HERE, sub)
        if not os.path.isdir(folder):
            continue
        for f in sorted(os.listdir(folder)):
            if not f.lower().endswith(EXT):
                continue
            path = "%s/%s" % (sub, f)
            mime = mimetypes.guess_type(f)[0] or "image/png"
            b64 = base64.b64encode(io.open(os.path.join(folder, f), "rb").read()).decode()
            text = text.replace('"%s"' % path, '"data:%s;base64,%s"' % (mime, b64))
    return text

scan_pics()

src = re.sub(r'\?v=\w+"', '"', read("index.html"))

import subprocess, sys
subprocess.run([sys.executable, os.path.join(HERE, "風格", "產生風格.py")], check=True)      # 三款風格跟著基本款更新
CSS = re.findall(r'<link rel="stylesheet" href="([^"]+)" class="base"', src)
STYLE = re.findall(r'<link rel="stylesheet" href="([^"]+)" data-style-sheet="(\w+)" media', src)
JS  = re.findall(r'<script src="([^"]+)"></script>', src)
print("樣式 %d 個、程式 %d 個" % (len(CSS), len(JS)))

# 取出 <body> 和 </body> 之間的畫面骨架，並移掉 <script src> 標籤
body = src[src.index("<body>") + len("<body>"): src.index("</body>")]
body = re.sub(r'<script src="[^"]*"></script>\s*', "", body)
body = re.sub(r"<!--.*?-->", "", body, flags=re.S).strip()

# 取出字體連結（Artifact 允許 Google Fonts）
fonts = "\n".join(re.findall(r'<link rel="(?:preconnect|stylesheet)"[^>]*fonts\.g[^>]*>', src))

# 這個平台要的是「完整的 HTML 文件」，所以外殼要自己補齊。
out = []
out.append("<!doctype html>")
out.append('<html lang="zh-Hant">')
out.append("<head>")
out.append('<meta charset="utf-8">')
out.append('<meta name="viewport" content="width=device-width, initial-scale=1">')
out.append("<title>委託小桌面</title>")
out.append('<meta name="claude:search" content="'
           "管理繪圖委託的小工具：角色、委託紀錄、記帳、參考圖、構圖板和多語言訊息範本。"
           '">')
out.append(fonts)
out.append('<style data-style-sheet="basic">')
for p in CSS:
    out.append("/* ===== %s ===== */" % p)
    out.append(read(p))
out.append("</style>")
for p in re.findall(r'href="([^"]+)" data-always', src):
    out.append("<style>\n" + read(p) + "\n</style>")
for p, k in STYLE:
    out.append('<style data-style-sheet="%s" media="not all">\n%s\n</style>' % (k, read(p)))
out.append(re.search(r"<script>[\s\S]*?</script>", src).group())   # 圖片保障
out.append("</head>")
out.append("<body>")
out.append(body)
out.append("<script>")
for p in JS:
    out.append("/* ===== %s ===== */" % p)
    out.append(read(p))
out.append("</script>")
out.append("</body>")
out.append("</html>")

dest = os.path.join(HERE, "線上版.html")
io.open(dest, "w", encoding="utf-8").write((embed_decor("\n".join(out))) + "\n")
print("產生完成：", dest, "(%.0f KB)" % (os.path.getsize(dest) / 1024))

# index.html 裡每個檔案後面加上版本號（照內容算）。網站更新時，瀏覽器才不會拿舊程式配新網頁。
import hashlib
def stamp(m):
    p = os.path.join(HERE, m.group(2))
    return m.group(1) + m.group(2) + "?v=" + hashlib.sha1(io.open(p, "rb").read()).hexdigest()[:8] + '"'
io.open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(
    re.sub(r'((?:<script src|<link rel="stylesheet" href)=")([^":?]+)"', stamp, src))

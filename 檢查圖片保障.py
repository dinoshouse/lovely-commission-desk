#!/usr/bin/env python3
"""檢查程式裡有沒有會把資料傳出去、或叫 AI 看圖的指令。有一個就列出來。
用法：python3 檢查圖片保障.py"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
BAD = {
    "傳到網路": r"\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|importScripts|\bimport\s*\(",
    "叫 AI": r"claude\.use\s*\(\s*[\"'](?!downloads)|\bsample\s*\(|api\.(openai|anthropic)",
    "載入外面的檔案": r"<(script|img|iframe|link)[^>]+(src|href)=[\"']https?:|url\([\"']?https?:|\.src\s*=\s*[\"']https?:",
}
# 角色卡、委託需求圖：只能把整張圖放進格子，不可以有融合、改色、讀像素的指令
SHEET = r"globalAlpha|globalCompositeOperation|\.filter\s*=|getImageData|putImageData|createPattern|\.clip\s*\(|\.(shadowBlur|rotate|transform)\b"
out, n = [], 0
sheet = open(os.path.join(HERE, "程式", "委託圖.js"), encoding="utf-8").read()
others = open(os.path.join(HERE, "程式", "其他參考圖.js"), encoding="utf-8").read()
if re.search(SHEET, others) or "drawImage(" in others: out.append("程式/其他參考圖.js：圖片要用 委託圖.js 的 photo() 放，不可以自己畫")
wear = open(os.path.join(HERE, "程式", "服裝圖.js"), encoding="utf-8").read()
if re.search(SHEET, wear) or "drawImage(" in wear: out.append("程式/服裝圖.js：圖片要用 委託圖.js 的 photo() 放，不可以自己畫")
card = open(os.path.join(HERE, "程式", "角色卡.js"), encoding="utf-8").read()
if re.search(SHEET, card) or "drawImage(" in card: out.append("程式/角色卡.js：圖片要用 委託圖.js 的 photo() 放，不可以自己畫")
out += ["程式/委託圖.js：會改動或疊合圖片（%s）" % m.group() for m in re.finditer(SHEET, sheet)]
if sheet.count("drawImage(") != 1 or "x.drawImage(im, X, Y, w, h)" not in sheet: out.append("程式/委託圖.js：畫圖的方式變了，要確認圖片還是整張放、不裁切、不重疊")
for r, ds, fs in os.walk(HERE):
    ds[:] = [d for d in ds if not d.startswith(".")]
    for f in fs:
        if not f.endswith((".js", ".html", ".css")) or f == "產生說明圖.js": continue
        n += 1; t = open(os.path.join(r, f), encoding="utf-8").read()
        for why, pat in BAD.items():
            out += ["%s：%s（%s）" % (os.path.relpath(os.path.join(r, f), HERE), why, m.group()[:40]) for m in re.finditer(pat, t)]
if "connect-src 'none'" not in open(os.path.join(HERE, "index.html"), encoding="utf-8").read(): out.append("index.html 少了擋對外傳送的設定")
if out: sys.exit("有問題：\n" + "\n".join(out))
print("通過：檢查了 %d 個檔案，沒有傳送、沒有 AI、沒有載入外面的檔案；角色卡和委託需求圖沒有融合或改圖" % n)

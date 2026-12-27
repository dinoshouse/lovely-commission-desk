#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
從基本款的樣式，做出少女、科技、簡約三款，產出 樣式/風格-*.css。

做法：把基本款的樣式全部接起來，每一個顏色照規則換過，最後再接上該款自己的 風格/<名字>.css。
每一款都是完整的一份，網頁一次只開一款，所以不會互相影響。
改了 樣式/ 裡任何一個檔，或改了 風格/*.css，都要重跑：  python3 風格/產生風格.py
"""
import colorsys, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
rd = lambda *p: open(os.path.join(ROOT, *p), encoding="utf-8").read()
hls = lambda h, l, s: tuple(round(max(0, min(1, x)) * 255) for x in colorsys.hls_to_rgb(h / 360, max(0, min(1, l)), max(0, min(1, s))))

def kind(h, l, s):
    """blue：主色系；warm：米白灰；other：紅綠黃，有意義的顏色不要動色相"""
    if s < .12: return "gray"
    if 185 <= h <= 250: return "blue"
    if 40 <= h <= 70 and s < .45: return "gray"
    return "other"

def girl(h, l, s):
    k = kind(h, l, s)
    if l > .995: return 255, 255, 255
    if k == "other": return hls(h, l, s)
    if l < .32: return hls(338, .27 + l * .3, .26)                       # 字：莓果棕
    if k == "gray": return hls(345, min(.985, l + .03), .5 if l > .8 else .22)
    return hls(343, .5 if .32 <= l < .55 else l + .02, min(.62, s) if l < .8 else .8)
def tech(h, l, s):
    k = kind(h, l, s)
    if k == "other": return hls(h, .2 if l > .8 else .62 if l < .6 else 1 - l + .1, s * (.45 if l > .8 else .85))
    if l > .995: return 17, 24, 31
    if l < .32: return hls(200, .93 - l * .35, .2)                       # 字
    if k == "gray": return hls(205, .125 + (1 - l) * .5, .22)
    if l > .8: return hls(196, .125 + (1 - l) * .55, .34)
    return hls(174, .6 if l < .55 else .42, .62)
def plain(h, l, s):
    k = kind(h, l, s)
    if l > .995: return 255, 255, 255
    if k == "other": return hls(h, l, s * .7)
    if l < .32: return hls(40, .13 + l * .35, .04)
    if k == "gray": return hls(42, min(.98, l + .04), .12)
    return hls(40, .17, .04) if l < .56 else hls(42, l + (.02 if l > .8 else .08), .1)

KEEP = re.compile(r"c2-frame|c2-bg|c2-guide|\.cp-|\.pv|#hill|#hSky|\.chip|\.sty-|\.pop-x")   # 畫布、選色器、桌布不換色
def recolor(css, fn):
    def one(r, g, b):
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); return fn(h * 360, l, s)
    def hexa(m):
        v = m.group(2); v = "".join(c * 2 for c in v) if len(v) == 3 else v
        return m.group(1) + "%02x%02x%02x" % one(*[int(v[i:i + 2], 16) for i in (0, 2, 4)])
    def rgba(m):
        r, g, b = map(int, m.groups()[:3])
        if max(r, g, b) < 120: return m.group()                          # 陰影維持深色
        return "rgba(%d,%d,%d," % one(r, g, b)
    def decl(t):
        t = re.sub(r"(#|%23)([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])", hexa, t)
        return re.sub(r"rgba\((\d+),\s*(\d+),\s*(\d+),", rgba, t)
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    out = re.sub(r"([^{}]+)\{([^{}]*)\}", lambda m: m.group() if KEEP.search(m.group(1)) else m.group(1) + "{" + decl(m.group(2)) + "}", css)
    return re.sub(r"\n\s*\n+", "\n", out)

FN = {"少女": girl, "科技": tech, "簡約": plain}
base = "\n".join(rd(f) for f in re.findall(r'<link rel="stylesheet" href="([^"]+)" class="base"', re.sub(r"\?v=\w+", "", rd("index.html"))))
for name, fn in FN.items():
    open(os.path.join(ROOT, "樣式", "風格-%s.css" % name), "w", encoding="utf-8").write(
        "/* 這個檔是自動產生的，不要手改。改 風格/%s.css，再執行 python3 風格/產生風格.py */\n" % name + recolor(base, fn) + "\n/* ══ %s款自己的部分 ══ */\n" % name + rd("風格", "共用.css") + rd("風格", name + ".css"))
print("風格做好了：" + "、".join(FN))

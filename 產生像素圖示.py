#!/usr/bin/env python3
"""畫桌面的像素圖示，產出 程式/像素圖.js。

用法：python3 產生像素圖示.py [預覽.png]
每個圖示 48×48 格。形狀用座標描，程式把它變成一格一格、加上描邊和明暗。
想改顏色先看 LINE 和各圖示裡的色碼；形狀改座標就好。
"""
import base64, io, math, os, sys
from PIL import Image, ImageDraw

N, SS = 48, 12
LINE = "#3d4a63"            # 描邊：預設描邊色
HERE = os.path.dirname(os.path.abspath(__file__))

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))

class Art:
    def __init__(self): self.im = Image.new("RGBA", (N, N), (0, 0, 0, 0))

    # ── 形狀 → 48×48 的遮罩（set of (x,y)）
    def _mask(self, draw):
        m = Image.new("L", (N * SS, N * SS), 0); draw(ImageDraw.Draw(m))
        m = m.resize((N, N), Image.BOX); p = m.load()
        return {(x, y) for x in range(N) for y in range(N) if p[x, y] > 127}
    def poly(self, *pts): return self._mask(lambda d: d.polygon([(x * SS, y * SS) for x, y in pts], fill=255))
    def oval(self, cx, cy, rx, ry=None, rot=0):
        ry = ry or rx; a = math.radians(rot)
        return self.poly(*[(cx + rx * math.cos(t) * math.cos(a) - ry * math.sin(t) * math.sin(a),
                            cy + rx * math.cos(t) * math.sin(a) + ry * math.sin(t) * math.cos(a))
                           for t in (i * math.pi / 40 for i in range(80))])
    def rrect(self, x, y, w, h, r): return self._mask(lambda d: d.rounded_rectangle([x * SS, y * SS, (x + w) * SS - 1, (y + h) * SS - 1], r * SS, fill=255))
    def curve(self, start, *segs):
        """三次貝茲曲線圍成的形狀"""
        pts, p0 = [start], start
        for c1, c2, p1 in segs:
            for i in range(1, 25):
                t = i / 24; u = 1 - t
                pts.append(tuple(u**3 * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t**3 * p1[k] for k in (0, 1)))
            p0 = p1
        return self.poly(*pts)
    def heart(self, cx, cy, s):
        P = lambda x, y: (cx + x * s, cy + y * s)
        return self.curve(P(0, 1), (P(-.55, .62), P(-1.1, .2), P(-1, -.35)), (P(-.9, -.95), P(-.2, -.95), P(0, -.42)),
                          (P(.2, -.95), P(.9, -.95), P(1, -.35)), (P(1.1, .2), P(.55, .62), P(0, 1)))

    # ── 上色：c0→c1 沿 (dx,dy) 分成幾階；line 描邊；a 透明度
    def fill(self, m, c0, c1=None, d=(0, 1), line=None, a=255, steps=7):
        if not m: return m
        p = self.im.load(); c0 = rgb(c0); c1 = rgb(c1) if c1 else c0
        v = {q: q[0] * d[0] + q[1] * d[1] for q in m}; lo, hi = min(v.values()), max(v.values()) or 1
        for q in m:
            t = (v[q] - lo) / ((hi - lo) or 1); t = round(t * (steps - 1)) / (steps - 1)
            c = mix(c0, c1, t)
            if a < 255 and p[q][3]: c = mix(p[q][:3], c, a / 255); p[q] = c + (p[q][3],)
            else: p[q] = c + (a,)
        if line: self.edge(m, line)
        return m
    def edge(self, m, line=LINE):
        p = self.im.load(); c = rgb(line)
        for x, y in m:
            if any((x + i, y + j) not in m for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = c + (255,)
    def line(self, pts, col=LINE, clip=None):
        p = self.im.load(); c = rgb(col)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(int(n) + 1):
                q = (round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n))
                if 0 <= q[0] < N and 0 <= q[1] < N and (clip is None or q in clip): p[q] = c + (255,)
    def dots(self, col, *qs):
        p = self.im.load()
        for q in qs: p[q] = rgb(col) + (255,)
    def star(self, x, y, r=2, col="#f7a3c6"):
        self.dots(col, (x, y), *[(x + i * s, y) for i in range(1, r + 1) for s in (1, -1)], *[(x, y + i * s) for i in range(1, r + 1) for s in (1, -1)])
        if r > 2: self.dots("#fff4fa", (x, y)); self.dots(col, (x+1, y+1), (x-1, y-1), (x+1, y-1), (x-1, y+1))

def tiny(x, y):                      # 7×6 的小愛心，太小用曲線畫會變方
    return {(x + i, y + j) for j, r in enumerate((".##.##.", "#######", "#######", ".#####.", "..###..", "...#...")) for i, c in enumerate(r) if c == "#"}
def shift(m, dx, dy): return {(x + dx, y + dy) for x, y in m if 0 <= x + dx < N and 0 <= y + dy < N}

INK = "#3d4a63"                     # 描邊：偏藍的深灰，像早期電腦的圖示

def card():                         # 身分證：角色
    A = Art()
    A.fill(shift(A.rrect(3, 11, 40, 28, 3), 2, 2), "#aeb9cc")
    A.fill(A.rrect(3, 11, 40, 28, 3), "#ffffff", "#dfe9f7", line=INK)
    A.fill(A.rrect(4, 12, 38, 6, 2), "#3f8cf3", "#1f63cc", (1, 0))
    p = A.fill(A.rrect(7, 21, 13, 15, 1), "#cfe6fb", "#a9cdf3", line=INK)
    A.fill((A.curve((7, 36), ((7, 30), (10, 29), (13.5, 29)), ((17, 29), (20, 30), (20, 36)))) & p, "#f0a23c", "#d97f1d")
    A.fill(A.oval(13.5, 25.5, 3.2, 3.6), "#ffdcb8", line="#a8703c"); A.edge(p, INK)
    A.fill(A.rrect(24, 22, 15, 2, 0), "#5f7192"); A.fill(A.rrect(24, 27, 12, 2, 0), "#a5b2c8"); A.fill(A.rrect(24, 32, 14, 2, 0), "#a5b2c8")
    A.dots("#ffffff", (7, 14), (8, 14), (9, 14), (7, 15))
    return A

def folder():                       # 資料夾：委託紀錄
    A = Art()
    A.fill(A.poly((4, 11), (7, 8), (18, 8), (22, 12), (41, 12), (43, 14), (43, 39), (4, 39)), "#e9b63f", "#cf9422", line="#7d5a14")
    A.fill(A.poly((9, 14), (36, 14), (36, 34), (9, 34)), "#ffffff", "#e6edf7", line="#7f8da6")
    for y, w in ((18, 18), (22, 21)): A.line([(12, y), (12 + w, y)], "#8ea2c4")
    A.fill(A.poly((3, 21), (45, 21), (42, 41), (6, 41)), "#ffe796", "#f3c04a", line="#7d5a14")
    A.line([(5, 23), (43, 23)], "#fff8d8"); A.line([(5, 24), (7, 38)], "#fff3c0")
    A.fill(A.rrect(15, 28, 18, 7, 1), "#ffffff", line="#b88a2a"); A.line([(18, 31), (29, 31)], "#c9a24c")
    return A

def calendar():                     # 月曆
    A = Art()
    A.fill(shift(A.rrect(6, 8, 35, 34, 2), 2, 2), "#aab4c5")
    A.fill(A.rrect(6, 8, 35, 34, 2), "#ffffff", "#e6edf7", line=INK)
    A.fill(A.rrect(6, 8, 35, 10, 2), "#f0705a", "#c9402f", line="#7a1d14"); A.line([(8, 10), (38, 10)], "#ffb3a0")
    for x in (13, 31): A.fill(A.rrect(x, 4, 4, 9, 1), "#e9edf3", "#a9b4c4", line=INK)
    for y in (22, 28, 34):
        for x in (10, 17, 24, 31): A.fill(A.rrect(x, y, 5, 4, 0), "#cfe0f5")
    A.fill(A.heart(26.5, 30, 5.5), "#ff8fa8", "#e2503f", line="#7a1d14")
    return A

def coins():                        # 帳本和硬幣
    A = Art()
    A.fill(A.rrect(6, 5, 30, 38, 2), "#2f9a72", "#1f7355", line="#164a38")
    A.fill(A.rrect(11, 7, 23, 34, 1), "#fffef4", "#efeedd", line="#8a8c78")
    for y in range(12, 40, 4): A.line([(13, y), (31, y)], "#bcd3e8")
    A.line([(25, 8), (25, 39)], "#e39a94")
    for y in (9, 17, 25, 33): A.fill(A.rrect(4, y, 6, 4, 1), "#e9edf3", "#a9b4c4", line=INK)
    for cx, cy in ((36, 38), (36, 34), (36, 30)):
        A.fill(A.oval(cx, cy + 2, 8.5, 4.2), "#c98a1c", line="#7a520d"); A.fill(A.oval(cx, cy, 8.5, 4.2), "#ffe07a", "#f2b632", line="#7a520d")
    A.line([(32, 29), (37, 28)], "#fff8d2")
    return A

def frame():                        # 相框裡的草坡
    A = Art()
    A.fill(shift(A.rrect(3, 7, 40, 33, 1), 2, 2), "#aab4c5")
    A.fill(A.rrect(3, 7, 40, 33, 1), "#c98f55", "#8f5a2a", line="#4e2f12")
    A.fill(A.rrect(6, 10, 34, 27, 0), "#f3e2c4", line="#6d431c")
    p = A.fill(A.rrect(9, 13, 28, 21, 0), "#4f97e4", "#cfe8fb")
    A.fill(A.oval(31, 18, 3.2), "#ffe98a", line="#e6b93a")
    A.fill((A.oval(15, 19, 4.5, 1.8) | A.oval(17, 17.6, 2.6, 2)) & p, "#ffffff")
    A.fill(A.oval(32, 37, 17, 11) & p, "#6fae4a", "#4d8f35"); A.fill(A.oval(14, 38, 18, 11) & p, "#9ad257", "#5fa638"); A.edge(p, "#6d431c")
    return A

def letter():                       # 信紙和鉛筆
    A = Art()
    A.fill(shift(A.poly((7, 4), (30, 4), (38, 12), (38, 44), (7, 44)), 2, 1), "#aeb9cc")
    A.fill(A.poly((7, 4), (30, 4), (38, 12), (38, 43), (7, 43)), "#ffffff", "#e4ecf8", line=INK)
    A.fill(A.poly((30, 4), (38, 12), (30, 12)), "#c3d2ea", line=INK)
    for y, w in ((12, 14), (17, 23), (22, 23), (27, 16), (32, 11)): A.line([(12, y), (12 + w, y)], "#7f97bd")
    A.fill(A.poly((40, 17), (45, 22), (27, 40), (22, 35)), "#ffd45c", "#ee9d2b", (.7, -.7), "#7a4a10")
    A.fill(A.poly((40, 17), (42, 15), (47, 20), (45, 22)), "#f0868f", line="#7a4a10")
    A.fill(A.poly((22, 35), (27, 40), (19, 43)), "#ffe6c4", line="#7a4a10"); A.dots("#2a2a2a", (20, 42), (21, 42), (20, 41))
    return A

def plane():                        # 紙飛機：我要委託
    A = Art()
    A.fill(shift(A.poly((3, 23), (45, 5), (35, 41), (22, 31)), 2, 2), "#aeb9cc")
    A.fill(A.poly((3, 23), (45, 5), (22, 31)), "#ffffff", "#d7e6fb", line=INK)
    A.fill(A.poly((45, 5), (22, 31), (35, 41)), "#8cbcf7", "#3f7fd8", line=INK)
    A.fill(A.poly((17, 28), (22, 31), (24, 40), (19, 43)), "#5b86c0", line=INK); A.line([(45, 5), (18, 28)], INK)
    return A

def doll():                         # 木偶和取景框：構圖板
    A = Art(); w = ("#f3cf9b", "#d79a55"); k = "#7a4a10"
    A.fill(shift(A.rrect(4, 4, 38, 40, 1), 2, 1), "#aeb9cc"); p = A.fill(A.rrect(4, 4, 38, 40, 1), "#ffffff", "#e4ecf8", line=INK)
    for q in (17, 29): A.line([(q, 6), (q, 42)], "#c9d8ee"); A.line([(6, q), (40, q)], "#c9d8ee")
    A.fill(A.poly((20, 28), (17, 42), (21, 42), (23, 30)), *w, line=k); A.fill(A.poly((26, 28), (30, 42), (26, 42), (23, 30)), *w, line=k)
    A.fill(A.poly((18, 19), (10, 27), (13, 29), (20, 23)), *w, line=k); A.fill(A.poly((28, 19), (36, 11), (33, 9), (26, 17)), *w, line=k)
    A.fill(A.oval(23, 23, 5.4, 7.4), *w, line=k); A.fill(A.oval(23, 11, 4.8, 5.4), *w, line=k)
    return A

def book():                         # 說明書
    A = Art()
    A.fill(shift(A.rrect(7, 5, 33, 38, 2), 2, 2), "#aeb9cc")
    A.fill(A.rrect(7, 5, 33, 38, 2), "#5a9df2", "#1f5fc4", line="#143f86")
    A.fill(A.rrect(10, 38, 29, 4, 0), "#ffffff", line="#143f86"); A.fill(A.rrect(8, 6, 4, 31, 0), "#174fa8")
    A.fill(A.rrect(16, 10, 19, 20, 2), "#ffffff", "#e6eefb", line="#143f86")
    A.fill(A.oval(25.5, 17, 5, 4.6), "#f0a02c", line="#8a5208"); A.fill(A.oval(25, 18, 2.4, 2.2), "#ffffff")
    A.fill(A.rrect(24, 20, 3, 4, 0), "#f0a02c"); A.fill(A.rrect(24, 26, 3, 2, 0), "#f0a02c")
    return A

def paint():                        # 螢幕和刷子：換外觀
    A = Art()
    A.fill(A.rrect(3, 6, 38, 29, 2), "#eef1f6", "#b9c3d3", line=INK); p = A.fill(A.rrect(7, 10, 30, 20, 0), "#4f97e4", "#cfe8fb")
    A.fill(A.oval(26, 36, 24, 13) & p, "#9ad257", "#5fa638"); A.edge(p, INK)
    A.fill(A.rrect(17, 35, 10, 4, 0), "#a9b4c6", line=INK); A.fill(A.rrect(11, 39, 22, 4, 1), "#d9dfe9", "#b0bbcc", line=INK)
    A.fill(A.poly((42, 13), (46, 17), (33, 31), (29, 27)), "#ffd45c", "#e8932a", (.7, -.7), "#7a4a10")
    A.fill(A.curve((33, 31), ((32, 38), (27, 40), (21, 39)), ((25, 36), (24, 30), (29, 27))), "#f0705c", "#c23a2e", line="#6e1c14")
    return A

def gift():                         # 禮物盒：完整版
    A = Art()
    A.fill(shift(A.rrect(6, 20, 36, 24, 1), 2, 1), "#aeb9cc")
    A.fill(A.rrect(6, 20, 36, 24, 1), "#fff3cf", "#f2cf73", line="#7d5a14"); A.fill(A.rrect(4, 14, 40, 9, 1), "#fffbe8", "#f8dc8f", line="#7d5a14")
    A.fill(A.rrect(20, 14, 8, 30, 0), "#ef6a55", "#c93a2c", line="#7a1d14")
    A.fill(A.oval(16, 10, 8, 4.6, 20), "#f58d7c", "#d8483a", line="#7a1d14"); A.fill(A.oval(32, 10, 8, 4.6, -20), "#f58d7c", "#d8483a", line="#7a1d14")
    A.fill(A.oval(24, 12, 3.4), "#ef6a55", line="#7a1d14")
    return A

# ── 給「換外觀」挑的 ──
def heart():
    A = Art(); A.fill(A.heart(24, 25, 18), "#ff9c9c", "#d93a4c", line="#7d1a28"); A.fill(A.oval(15, 17, 4, 2.6, -35), "#ffe3e0"); return A
def star():
    A = Art(); A.fill(A.poly(*[(24 + (20 if i % 2 == 0 else 9) * math.sin(i * math.pi / 5), 25 - (20 if i % 2 == 0 else 9) * math.cos(i * math.pi / 5)) for i in range(10)]), "#fff09a", "#f2b02e", line="#7d5208"); return A
def cloud():
    A = Art(); A.fill(A.oval(15, 28, 11, 9) | A.oval(27, 20, 12, 12) | A.oval(36, 29, 9, 8) | A.rrect(14, 27, 24, 10, 4), "#ffffff", "#bcd8f5", line="#4a6fa3"); return A
def moon():
    A = Art(); A.fill(A.oval(23, 24, 18) - A.oval(32, 18, 15), "#fff3b5", "#f0c14a", line="#7d5a14"); A.star(36, 12, 3, "#f2c23e"); A.star(41, 25, 2, "#f2c23e"); return A
def tulip():
    A = Art(); A.fill(A.rrect(22, 24, 4, 21, 1), "#5fa638", line="#2c5c1b")
    A.fill(A.oval(15, 36, 9, 4, 35), "#8ccb4c", "#5fa638", line="#2c5c1b"); A.fill(A.oval(33, 36, 9, 4, -35), "#8ccb4c", "#5fa638", line="#2c5c1b")
    A.fill(A.oval(24, 18, 11, 10) | A.poly((13, 18), (13, 4), (19, 10), (24, 3), (29, 10), (35, 4), (35, 18)), "#ffb0a0", "#e2503f", line="#7a1d14"); return A
def cat():
    A = Art(); A.fill(A.oval(24, 27, 18, 15) | A.poly((7, 24), (8, 5), (21, 14)) | A.poly((41, 24), (40, 5), (27, 14)), "#ffd9a0", "#f0a24a", line="#7a4a10")
    for x in (16, 32): A.fill(A.oval(x, 26, 2.2, 3), "#3b2a1a")
    A.fill(A.oval(24, 31, 2, 1.4), "#d9605a"); A.line([(20, 33), (22, 35), (24, 33), (26, 35), (28, 33)], "#7a4a10")
    A.line([(4, 28), (11, 29)], "#7a4a10"); A.line([(37, 29), (44, 28)], "#7a4a10"); return A

ALL = dict(card=card, plane=plane, doll=doll, folder=folder, calendar=calendar, coins=coins, frame=frame, letter=letter, book=book, paint=paint, gift=gift,
           heart=heart, star=star, cloud=cloud, moon=moon, tulip=tulip, cat=cat)

if __name__ == "__main__":
    out, ims = [], []
    for n, f in ALL.items():
        im = f().im; ims.append(im); b = io.BytesIO(); im.save(b, "PNG", optimize=True)
        out.append('  %s:"data:image/png;base64,%s"' % (n, base64.b64encode(b.getvalue()).decode()))
    io.open(os.path.join(HERE, "程式", "像素圖.js"), "w", encoding="utf-8").write(
        "/* 自動產生的，不要手改。改 產生像素圖示.py 再跑一次 */\nconst PIX_ART = {\n" + ",\n".join(out) + "\n};\n")
    if len(sys.argv) > 1:
        k = 7; sheet = Image.new("RGB", (4 * 350, 4 * 350), "#7db4ec")
        for i, im in enumerate(ims):
            b = im.resize((48 * k, 48 * k), 0); sheet.paste(b, ((i % 4) * 350, (i // 4) * 350), b)
        sheet.save(sys.argv[1])
    print("畫好", len(ims), "個圖示")

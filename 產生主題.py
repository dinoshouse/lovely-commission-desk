#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 98.css 的灰藍配色換過，產出 樣式/98-主題.css。

98.css 把顏色寫死在檔案裡（沒有 CSS 變數），有些還藏在 SVG 圖示的
網址編碼裡（%23dfdfdf 這種）。所以這支腳本做三件事：
  1. 換掉所有十六進位色碼
  2. 換掉網址編碼裡的色碼（%23xxxxxx）
  3. 換掉 silver / gray / navy 這類顏色關鍵字
再補上中文字型的退路，因為原本的點陣字沒有中文。

改顏色就改下面的 PALETTE，然後重跑：
    python3 產生主題.py
"""
import io, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC  = os.path.join(HERE, "外部", "98css", "98.css")
DEST = os.path.join(HERE, "樣式", "98-主題.css")

# 原色 → 新顏色。左邊是 98.css 本來用的顏色。
PALETTE = {
    "c0c0c0": "ece9d8",   # 視窗面（silver）
    "dfdfdf": "f8f7f0",   # 亮邊
    "0a0a0a": "5f5e55",   # 最暗的框線
    "a9a9a9": "b5b3a6",   # 停用狀態的灰
    "808080": "aca899",   # 陰影邊（gray）
    "b5b5b5": "d6d3c4",   # 標題列漸層的淺灰
    "000080": "1455c8",   # 標題列深色（navy）
    "1084d0": "3f8cf3",   # 標題列淺色
    "c0c7c8": "ece9d8",   # SVG 裡的面色
    "87888f": "aca899",   # SVG 裡的陰影
    "222222": "222222",   # 文字
    "0000ff": "1455c8",   # 連結
}
# 顏色關鍵字也要換
KEYWORDS = {"silver": "#ece9d8", "gray": "#aca899", "navy": "#1455c8"}

# 中文、韓文都不在點陣字型裡，補上系統字型當退路
FONT_STACK = ('"Microsoft JhengHei","微軟正黑體",'
              '"PingFang TC","Malgun Gothic",Arial,sans-serif')


def swap_hex(text):
    def short(m):
        c = m.group(1).lower()
        return "#" + (c * 2 if len(c) == 3 else c)
    # 先把 #abc 展開成 #aabbcc，對照表才對得上
    text = re.sub(r"#([0-9a-fA-F]{3})\b", short, text)
    for old, new in PALETTE.items():
        text = re.sub("#" + old, "#" + new, text, flags=re.I)
        text = re.sub("%23" + old, "%23" + new, text, flags=re.I)
    return text


def swap_keywords(text):
    for word, hexv in KEYWORDS.items():
        # CSS 屬性值裡的關鍵字：background:silver、fill='gray'
        text = re.sub(r"(?<![\w-])" + word + r"(?![\w-])", hexv, text)
        # 網址編碼裡的 fill='gray' 會被寫成 fill='gray'，上面那行已經處理
    return text


def main():
    css = io.open(SRC, encoding="utf-8").read()
    out = swap_keywords(swap_hex(css))

    # 字型檔跟著搬到樣式資料夾旁邊，路徑要指回 外部/98css/
    out = out.replace("url(ms_sans_serif", "url(../外部/98css/ms_sans_serif")

    head = (
        "/* ============================================================\n"
        "   98 主題\n"
        "   這個檔是 產生主題.py 自動產生的，不要手改。\n"
        "   來源：98.css 0.1.21（MIT，jdan/98.css），顏色已整套換過。\n"
        "   想換色請改 產生主題.py 裡的 PALETTE，再執行一次。\n"
        "   ============================================================ */\n"
    )
    # 補上中文字型退路
    tail = (
        "\n/* ── 中文與韓文的字型退路（點陣字沒有這些字） ── */\n"
        "body, button, input, select, textarea, .window, .title-bar-text,\n"
        ".status-bar-field, menu[role=tablist] li a, li[role=tab] a{\n"
        "  font-family:" + FONT_STACK + ";\n}\n"
    )
    io.open(DEST, "w", encoding="utf-8").write(head + out + tail)
    print("產生完成：", DEST, "(%.0f KB)" % (os.path.getsize(DEST) / 1024))


if __name__ == "__main__":
    main()

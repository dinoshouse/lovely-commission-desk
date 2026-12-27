/* ============================================================
   圖示
   選單用的線條小圖示，還有桌面用的大圖示。
   ============================================================ */
const ICON = {
  calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  download:'<path d="M12 4v10M8 10.500l4 4 4-4M5 17v3h14v-3"/>',
  eye:'<path d="M2 12C5 6.500 8.500 5 12 5s7 1.500 10 7c-3 5.500-6.500 7-10 7S5 17.500 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:'<path d="M2 9c3 5.500 6.500 7 10 7s7-1.500 10-7M5 14l-2 3M12 16v4M19 14l2 3"/>',
  upload:'<path d="M12 15V5M8 8.500l4-4 4 4M5 17v3h14v-3"/>'
};
function svg(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square">' + (ICON[name]||"") + '</svg>';
}

/* 桌面用的大圖示，圖在 像素圖.js（由 產生像素圖示.py 畫的） */
function pixArt(name){ return '<img class="pix" alt="" draggable="false" src="' + artSrc(name) + '">'; }

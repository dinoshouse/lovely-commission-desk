/* ============================================================
   關於和版權
   使用說明書的最後一頁：製作理念、版權聲明、感謝用到的開源作品。
   改了這裡，README.md 和 授權.md 也要一起改。
   MIT 授權要求附上原作者的版權聲明和授權全文，不要刪掉。
   ============================================================ */
const ABOUT_IDEA = [
  "我希望這個工具能盡可能整合所有和委託有關的事。它最初的構想是做成 App 發行，所以每個按鈕和功能，都以「不需要思考就能理解」為目標來設計。",
  "這也是我把作品當成商品來製作的一次練習。如果你覺得做得還不錯，歡迎期待之後推出的完整版教學！",
  "使用者的回饋對我幫助非常大。無論是用起來卡住的地方，還是希望增加的功能，都歡迎告訴我。"
];
const ABOUT_RIGHTS = [
  "© 2026 @d1iii.no。本工具的程式、介面、桌布、圖示、小貓和示範角色，著作權屬於作者。98.css 和 three.js 除外，照各自的授權。",
  "歡迎自己使用、修改，做成自己的版本，也可以用來處理有收費的委託。",
  "請不要販售這個工具，或販售改過的版本。",
  "你放進來的角色、文字和圖片，權利仍屬於你和原作者。使用本工具不會改變任何權利，作者也不會取得這些內容。",
  "工具依現況提供，不保證完全沒有問題。",
  "本工具和 CREPE、clibo 沒有合作或從屬關係。"
];
const ABOUT_THANKS = [
  ["98.css", "Jordan Scales", "按鈕、輸入框和勾選框的基礎樣式", "https://github.com/jdan/98.css", "Copyright 2020 Jordan Scales"],
  ["three.js", "three.js authors", "構圖板的立體小人和畫面", "https://github.com/mrdoob/three.js", "Copyright © 2010-2024 three.js authors"]
];
const MIT_TEXT = [
  "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:",
  "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
  "THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE."
];
function aboutBody(){
  const w = el("div","about"), h = t=> w.appendChild(el("h3", null, t));
  h("製作理念"); ABOUT_IDEA.forEach(t=> w.appendChild(el("p", null, t))); w.appendChild(el("p","about-by","@d1iii.no"));
  h("版權聲明"); const u = el("ul"); ABOUT_RIGHTS.forEach(t=> u.appendChild(el("li", null, t))); w.appendChild(u);
  h("特別感謝"); w.appendChild(el("p", null, "這個工具用到兩個開源作品，謝謝作者願意免費分享。"));
  ABOUT_THANKS.forEach(([n,by,use,url,c])=>{
    const d = el("div","about-tk"), a = el("a", null, n); a.href = url; a.target = "_blank"; a.rel = "noopener";
    d.appendChild(a); d.appendChild(el("span", null, "作者：" + by)); d.appendChild(el("span", null, "用在：" + use)); d.appendChild(el("span", null, "MIT 授權 · " + c)); w.appendChild(d);
  });
  const m = el("details"); m.appendChild(el("summary", null, "看 MIT 授權全文（英文）")); MIT_TEXT.forEach(t=> m.appendChild(el("p", null, t))); w.appendChild(m);
  return w;
}

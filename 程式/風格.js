/* ============================================================
   風格
   四款外觀：基本、少女、科技、簡約。樣式在 樣式/風格-*.css，一次只開一款。
   這裡放每一款的桌布（SCENES）和圖示（ART），全部是程式畫的。
   只換外觀，資料不會動。
   ============================================================ */
const STYLES = [
  { v:"basic", t:"基本款", d:"藍天草坡，早期電腦的樣子" },
  { v:"girl",  t:"少女款", d:"玫瑰粉、格紋、圓圓的" },
  { v:"tech",  t:"科技風", d:"深色、細線，晚上看不刺眼" },
  { v:"plain", t:"簡約風", d:"米白、黑字，很安靜" }
];
const styleNow = ()=> STYLES.some(s=> s.v === (DB.settings.style)) ? DB.settings.style : "basic";

/* ── 桌布 ───────────────────────────────────────── */
const scene = s=> '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s + '</svg>';
const rep = (n, f)=> Array.from({ length:n }, (_,i)=> f(i)).join("");
const rnd = (i, k)=>{ const x = Math.sin(i*127.1 + k*311.7)*43758.5453; return x - Math.floor(x); };      /* 每次都一樣的亂數 */
const lg = (id, a, b, c)=> '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/>' + (c ? '<stop offset=".6" stop-color="' + b + '"/>' : '') + '<stop offset="1" stop-color="' + (c||b) + '"/></linearGradient>';
const puff = (x, y, k, o)=> '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" opacity="' + o + '"><circle r="46"/><circle cx="52" cy="-22" r="58"/><circle cx="118" cy="-4" r="48"/><rect x="-46" y="0" width="212" height="46" rx="23"/></g>';
const blossom = (x, y, r, c)=> '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0v' + r*3.4 + '" stroke="#8fbf9c" stroke-width="' + r*.35 + '"/>' + rep(5, i=> '<circle cx="' + (Math.sin(i*1.2566)*r).toFixed(1) + '" cy="' + (-Math.cos(i*1.2566)*r).toFixed(1) + '" r="' + r*.72 + '" fill="' + c + '"/>') + '<circle r="' + r*.55 + '" fill="#ffe08f"/></g>';
const spark = (x, y, r, c)=> '<path transform="translate(' + x + ' ' + y + ')" d="M0 ' + -r + 'Q' + r*.14 + ' ' + -r*.14 + ' ' + r + ' 0Q' + r*.14 + ' ' + r*.14 + ' 0 ' + r + 'Q' + -r*.14 + ' ' + r*.14 + ' ' + -r + ' 0Q' + -r*.14 + ' ' + -r*.14 + ' 0 ' + -r + 'Z" fill="' + c + '"/>';
const SCENES = {
  girl:[
    { v:"", t:"花田", s:id=> '<defs>' + lg(id+"a","#fbd3d8","#fdeee4","#fff8ea") + lg(id+"b","#cfe8d3","#b3d9bf") + lg(id+"c","#e3f1d6","#c2dfb8") + '</defs><rect width="1600" height="900" fill="url(#' + id + 'a)"/><circle cx="1240" cy="250" r="96" fill="#fff6d9"/><g fill="#fff">' + puff(260,250,1,.85) + puff(860,170,.8,.7) + puff(1330,390,.9,.8) + puff(560,430,.6,.6) + '</g><path d="M0 640Q300 540 700 620T1600 570V900H0Z" fill="#f7cfd3"/><path d="M0 710Q420 600 880 690T1600 660V900H0Z" fill="url(#' + id + 'b)"/><path d="M0 800Q500 690 1000 770T1600 750V900H0Z" fill="url(#' + id + 'c)"/>' + rep(26, i=>{ const x = 30 + i*62 + rnd(i,1)*30; return blossom(x|0, (812 + rnd(i,2)*50 - Math.sin(x/510)*22)|0, 9 + rnd(i,3)*7, ["#f3a3b4","#fff","#d9c4ee","#f8c9a8"][i%4]); }) },
    { v:"plaid", t:"格紋", s:id=> '<defs><pattern id="' + id + 'p" width="96" height="96" patternUnits="userSpaceOnUse"><rect width="96" height="96" fill="#fffaf6"/><path d="M0 0h48v96H0z" fill="#f4b3bf" opacity=".5"/><path d="M0 0h96v48H0z" fill="#f4b3bf" opacity=".5"/></pattern></defs><rect width="1600" height="900" fill="url(#' + id + 'p)"/>' },
    { v:"night", t:"星夜", dark:1, s:id=> '<defs>' + lg(id+"a","#6a5c9c","#a988b8","#f0b9c4") + '</defs><rect width="1600" height="900" fill="url(#' + id + 'a)"/><path d="M1270 130a92 92 0 1 0 84 130 76 76 0 0 1-84-130Z" fill="#fff0c4"/>' + rep(46, i=> spark((rnd(i,1)*1600)|0, (rnd(i,2)*520)|0, 4 + rnd(i,3)*10, "#fff3d6")) + '<g fill="#fff">' + puff(150,760,1.7,.35) + puff(620,820,2,.45) + puff(1180,780,1.9,.4) + '</g>' }
  ],
  tech:[
    { v:"", t:"網格", dark:1, s:id=> '<defs>' + lg(id+"a","#070b10","#0d1a22","#123a3c") + '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#3fd0bb" stop-opacity=".5"/><stop offset="1" stop-color="#3fd0bb" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#' + id + 'a)"/>' + rep(70, i=> '<circle cx="' + ((rnd(i,1)*1600)|0) + '" cy="' + ((rnd(i,2)*520)|0) + '" r="' + (.7 + rnd(i,3)*1.3).toFixed(1) + '" fill="#cfeef0" opacity=".6"/>') + '<ellipse cx="800" cy="600" rx="900" ry="110" fill="url(#' + id + 'g)"/><rect y="600" width="1600" height="300" fill="#081014"/><g stroke="#3fd0bb" fill="none">' + rep(33, i=> '<path d="M' + (800 + (i-16)*34) + ' 600L' + (800 + (i-16)*210) + ' 900" opacity=".38"/>') + rep(11, i=> '<path d="M0 ' + (600 + Math.pow(i/10,2.1)*300).toFixed(1) + 'H1600" opacity="' + (.25 + i*.03).toFixed(2) + '"/>') + '</g><path d="M0 600H1600" stroke="#9ff5e8" stroke-width="2"/>' },
    { v:"topo", t:"等高線", dark:1, s:id=> '<rect width="1600" height="900" fill="#0b1217"/><g fill="none" stroke="#3fd0bb" stroke-width="1.4">' + rep(17, k=> '<path opacity="' + (.5 - k*.022).toFixed(2) + '" d="' + rep(61, i=>{ const a = i/60*6.2832, r = 40 + k*52 + Math.sin(a*3 + k*.28)*(12 + k*5) + Math.cos(a*2 - k*.2)*(8 + k*4); return (i ? "L" : "M") + (1080 + Math.cos(a)*r*1.35).toFixed(0) + " " + (430 + Math.sin(a)*r).toFixed(0); }) + 'Z"/>') + '</g><circle cx="1080" cy="430" r="6" fill="#9ff5e8"/>' },
    { v:"board", t:"電路", dark:1, s:id=> '<rect width="1600" height="900" fill="#0a1015"/><g fill="none" stroke="#2f8f86" stroke-width="2.5" opacity=".75">' + rep(26, i=>{ const y = 20 + i*35, x = 500 + rnd(i,1)*800, d = (rnd(i,2) > .5 ? 1 : -1)*(30 + rnd(i,3)*70), e = x + Math.abs(d) + 60 + rnd(i,4)*340; return '<path d="M0 ' + y + 'H' + x.toFixed(0) + 'l' + Math.abs(d).toFixed(0) + ' ' + d.toFixed(0) + 'H' + e.toFixed(0) + '"/><circle cx="' + (e+7).toFixed(0) + '" cy="' + (y+d).toFixed(0) + '" r="7"/>'; }) + '</g>' }
  ],
  plain:[
    { v:"", t:"圓", s:id=> '<rect width="1600" height="900" fill="#f4f2ed"/><circle cx="1180" cy="560" r="250" fill="#e6dfd2"/><path d="M0 690H1600" stroke="#cfc9bc" stroke-width="2"/><rect y="691" width="1600" height="209" fill="#efece5"/>' },
    { v:"dune", t:"沙丘", s:id=> '<rect width="1600" height="900" fill="#f1ede5"/><path d="M0 560Q480 400 900 540T1600 470V900H0Z" fill="#e7e0d3"/><path d="M0 680Q420 720 800 620T1600 660V900H0Z" fill="#ddd4c3"/><path d="M0 800Q600 690 1100 780T1600 760V900H0Z" fill="#d2c7b3"/>' },
    { v:"leaf", t:"淺綠", s:id=> '<rect width="1600" height="900" fill="#e9ede4"/><path d="M1600 900H1080Q1090 560 1600 430Z" fill="#d5ddcc"/><path d="M1600 900H1290Q1300 700 1600 610Z" fill="#c3cfb8"/>' },
    { v:"ink", t:"墨色", dark:1, s:id=> '<rect width="1600" height="900" fill="#2b2a28"/><circle cx="1180" cy="430" r="210" fill="#3b3936"/><path d="M0 690H1600" stroke="#55524c" stroke-width="2"/>' }
  ]
};
const wallNow = st=> st === "basic" ? DB.settings.hill || "" : (DB.settings.walls || {})[st] || "";
const sceneOf = (st, v)=> (SCENES[st] || []).find(x=> x.v === v) || (SCENES[st] || [])[0];
let sceneSeq = 0;
const sceneSvg = x=> scene(x.s("sc" + (++sceneSeq)));      /* 每次用不同代號，同一頁有好幾張也不會混在一起 */

/* ── 圖示 ─────────────────────────────────────────
   {1}{2}{3} 是三種底色，{w} 是白底，{k} 是線。每款換成自己的顏色。 */
const ART_INK = {
  girl: { 1:"#f9bccb", 2:"#ffe7ae", 3:"#c5e6d4", w:"#fffdfb", k:"#8a4a60", sw:2.2, join:"round" },
  tech: { 1:"#143f3e", 2:"#1b2b34", 3:"#3fd0bb", w:"#0d171c", k:"#6fe3d3", sw:1.7, join:"miter" },
  plain:{ 1:"#fff", 2:"#fff", 3:"#23221f", w:"#fff", k:"#23221f", sw:1.9, join:"round" }
};
const ART = {
  card:'<rect x="5" y="10" width="38" height="28" rx="4" fill="{w}"/><rect x="10" y="16" width="13" height="16" rx="3" fill="{1}"/><circle cx="16.500" cy="22" r="3" fill="{2}"/><path d="M11.500 31.500c1-4 9-4 10 0M28 19h10M28 25h10M28 31h6"/>',
  plane:'<path d="M5 23 43 7 32 40 22 29Z" fill="{1}"/><path d="M43 7 22 29v11l5-6" fill="{2}"/>',
  doll:'<rect x="6" y="5" width="36" height="38" rx="4" fill="{w}"/><path d="M18 6v36M30 6v36M7 18h34M7 30h34" opacity=".28"/><circle cx="24" cy="14" r="5" fill="{1}"/><path d="M20 21h8l1 11h-10ZM20 32l-2 9M28 32l2 9M20 22l-7 7M28 22l7-7" fill="{2}"/>',
  folder:'<path d="M5 13q0-3 3-3h9l4 5h19q3 0 3 3v18q0 3-3 3H8q-3 0-3-3Z" fill="{2}"/><path d="M5 21h38" /><path d="M16 29h16"/>',
  coins:'<rect x="7" y="6" width="26" height="36" rx="3" fill="{w}"/><path d="M13 14h14M13 20h14M13 26h8"/><circle cx="33" cy="33" r="9.500" fill="{2}"/><circle cx="33" cy="33" r="5"/>',
  calendar:'<rect x="6" y="9" width="36" height="33" rx="4" fill="{w}"/><path d="M6 19V13q0-4 4-4h28q4 0 4 4v6Z" fill="{1}"/><path d="M15 5v8M33 5v8"/><path d="M24 37c-6-4-7-7-5.500-9.500 1.500-2 4-1.500 5.500.500 1.500-2 4-2.500 5.500-.500C31 30 30 33 24 37Z" fill="{2}"/>',
  frame:'<rect x="5" y="8" width="38" height="32" rx="4" fill="{1}"/><rect x="10" y="13" width="28" height="22" rx="1.500" fill="{w}"/><circle cx="31" cy="19" r="2.600" fill="{2}"/><path d="M10 33l8-10 6 7 4-4 10 9H10Z" fill="{3}"/>',
  letter:'<path d="M9 6h20l8 8v28H9Z" fill="{w}"/><path d="M29 6v8h8M15 21h15M15 27h15M15 33h8"/><path d="M41 21 30 35l-4.500 2 1-5L37 18Z" fill="{2}"/>',
  book:'<path d="M9 8q0-3 3-3h27v33H12q-3 0-3 3Z" fill="{1}"/><path d="M9 41q0-3 3-3h27v5H12q-3 0-3-2Z" fill="{w}"/><path d="M20 17q0-4 4.500-4t4.500 4q0 3-4.500 5v3M24.500 30v.2"/>',
  paint:'<path d="M24 6C12 6 5 14 5 24s8 18 17 18c4 0 5-3 4-6s1-5 5-5h5c5 0 7-4 7-8C43 13 35 6 24 6Z" fill="{w}"/><circle cx="15" cy="21" r="3" fill="{1}"/><circle cx="22" cy="14" r="3" fill="{2}"/><circle cx="32" cy="15" r="3" fill="{3}"/><circle cx="16" cy="31" r="3" fill="{3}"/>',
  gift:'<rect x="8" y="20" width="32" height="22" rx="2" fill="{w}"/><rect x="5" y="14" width="38" height="8" rx="2" fill="{1}"/><path d="M21 14h6v28h-6Z" fill="{2}"/><path d="M24 14C14 14 12 5 18 5s6 9 6 9 0-9 6-9 4 9-6 9Z" fill="{1}"/>',
  heart:'<path d="M24 41C6 29 4 20 8 13s13-6 16 2c3-8 12-9 16-2s2 16-16 28Z" fill="{1}"/>',
  star:'<path d="M24 5l5.700 12.500 13.300 1.700-9.800 9.200 2.500 13.600L24 35.300 12.300 42l2.500-13.600L5 19.200l13.300-1.700Z" fill="{2}"/>',
  cloud:'<path d="M14 37a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1-1 20Z" fill="{w}"/>',
  moon:'<path d="M29 6a18 18 0 1 0 13 25A15 15 0 0 1 29 6Z" fill="{2}"/><path d="M37 9v6M34 12h6"/>',
  tulip:'<path d="M24 26v17M24 40c-9 0-12-5-12-9 7 0 12 3 12 9ZM24 40c9 0 12-5 12-9-7 0-12 3-12 9Z" fill="{3}"/><path d="M14 7l5 5 5-7 5 7 5-5v9c0 14-20 14-20 0Z" fill="{1}"/>',
  cat:'<path d="M8 7l9 7h14l9-7v19c0 10-7 15-16 15S8 36 8 26Z" fill="{2}"/><path d="M17 23v3M31 23v3M20 32c1.500 2 3 2 4 0 1 2 2.500 2 4 0M4 27l6 1M44 27l-6 1"/>'
};
const artCache = {};
function artSrc(name, st){
  st = st || styleNow();
  const p = ART_INK[st]; if(!p || !ART[name]) return PIX_ART[name];
  const key = st + name;
  return artCache[key] = artCache[key] || "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" fill="none" stroke="' + p.k + '" stroke-width="' + p.sw + '" stroke-linecap="round" stroke-linejoin="' + p.join + '">' + ART[name].replace(/\{(\w)\}/g, (_,c)=> p[c]) + '</svg>');
}

/* ── 套用 ───────────────────────────────────────── */
function applyStyle(){
  const st = styleNow();
  document.documentElement.dataset.style = st;
  document.querySelectorAll("[data-style-sheet]").forEach(n=>{ n.media = n.dataset.styleSheet === st ? "all" : "not all"; });
}
function setStyle(v){
  DB.settings.style = v; saveDB(); applyStyle(); applyWallpaper(); renderHome(); renderTasks();
  if(winState !== "min"){ setWinState(winState); renderStage(); }
}
/* 小小的預覽：桌布＋一個迷你視窗 */
function stylePreview(st){
  const p = el("span","sty-pv sty-" + st);
  if(st === "basic") p.appendChild(el("span","pv")); else { const s = el("span","sc"); s.innerHTML = sceneSvg(SCENES[st][0]); p.appendChild(s); }
  const ic = el("span","ics"); ["card","plane","folder"].forEach(n=>{ const i = el("img"); i.src = artSrc(n, st); i.alt = ""; ic.appendChild(i); }); p.appendChild(ic);
  const w = el("span","mw"); w.appendChild(el("i")); w.appendChild(el("b")); w.appendChild(el("b")); w.appendChild(el("u")); p.appendChild(w);
  return p;
}
function stylePicker(done){
  const g = el("div","look-styles");
  STYLES.forEach(s=>{
    const on = styleNow() === s.v, b = el("button","look-style" + (on ? " on" : "")); b.setAttribute("aria-pressed", on ? "true" : "false");
    b.appendChild(stylePreview(s.v)); b.appendChild(el("b", null, s.t)); b.appendChild(el("small", null, s.d));
    b.onclick = ()=>{ setStyle(s.v); if(done){ const n = stylePicker(done); g.replaceWith(n); const f = n.querySelector(".on"); if(f) f.focus(); } }; g.appendChild(b);
  });
  return g;
}

/* ── 只存在這個瀏覽器 ───────────────────────────── */
const LOCAL_TEXT = [
  "你放的角色、圖片和委託，只存在這個瀏覽器裡，不會上傳，別人看不到。",
  "換手機、換電腦或換瀏覽器，都要用備份檔搬過去，不會自動同步。",
  "清除瀏覽器資料就會不見，無痕視窗關掉也會不見，沒有人能幫你救回來。"
];
function localNote(){
  const n = el("div","local-note"); n.appendChild(el("b", null, "資料只存在這個瀏覽器"));
  const u = el("ul"); LOCAL_TEXT.forEach(t=> u.appendChild(el("li", null, t))); n.appendChild(u);
  n.appendChild(el("div", null, "記得常按「開始 → 匯出備份」。")); return n;
}
function welcome(){
  if(DB.settings.welcomed) return;
  const b = el("div","hello");
  b.appendChild(localNote());
  b.appendChild(el("h3", null, "先挑一個喜歡的樣子")); b.appendChild(stylePicker(true));
  b.appendChild(el("div","hint","之後在「換外觀」隨時可以換，資料不會動。教程也可以從「開始」再看。"));
  openPop("歡迎使用委託小桌面", b, [["先自己逛", false, null], ["跟小貓走一次（約 4 分鐘）", true, ()=> setTimeout(startTour, 0)]], ()=>{
    DB.settings.welcomed = todayStr(); saveDB(); renderLocal();
    if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});      /* 請瀏覽器不要自動清掉 */
  });
}
/* 右下角一直看得到。兩個禮拜沒備份就改成提醒 */
function renderLocal(){
  const n = $("#local"), from = DB.settings.lastBackup || DB.settings.welcomed;
  const has = (DB.commissions||[]).length || (DB.gallery||[]).length || (DB.finished||[]).length || (DB.boards||[]).length;
  const late = !!(has && from && (new Date(todayStr()) - new Date(from))/864e5 >= 14);
  n.textContent = late ? "該備份了" : innerWidth < 700 ? "只存本機" : "只存在這個瀏覽器";
  n.classList.toggle("late", late);
}

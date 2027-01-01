/* ============================================================
   視窗大小
   1. 瀏覽器縮放時，視窗照比例跟著變，裡面的字和按鈕也一起縮。
   2. 拖視窗的邊或角可以自己調大小（電腦）。
   3. 標題列的 □：選小、中、放滿、專心，還有裡面的字要多大。
   視窗的位置存成桌面的比例（0～1），換螢幕也不會跑出去。
   ============================================================ */
const WIN_PHONE = matchMedia("(max-width:600px), (max-width:1023px) and (pointer:coarse)");
const WIN_TEXT = [[.88,"小"],[1,"標準"],[1.14,"大"]];
let winFocus = false;
const winRoom = ()=>({ w:$("#desktop").clientWidth, h:$("#desktop").clientHeight });
/* 預設的位置：置中，旁邊留一點桌面。k 是縮小的程度 */
function winDefault(k){
  const d = winRoom(), w = Math.min(1320, d.w - Math.min(110, d.w*.06))*(k || 1), h = Math.min(860, d.h - Math.min(44, d.h*.06))*(k || 1);
  return { x:(d.w - w)/2, y:(d.h - h)/2, w, h };
}
/* 比例 → 這次的像素 */
function winFit(){
  const d = winRoom(), f = DB.settings.winRect, s = DB.settings.winSize;
  if(!f) return winDefault(s === "s" ? .72 : 1);
  const w = Math.min(d.w, Math.max(Math.min(420, d.w), f.w*d.w)), h = Math.min(d.h, Math.max(Math.min(300, d.h), f.h*d.h));
  return { w, h, x:Math.max(90 - w, Math.min(d.w - 70, f.x*d.w)), y:Math.max(0, Math.min(d.h - 30, f.y*d.h)) };
}
function winKeep(){ const d = winRoom(); DB.settings.winRect = { x:winBox.x/d.w, y:winBox.y/d.h, w:winBox.w/d.w, h:winBox.h/d.h }; saveDB(); }
function winPut(){ const s = $("#mainwin").style; ["left","top","width","height"].forEach((k,i)=>{ s[k] = Math.round([winBox.x,winBox.y,winBox.w,winBox.h][i]) + "px"; }); s.right = s.bottom = "auto"; winZoom(); }
/* 裡面的內容：視窗比 980×600 小就跟著縮，最小縮到七成，再小字會看不清楚 */
function winZoom(){
  const w = $("#mainwin"); if(winState === "min") return;
  const fit = WIN_PHONE.matches ? 1 : Math.max(.7, Math.min(1, w.clientWidth/980, w.clientHeight/600)), z = Math.round(fit*(DB.settings.winText || 1)*100)/100;
  $("#winbody").style.zoom = z === 1 ? "" : z;
}
/* 在縮放過的內容裡，把畫面上的像素換回原本的 */
const winScale = ()=> parseFloat(paneEl(paneNow).querySelector(".window-body").style.zoom) || 1;

function winFocusSet(on){
  if(winFocus === on) return; winFocus = on; document.body.classList.toggle("win-focus", on);
}
function winPick(k){
  closeWinMenu();
  winFocusSet(k === "focus");
  if(k === "s" || k === "m"){ DB.settings.winRect = null; DB.settings.winSize = k; }
  saveDB(); setWinState(k === "s" || k === "m" ? "win" : "max");
  if(k === "focus") toast(WIN_PHONE.matches ? "下面那排收起來了，按 □ 可以換回來" : "下面那排收起來了，按 Esc 換回來");
}
function closeWinMenu(){ const m = $("#winmenu"); if(m){ m.remove(); $("#winMax").setAttribute("aria-expanded","false"); } }
function openWinMenu(){
  if($("#winmenu")){ closeWinMenu(); return; }
  closeMenus();
  const m = el("div"); m.id = "winmenu"; m.setAttribute("role","dialog"); m.setAttribute("aria-label","視窗大小");
  const now = winFocus ? "focus" : winState === "max" ? "max" : DB.settings.winRect ? "" : DB.settings.winSize === "s" ? "s" : "m";
  m.appendChild(el("b", null, "視窗大小")); const g = el("div","wm-sizes");
  const pics = { s:[13,8,22,14], m:[7,4,34,22], max:[2,2,44,26], focus:[0,0,48,34] };
  [["s","小"],["m","中"],["max","放滿"],["focus","專心"]].filter(([k])=> !(WIN_PHONE.matches || sideOn()) || k === "max" || k === "focus").forEach(([k,t])=>{
    const b = el("button", now === k ? "on" : ""), p = pics[k]; b.setAttribute("aria-pressed", now === k ? "true" : "false");
    b.innerHTML = '<svg viewBox="0 0 48 34" aria-hidden="true"><rect class="sc" width="48" height="34" rx="4"/>' + (k === "focus" ? "" : '<rect class="tb" y="30" width="48" height="4"/>') + '<rect class="wn" x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" rx="3"/></svg>';
    b.appendChild(el("span", null, t)); b.title = { s:"小視窗，看得到桌面", m:"平常的大小", max:"放滿整個桌面", focus:"連下面那排也收起來，地方最大" }[k]; b.onclick = ()=> winPick(k); g.appendChild(b);
  }); m.appendChild(g);
  m.appendChild(el("b", null, "裡面的字")); const t = el("div","wm-text");
  WIN_TEXT.forEach(([v,n])=>{ const on = (DB.settings.winText || 1) === v, b = el("button", on ? "on" : "", n); b.setAttribute("aria-pressed", on ? "true" : "false"); b.onclick = ()=>{ DB.settings.winText = v; saveDB(); winZoom(); if(sideOn()) sideSize(); closeWinMenu(); openWinMenu(); }; t.appendChild(b); }); m.appendChild(t);
  if(sideOn()) m.appendChild(el("p", null, "拖兩個視窗中間，可以調左右的寬度")); else if(!WIN_PHONE.matches) m.appendChild(el("p", null, "也可以直接拖視窗的邊"));
  m.onclick = e=> e.stopPropagation();
  document.body.appendChild(m);
  const r = $("#winMax").getBoundingClientRect(); m.style.top = r.bottom + 8 + "px"; m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth + 20)) + "px";
  $("#winMax").setAttribute("aria-expanded","true"); (m.querySelector(".on") || m.querySelector("button")).focus({ preventScroll:true });
}
/* 視窗的邊和角 */
function winEdges(){
  ["n","s","w","e","nw","ne","sw","se"].forEach(k=>{
    const h = el("i","wedge we-" + k); h.setAttribute("aria-hidden","true"); $("#mainwin").appendChild(h);
    h.onpointerdown = e=>{
      if(winState !== "win") return; e.preventDefault(); e.stopPropagation(); h.setPointerCapture(e.pointerId);
      const o = Object.assign({}, winBox), x0 = e.clientX, y0 = e.clientY, d = winRoom(), mw = Math.min(420, d.w), mh = Math.min(300, d.h);
      h.onpointermove = v=>{
        const dx = v.clientX - x0, dy = v.clientY - y0;
        if(k.includes("e")) winBox.w = Math.max(mw, Math.min(d.w - o.x, o.w + dx));
        if(k.includes("s")) winBox.h = Math.max(mh, Math.min(d.h - o.y, o.h + dy));
        if(k.includes("w")){ winBox.x = Math.max(0, Math.min(o.x + o.w - mw, o.x + dx)); winBox.w = o.x + o.w - winBox.x; }
        if(k.startsWith("n")){ winBox.y = Math.max(0, Math.min(o.y + o.h - mh, o.y + dy)); winBox.h = o.y + o.h - winBox.y; }
        winPut();
      };
      h.onpointerup = h.onpointercancel = ()=>{ h.onpointermove = h.onpointerup = h.onpointercancel = null; winKeep(); };
    };
  });
}
function winBoot(){
  winEdges();
  $("#winMax").setAttribute("aria-haspopup","dialog");
  $("#winMax").onclick = e=>{ e.stopPropagation(); openWinMenu(); };
  document.addEventListener("click", closeWinMenu);
  document.addEventListener("keydown", e=>{
    if(e.key !== "Escape") return;
    if($("#winmenu")){ closeWinMenu(); $("#winMax").focus(); return; }
    if(winFocus && winState !== "min" && $("#scrim").dataset.on !== "1" && !document.querySelector(".pop, #artwin, #tour")){ winFocusSet(false); setWinState("max"); }
  }, true);
  window.addEventListener("resize", closeWinMenu);
}

/* ============================================================
   換外觀
   換桌布、換每個功能的桌面圖示。可以挑內建的，也可以放自己的圖。
   風格在 風格.js。桌布存在 DB.settings.wallpaper（自己的圖）和 DB.settings.hill（內建的）。
   圖示存在 DB.settings.icons[功能]："pix:名字" 是內建，其他是圖片。
   ============================================================ */
const HILLS = [ {v:"", t:"白天"}, {v:"dusk", t:"傍晚"}, {v:"night", t:"晚上"}, {v:"snow", t:"雪天"}, {v:"teal", t:"素色"} ];
let iconFor = "";

function iconSrc(id){
  const t = TABS.find(x=> x.id === id), v = (DB.settings.icons || {})[id];
  return !v ? artSrc(t.icon) : v.startsWith("pix:") ? artSrc(v.slice(4)) || artSrc(t.icon) : v;
}
function iconArt(id){
  const s = iconSrc(id), own = s.startsWith("blob:") || s.startsWith("data:image/webp");
  return '<img class="pix' + (own ? " own" : "") + '" alt="" draggable="false" src="' + esc(s) + '">';
}
function setIcon(id, v){
  const o = DB.settings.icons = DB.settings.icons || {};
  if(v) o[id] = v; else delete o[id];
  saveDB(); renderHome(); renderTasks(); if(tab === "look" && winState !== "min") renderStage();
}
function setHill(v){
  const st = styleNow();
  if(st === "basic") DB.settings.hill = v; else (DB.settings.walls = DB.settings.walls || {})[st] = v;
  DB.settings.wallpaper = null; saveDB(); applyWallpaper(); renderStage(); }

function lookBody(){
  const w = el("div","look scroller");
  w.appendChild(el("h3", null, "風格")); w.appendChild(stylePicker());
  w.appendChild(el("h3", null, "桌布"));
  const g = el("div","look-walls"), cur = DB.settings.wallpaper;
  const wall = (on, name, make, fn)=>{
    const b = el("button","look-wall" + (on ? " on" : "")), p = el("span","pv"); make(p);
    b.setAttribute("aria-pressed", on ? "true" : "false"); b.appendChild(p); b.appendChild(el("b", null, name)); b.onclick = fn; g.appendChild(b);
  };
  const st = styleNow();
  if(st === "basic") HILLS.forEach(h=> wall(!cur && wallNow(st) === h.v, h.t, p=>{ p.dataset.hill = h.v; }, ()=> setHill(h.v)));
  else SCENES[st].forEach(x=> wall(!cur && sceneOf(st, wallNow(st)) === x, x.t, p=>{ p.classList.add("sc"); p.innerHTML = sceneSvg(x); }, ()=> setHill(x.v)));
  wallList().forEach(x=> wall(cur === x.src, x.name, p=>{ p.style.backgroundImage = "url('" + x.src + "')"; }, ()=> setWallpaper(x.src)));
  if(cur && !wallList().some(x=> x.src === cur)) wall(true, "我的圖片", p=>{ p.style.backgroundImage = "url('" + cur + "')"; }, ()=>{});
  wall(false, "放自己的圖", p=>{ p.textContent = "＋"; }, ()=> $("#wallFile").click());
  w.appendChild(g);

  w.appendChild(el("h3", null, "開場動畫"));
  const io = el("div","look-set");
  [["每次打開都播", false],["不要播", true]].forEach(([t,v])=>{ const b = el("button","tpl" + (!!DB.settings.introOff === v ? " on" : ""), t); b.setAttribute("aria-pressed", !!DB.settings.introOff === v); b.onclick = ()=>{ DB.settings.introOff = v; saveDB(); renderStage(); }; io.appendChild(b); });
  const ib = el("button","mini","▶ 現在看一次"); ib.onclick = ()=> playIntro(null, true); io.appendChild(ib); w.appendChild(io);
  w.appendChild(el("h3", null, "桌面圖示"));
  w.appendChild(el("div","hint","點一個圖示來換。"));
  const ig = el("div","look-icons");
  TABS.forEach(t=>{
    const b = el("button","look-icon" + (iconFor === t.id ? " on" : "")); b.setAttribute("aria-pressed", iconFor === t.id ? "true" : "false");
    b.innerHTML = iconArt(t.id); b.appendChild(el("span", null, t.zh));
    b.onclick = ()=>{ iconFor = iconFor === t.id ? "" : t.id; renderStage(); const n = document.querySelector(".look-pick"); if(n) n.scrollIntoView({ block:"nearest" }); };
    ig.appendChild(b);
  });
  w.appendChild(ig);
  const t = TABS.find(x=> x.id === iconFor);
  if(t){
    const p = el("div","look-pick"); p.appendChild(el("b", null, "「" + t.zh + "」換成"));
    const c = el("div","look-set");
    Object.keys(PIX_ART).forEach(n=>{ const b = el("button"); b.innerHTML = pixArt(n); b.setAttribute("aria-label", "圖示 " + n); b.onclick = ()=> setIcon(t.id, n === t.icon ? "" : "pix:" + n); c.appendChild(b); });
    p.appendChild(c);
    const r = el("div","brow"), up = el("button","mini solid","＋ 放自己的圖"), re = el("button","mini","換回原本的");
    up.onclick = ()=> $("#iconFile").click(); re.onclick = ()=> setIcon(t.id, ""); re.disabled = !(DB.settings.icons || {})[t.id];
    r.appendChild(up); r.appendChild(re); p.appendChild(r); w.appendChild(p);
  }
  const all = el("button","mini","外觀全部恢復原樣");
  all.onclick = ()=> ask("恢復原樣","要把桌布和圖示都換回來嗎？","會換回這一款原本的桌布和圖示，角色和委託都不會動。", ()=>{ DB.settings.icons = {}; DB.settings.adOff = false; iconFor = ""; setHill(""); renderHome(); renderTasks(); });
  w.appendChild(all);
  return w;
}
function addIconFile(file){ const id = iconFor; if(id) shrinkImage(file, 144, src=> setIcon(id, src)); }

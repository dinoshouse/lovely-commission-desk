/* ============================================================
   拉寬
   欄和欄中間那條線，按住左右拖就能調寬度，點兩下恢復原本。
   記在 DB.settings.split，下次打開還是同樣的寬度。
   調的是它「左邊那一欄」。手機版是上下排，這條線不會出現。
   ============================================================ */
function splitter(key, o){
  const s = el("div","split sp-" + key);
  s.setAttribute("role","separator"); s.setAttribute("aria-orientation","vertical");
  s.setAttribute("aria-label","調整欄寬"); s.tabIndex = 0;
  s.title = "左右拖可以調寬度，點兩下恢復";
  const mem = ()=> (DB.settings.split = DB.settings.split || {});
  const side = ()=> o.rev ? s.nextElementSibling : s.previousElementSibling;   /* rev：調右邊那一欄 */
  const dir = o.rev ? -1 : 1;
  const set = v=>{
    v = Math.round(Math.max(o.min, Math.min(o.max, v)));
    const p = side(); if(!p) return v;
    p.classList.add("sided");
    p.classList.toggle("slim", v < 110);           /* 很窄時角色清單只留頭像 */
    p.style.setProperty("--side", v + "px");
    return v;
  };
  const save = v=>{ mem()[key] = v; saveDB(); };
  s.onpointerdown = e=>{
    e.preventDefault(); s.setPointerCapture(e.pointerId); s.classList.add("on");
    const x0 = e.clientX, w0 = side().getBoundingClientRect().width/winScale();
    let v = w0;
    s.onpointermove = ev=>{ v = set(w0 + dir*(ev.clientX - x0)/winScale()); };
    s.onpointerup = s.onpointercancel = ()=>{
      s.onpointermove = s.onpointerup = s.onpointercancel = null;
      s.classList.remove("on"); if(v !== w0) save(v);
    };
  };
  s.ondblclick = ()=>{ set(o.def); delete mem()[key]; saveDB(); };
  s.onkeydown = e=>{
    const d = e.key === "ArrowLeft" ? -16 : e.key === "ArrowRight" ? 16 : 0; if(!d) return;
    e.preventDefault(); save(set(side().getBoundingClientRect().width/winScale() + dir*d));
  };
  /* 接進畫面之後才知道左邊是誰 */
  queueMicrotask(()=> set(mem()[key] || o.def));
  return s;
}

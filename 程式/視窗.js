/* ============================================================
   視窗
   標題列的三顆按鈕、拖曳視窗、開始選單、工作列、時鐘。
   一次只開一個功能；開過的會留在工作列上。
   這裡只管「作業系統外殼」，不碰資料。
   ============================================================ */

/* ── 桌布 ─────────────────────────────────────────── */
function wallList(){
  return (typeof WALL_FILES !== "undefined" && Array.isArray(WALL_FILES)) ? WALL_FILES : [];
}
function applyWallpaper(){
  const src = DB.settings && DB.settings.wallpaper;
  const d = $("#desktop");
  const st = styleNow(), sc = !src && st !== "basic" ? sceneOf(st, wallNow(st)) : null;
  document.body.dataset.hill = st === "basic" ? DB.settings.hill || "" : "";
  document.body.dataset.dark = src || (sc && sc.dark) ? "1" : "";
  $("#scene").innerHTML = sc ? sceneSvg(sc) : "";
  if(src){
    d.style.backgroundImage = "url('" + src + "')";
    document.body.classList.add("has-wall");
  }else{
    d.style.backgroundImage = "";
    document.body.classList.remove("has-wall");
  }
}
function setWallpaper(src){
  DB.settings.wallpaper = src || null;
  saveDB(); applyWallpaper(); if(tab === "look" && winState !== "min") renderStage();
  toast(src ? "桌布換好了" : "已換回原本的桌布");
}
function addWallpaperFile(file){
  shrinkImage(file, 1920, src=>{ setWallpaper(src); });
}

/* ── 最小化／最大化／關閉 ─────────────────────────── */
let winState = "min";          /* max | win | min（min＝看得到桌面） */
let winPref = "win";           /* 叫出來時用哪一種大小 */
let openApps = [];             /* 開過、還沒關掉的功能 */
let winBox = null;             /* 視窗化時的位置，記住上次拖到哪 */

function setWinState(s){
  if(s === "win" && window.innerWidth < 1024) s = "max";     /* 手機一律全螢幕 */
  winState = s;
  if(s !== "min") winPref = s;
  document.body.classList.toggle("on-home", s === "min");
  const w = $("#mainwin");
  w.dataset.state = s;
  if(s === "win"){
    const dw = $("#desktop").clientWidth, dh = $("#desktop").clientHeight;
    if(!winBox || winBox.w > dw || winBox.h > dh){
      const ww = Math.min(1320, dw - 110), hh = Math.min(860, dh - 44);
      winBox = { x:Math.round((dw-ww)/2), y:Math.round((dh-hh)/2), w:ww, h:hh };
    }
    Object.assign(w.style, {
      left:winBox.x+"px", top:winBox.y+"px",
      width:winBox.w+"px", height:winBox.h+"px",
      right:"auto", bottom:"auto"
    });
  }else{
    w.style.cssText = "";
  }
  renderTasks();
  if(s === "min") renderHome();
}
/* ✕：收回桌面，工作列也拿掉。東西都是邊做邊存，不用再問一次 */
function closeApp(){
  openApps = openApps.filter(id=> id !== tab);
  setWinState("min");
}

function dragWindow(e){
  if(winState !== "win") return;
  if(e.target.closest(".title-bar-controls,#winUndo")) return;
  e.preventDefault();
  const w = $("#mainwin"), bar = $("#titlebar");
  const sx = e.clientX - winBox.x, sy = e.clientY - winBox.y;
  const dw = $("#desktop").clientWidth, dh = $("#desktop").clientHeight;
  bar.setPointerCapture(e.pointerId);
  const move = ev=>{
    winBox.x = Math.max(-winBox.w + 90, Math.min(dw - 70, ev.clientX - sx));
    winBox.y = Math.max(0, Math.min(dh - 26, ev.clientY - sy));
    w.style.left = winBox.x+"px"; w.style.top = winBox.y+"px";
  };
  const up = ()=>{ bar.removeEventListener("pointermove",move); bar.removeEventListener("pointerup",up); };
  bar.addEventListener("pointermove", move);
  bar.addEventListener("pointerup", up);
}

/* ── 工作列 ───────────────────────────────────────── */
function renderTasks(){
  const box = $("#tasks"); box.innerHTML = "";
  openApps.forEach(id=>{
    const t = TABS.find(x=> x.id === id), on = id === tab && winState !== "min";
    const b = el("button","taskbtn");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.title = t.zh;
    b.innerHTML = iconArt(t.id) + "<span>" + esc(t.zh) + "</span>";
    b.onclick = ()=> on ? setWinState("min") : goTab(id);
    box.appendChild(b);
  });
}
function tickClock(){
  const d = new Date();
  $("#clock").textContent =
    String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
}

/* ── 選單 ─────────────────────────────────────────── */
function closeMenus(){
  $("#startmenu").hidden = true;
  $("#startBtn").setAttribute("aria-expanded","false");
}

/* 每一項：{mark, label, accel, run, disabled} 或 "---" 代表分隔線 */
function buildMenuItems(host, items){
  items.forEach(it=>{
    if(it === "---"){ host.appendChild(el("hr")); return; }
    const b = el("button");
    if(it.icon){
      const s = el("span"); s.innerHTML = it.tab ? iconArt(it.tab) : svg(it.icon); b.appendChild(s);
    }else{
      b.appendChild(el("span","mk", it.mark || ""));
    }
    b.appendChild(el("span","sp", it.label));
    if(it.accel) b.appendChild(el("span","acc", it.accel));
    if(it.disabled) b.disabled = true;
    else b.onclick = ()=>{ closeMenus(); it.run && it.run(); };
    host.appendChild(b);
  });
}

function renderStartMenu(){
  const box = $("#startItems"); box.innerHTML = "";
  const items = TABS.map(t=>({ tab:t.id, icon:t.icon, label:t.zh, run:()=> goTab(t.id) }));
  items.push("---",
    { icon:"download", label:"匯出備份…", accel:fmtBytes(dbBytes()), run:exportDB },
    { icon:"upload",   label:"匯入備份…", run:()=>$("#fileImport").click() },
    "---",
    { mark:"▶", label:"新手教程", run:()=> startTour() },
    { mark:"!", label:"注意事項", run:()=> openGuide("care") },
    { mark:"✓", label:"圖片保障", run:()=> openGuide("safe") });
  items.push({ mark:"©", label:"關於和版權", run:()=> openGuide("about") });
  buildMenuItems(box, items);
}

/* ── 啟動視窗外殼 ─────────────────────────────────── */
function bootShell(){
  $("#winUndo").children[0].onclick = ()=> undoGo(false); $("#winUndo").children[1].onclick = ()=> undoGo(true);
  $("#winMin").onclick   = ()=> setWinState("min");
  $("#winMax").onclick   = ()=> setWinState(winState === "max" ? "win" : "max");
  $("#winClose").onclick = closeApp;
  $("#homeBtn").onclick  = ()=> setWinState("min");
  window.addEventListener("resize", ()=>{ if(winState !== "min") setWinState(winPref); });
  $("#titlebar").addEventListener("pointerdown", dragWindow);
  $("#titlebar").addEventListener("dblclick", ()=> setWinState(winState === "max" ? "win" : "max"));

  applyStyle(); applyWallpaper();
  setWinState("min");                       /* 打開先看到桌面 */
  tickClock();
  setInterval(tickClock, 15000);
  $("#local").onclick = ()=> openGuide("backup"); renderLocal(); window.addEventListener("resize", renderLocal);

  $("#startBtn").onclick = e=>{
    e.stopPropagation();
    const open = !$("#startmenu").hidden;
    closeMenus();
    if(!open){
      renderStartMenu();
      $("#startmenu").hidden = false;
      $("#startBtn").setAttribute("aria-expanded","true");
    }
  };
  document.addEventListener("click", closeMenus);
  $("#startmenu").addEventListener("click", e=> e.stopPropagation());
}

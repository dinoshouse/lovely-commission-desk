/* ============================================================
   釘在旁邊
   開一個功能，按標題列的「📌 釘在旁邊」，那個視窗就移到右邊，左邊再開下一個。
   兩邊都能編輯（電腦才有）。

   做法：兩邊用同一份 DB，所以不會互相蓋掉。
   大部分程式只認得「現在這一個」功能（tab、#stage…），所以碰到哪一邊，
   就先把那一組換成那一邊的（paneSwap），再照平常的方式跑。
   一邊存檔後，另一邊會重畫（paneWatch）。
   ============================================================ */
const PANE_MIN = 420;
let paneNow = "main", paneT = 0, paneSeen = "", paneShown = false;
const paneKeep = { main:{ tab:"chars", wrap:null, out:null, undo:"" }, side:{ tab:"", wrap:null, out:null, undo:"" } };
const paneEl = k=> k === "side" ? $("#desktop > .sidewin") : $("#mainwin");
const paneTab = k=> k === paneNow ? tab : paneKeep[k].tab;
const sideTab = ()=>{ const t = ((DB && DB.settings.side) || {}).tab; return t && TABS.some(x=> x.id === t) ? t : ""; };
const sideRoomy = ()=> !WIN_PHONE.matches && $("#desktop").clientWidth >= 1000;
const sideOn = ()=> !!sideTab() && sideRoomy() && !tourOff;
function sideW(){ const d = $("#desktop").clientWidth; return Math.round(Math.max(PANE_MIN, Math.min(d - PANE_MIN - 60, d*(DB.settings.side.w || .47)))); }

/* 換成另一邊的那一組 */
function paneSwap(k){
  if(k === paneNow) return;
  paneKeep[paneNow] = { tab, wrap:_c2wrap, out:_out, undo:undoShown };
  const x = paneKeep[k]; paneNow = k; tab = k === "side" ? sideTab() || x.tab : x.tab; _c2wrap = x.wrap; _out = x.out; undoShown = x.undo;
  ["main","side"].forEach(n=>{ const w = paneEl(n); if(!w) return; const s = w.querySelector(".stage"); if(n === k) s.id = "stage"; else s.removeAttribute("id"); });
}
/* 使用者碰了這一邊。自用版會在這裡多做一點事，所以用 function */
function paneEnter(){ if(_c2wrap && _c2wrap.isConnected) c2Paint(); undoBtns(); }
function paneGo(k){
  if(k === paneNow) return;
  const f = document.activeElement, o = paneEl(paneNow); if(f && o && o.contains(f) && f.matches("input,textarea,select")) f.blur();   /* 先讓那一邊把字存好 */
  if(k === paneNow) return;
  paneSwap(k); paneEnter();
}
const paneLive = k=> k === "side" ? sideOn() : winState !== "min";
/* 重畫沒在用的那一邊，捲到哪裡留著 */
function paneRefresh(force){
  clearTimeout(paneT);
  const back = paneNow, k = back === "main" ? "side" : "main"; if(!sideOn() || !paneLive(k)) return;
  const sig = JSON.stringify(DB, (n,v)=> n === "split" || n === "side" || n === "winRect" ? undefined : v); if(!force && sig === paneSeen) return; paneSeen = sig;
  const w = paneEl(k), q = ".scroller, .flow-main, .msg-form", tops = [...w.querySelectorAll(q)].map(n=> n.scrollTop);
  paneSwap(k);
  try{ renderStage(); }catch(e){ console.error(e); }
  paneSwap(back); paneEnter();
  [...w.querySelectorAll(q)].forEach((n,i)=>{ n.scrollTop = tops[i] || 0; });
}
function paneWatch(){ if(!sideOn()) return; clearTimeout(paneT); paneT = setTimeout(()=> paneRefresh(), 400); }

/* 右邊那個視窗要不要出現、多寬。setWinState 每次都會先叫這支 */
function sidePlace(){
  const w = paneEl("side"); if(!w) return;
  let on = sideOn();
  if(on && winState !== "min" && paneTab("main") === sideTab()){ DB.settings.side.tab = ""; saveDB(); on = false; }      /* 同一個功能不開兩份 */
  if(!on && paneNow === "side") paneSwap("main");
  document.body.classList.toggle("pinned", on); w.hidden = !on; $("#winPin").hidden = !sideRoomy();
  if(on){
    sideSize(); w.querySelector(".title-bar-text").textContent = TABS.find(t=> t.id === sideTab()).zh;
    if(!paneShown){ paneShown = true; if(!openApps.includes(sideTab())) openApps.push(sideTab()); const b = paneNow; paneSwap("main"); paneKeep.side.undo = ""; paneRefresh(true); paneSwap(b); }
  }else if(paneShown){ paneShown = false; w.querySelector(".stage").innerHTML = ""; }
}
function sideSize(){
  document.body.style.setProperty("--pinw", sideW() + "px");
  const w = paneEl("side"), z = Math.round(Math.max(.7, Math.min(1, w.clientWidth/980, w.clientHeight/600))*(DB.settings.winText || 1)*100)/100;
  w.querySelector(".window-body").style.zoom = z === 1 ? "" : z;
}
/* 把左邊這個移到右邊。右邊本來有東西就對調 */
function sidePin(){
  paneGo("main"); const id = tab, old = sideOn() ? sideTab() : "";
  DB.settings.side = Object.assign({}, DB.settings.side, { tab:id }); paneShown = false;
  if(old){ tab = old; goLeft(old); }
  else{ setWinState("min"); toast("移到右邊了，左邊再開下一個"); }
  saveDB();
}
/* 右邊的收掉。stay：只是移回左邊，不是關掉 */
function sideClose(stay){
  const id = sideTab(); paneGo("main"); DB.settings.side.tab = ""; if(!stay) openApps = openApps.filter(x=> x !== id);
  saveDB(); if(stay){ goLeft(id); return; }
  setWinState(winState === "min" ? "min" : winPref);
}
function goLeft(id){
  tab = id; if(!openApps.includes(id)) openApps.push(id);
  setWinState(winPref); $("#winTitle").textContent = TABS.find(t=> t.id === id).zh; renderStage(); renderTasks();
}
function paneBoot(){
  const w = el("div","window sidewin"); w.id = "mainwin"; w.hidden = true; w.dataset.state = "side";      /* 樣式都寫在 #mainwin 上，所以用同一個名字；$("#mainwin") 拿到的是左邊 */
  w.innerHTML = '<div class="title-bar"><div class="title-bar-text"></div><div id="winUndo" hidden><button title="回到上一個動作（Ctrl＋Z）">↶ 復原</button><button title="把剛剛復原的拿回來（Ctrl＋Y）">↷ 重做</button></div><button id="winPin" class="side-back" title="把這個視窗移回左邊">← 放回左邊</button><div class="title-bar-controls"><button aria-label="Close" title="關閉"></button></div></div><div class="window-body"><div class="window tabpanel" role="tabpanel"><main class="stage"></main></div></div>';
  $("#mainwin").after(w);
  w.querySelector("#winUndo").children[0].onclick = ()=> undoGo(false); w.querySelector("#winUndo").children[1].onclick = ()=> undoGo(true);
  w.querySelector(".side-back").onclick = ()=> sideClose(true); w.querySelector('[aria-label="Close"]').onclick = ()=> sideClose(false);
  $("#winPin").onclick = sidePin;
  [["main",$("#mainwin")],["side",w]].forEach(([k,n])=> ["pointerdown","focusin"].forEach(t=> n.addEventListener(t, ()=>{ if(k === "main" || sideOn()) paneGo(k); }, true)));
  const g = el("i","pin-grip"); g.title = "拖這裡調左右的寬度"; w.after(g);
  g.onpointerdown = e=>{ e.preventDefault(); g.setPointerCapture(e.pointerId); const x0 = e.clientX, w0 = sideW();
    g.onpointermove = v=>{ DB.settings.side.w = (w0 + x0 - v.clientX)/$("#desktop").clientWidth; sideSize(); DB.settings.side.w = sideW()/$("#desktop").clientWidth; winZoom(); };
    g.onpointerup = g.onpointercancel = ()=>{ g.onpointermove = g.onpointerup = g.onpointercancel = null; saveDB(); }; };
}

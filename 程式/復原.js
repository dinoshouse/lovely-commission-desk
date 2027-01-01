/* ============================================================
   復原
   每個功能各記各的，只退自己那一頁的資料，不會動到別頁。
   構圖板另外有自己的一份（在 構圖板.js，每塊板子分開記）。
   只在這次打開網站時有效，不存檔；每頁最多 40 步。

   saveDB() 和 renderStage() 會自動來這裡記，新功能不用另外呼叫。
   新增一頁：在 UNDO_KEYS 寫它的資料放在 DB 的哪幾格。
   ============================================================ */
const UNDO_KEYS = {
  chars:["characters"], pics:["gallery"], orders:["commissions","finished"], ledger:["commissions"], cal:["plans","marks","commissions"],
  msg:["msgData","msgOut","msgBlocks","msgEdit","msgConfig"], flow:["flow","flowOwn","msgBlocks","msgEdit","msgConfig"]
};
/* 我要委託：走到第幾步、連到哪塊板子，不算一個動作 */
const UNDO_SKIP = ["step","jobId","boardId","put","boardType","skipBoard"];
const UNDO_STEPS = 40, UNDO_ROOM = 2e7;            /* UNDO_ROOM：一頁最多記多少字，圖片只記編號 */
const undoBook = {};
let undoShown = "", undoBusy = false;

function undoState(id){
  const o = {}; UNDO_KEYS[id].forEach(k=>{ if(DB[k] != null) o[k] = DB[k]; });
  if(o.flow){ o.flow = Object.assign({}, o.flow); UNDO_SKIP.forEach(k=> delete o.flow[k]); }
  picSettle(o); return picPack(o).text;
}
/* 做這個動作時人在哪裡，復原時帶回去看得到的地方 */
const undoAt = ()=>({ ci, cpage, leaf, tplId, tplChar, recMode, recPick, step:(DB.flow || {}).step });
const undoNow = ()=> UNDO_KEYS[tab] && undoShown === tab ? undoBook[tab] : null;

/* 有變就記一步。在同一格連續打字或拉滑桿，算同一步 */
function undoSnap(){
  const h = undoNow(); if(!h || undoBusy || tourOff) return;
  const now = undoState(tab); if(now === h.now) return;
  const a = document.activeElement, box = a && a.matches("input,textarea") && !/^(checkbox|radio|button)$/.test(a.type) ? a : null;
  if(!(box && box === h.box && Date.now() - h.t < 1500 && h.back.length)){
    h.back.push({ s:h.now, at:undoAt() });
    let room = h.back.reduce((n,x)=> n + x.s.length, 0);
    while(h.back.length > 1 && (h.back.length > UNDO_STEPS || room > UNDO_ROOM)) room -= h.back.shift().s.length;
  }
  h.box = box; h.t = Date.now(); h.now = now; h.next = []; undoBtns();
}
/* 換到這一頁：資料在別頁被改過，舊的步驟就對不上，重新開始記 */
function undoEnter(){
  if(undoShown === tab){ undoSnap(); return; }
  undoShown = tab; if(!UNDO_KEYS[tab]) return;
  const now = undoState(tab), h = undoBook[tab];
  if(!h || h.now !== now) undoBook[tab] = { now, back:[], next:[], t:0, box:null };
}
/* 畫面畫好後：畫的時候自動補上的預設值，不算使用者的動作 */
function undoReady(){ const h = undoNow(); if(h && !undoBusy) h.now = undoState(tab); undoBtns(); }
function undoForget(){ Object.keys(undoBook).forEach(k=> delete undoBook[k]); undoShown = paneKeep.main.undo = paneKeep.side.undo = ""; c2Hist.clear(); }

function undoGo(redo){
  const h = undoNow(); if(!h) return;
  undoSnap();
  const from = redo ? h.next : h.back, to = redo ? h.back : h.next, x = from.pop(); if(!x) return;
  to.push({ s:h.now, at:x.at });
  /* 編號換回圖片網址 */
  const url = new Map(); pics.forEach((p,u)=> url.set(PIC_MARK + p.id, u));
  const o = JSON.parse(x.s, (k,v)=> typeof v === "string" && url.has(v) ? url.get(v) : v), f = DB.flow || {};
  UNDO_KEYS[tab].forEach(k=>{ if(k in o) DB[k] = o[k]; else delete DB[k]; });
  if(DB.flow) UNDO_SKIP.forEach(k=>{ if(f[k] !== undefined) DB.flow[k] = f[k]; });
  h.now = x.s; h.box = null; undoBusy = true;
  const at = x.at; ci = Math.max(0, Math.min(at.ci, DB.characters.length - 1)); cpage = Math.floor(ci / PER); leaf = at.leaf; tplId = at.tplId; tplChar = at.tplChar; recMode = at.recMode; recPick = at.recPick;
  if(tab === "flow" && at.step != null) FL().step = at.step;
  /* 重畫，但不要跳回最上面 */
  const tops = [...document.querySelectorAll("#stage .scroller, #stage .flow-main")].map(n=> n.scrollTop);
  saveDB(); renderStage();
  document.querySelectorAll("#stage .scroller, #stage .flow-main").forEach((n,i)=>{ n.scrollTop = tops[i] || 0; });
  undoBusy = false; undoReady(); toast(redo ? "已重做" : "已復原");
}
/* 標題列的兩顆。構圖板用它自己的，所以那時候藏起來 */
function undoBtns(){
  const box = paneEl(paneNow).querySelector("#winUndo"), h = undoNow(); if(!box) return;
  box.hidden = !h || tab === "board" || !!(_c2wrap && _c2wrap.isConnected);
  if(h){ box.children[0].disabled = !h.back.length; box.children[1].disabled = !h.next.length; }
}
/* 清空：馬上清，按錯可以復原 */
function wipeBtn(label, fn){
  const b = el("button","mini wipe", label);
  b.onclick = ()=>{ fn(); saveDB(); renderStage(); toast("已清空，按錯可以按「↶ 復原」"); }; return b;
}
document.addEventListener("keydown", e=>{
  if(!(e.ctrlKey || e.metaKey) || e.altKey || (winState === "min" && paneNow === "main") || tourOff) return;
  const k = e.key.toLowerCase(); if(k !== "z" && k !== "y") return;
  /* 正在打字的時候，讓瀏覽器自己退字 */
  if(e.target.closest("textarea,select,input:not([type=range]):not([type=checkbox])") || document.querySelector(".pop,#artwin,#scrim[data-on='1']")) return;
  e.preventDefault(); const redo = k === "y" || e.shiftKey;
  if(_c2wrap && _c2wrap.isConnected) c2Undo(redo); else undoGo(redo);
});

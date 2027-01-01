/* ============================================================
   分頁
   每個功能的名字、圖示，以及打開它的邏輯。桌面圖示、工作列、開始選單都讀這一份。
   要加新功能：在 TABS 加一行、在 BODIES 加一行，再寫一個回傳畫面的函式。
   ============================================================ */

const TABS=[
  {id:"chars", icon:"card",   zh:"我的角色"},
  {id:"flow",  icon:"plane",  zh:"我要委託"},
  {id:"board", icon:"doll",   zh:"構圖板"},
  {id:"orders",icon:"folder", zh:"委託紀錄"},
  {id:"cal",   icon:"calendar",zh:"月曆"},
  {id:"ledger",icon:"coins",  zh:"記帳本"},
  {id:"pics",  icon:"frame",  zh:"參考圖"},
  {id:"msg",   icon:"letter", zh:"訊息範本"},
  {id:"guide", icon:"book",   zh:"使用說明書"},
  {id:"look",  icon:"paint",  zh:"換外觀"},
  {id:"pro",   icon:"gift",   zh:"完整版教學"}
];
let tab="chars";

/* 打開某個功能：換掉視窗裡的內容，視窗收著就叫出來 */
function goTab(id){ if(catOff) catOff();      /* 換到別的功能，小貓就先回去 */
 
  if(sideOn() && id === sideTab()){ paneGo("side"); renderStage(); return; }      /* 已經釘在右邊的，就用右邊那個 */
  paneGo("main");
  tab = id;
  if(!openApps.includes(id)) openApps.push(id);
  if(winState === "min") setWinState(winPref);
  $("#winTitle").textContent = TABS.find(t=> t.id === id).zh;
  renderStage(); renderTasks();
}

function vitrine(body){
  const v=el("div","vitrine"), b=el("div","vitrine-body");
  b.appendChild(body); v.appendChild(b);
  return v;
}
const BODIES = {
  chars:  ()=> charsBody(),
  orders: ()=> ordersBody(),
  cal:    ()=> calBody(),
  ledger: ()=> ledgerBody(),
  pics:   ()=> galleryBody(),
  msg:    ()=> messageBody(),
  flow:   ()=> flowBody(),
  board:  ()=> boardBody(),
  guide:  ()=> guideBody(),
  look:   ()=> lookBody(),
  pro:    ()=> proBody()
};
function renderStage(){
  undoEnter();
  const s=$("#stage");
  s.innerHTML="";
  const p=el("div","panel"); p.dataset.on="1";
  p.appendChild(vitrine((BODIES[tab] || BODIES.chars)()));
  s.appendChild(p);
  c2AfterRender();                          /* 構圖板要等進了畫面才知道多大 */
  undoReady();
}

/* ============================================================
   新手教程
   小貓帶路：畫面變暗，只亮要看的地方。
   TOUR 每一步：
     ch 章節、t 標題、x 說明、pre 先把畫面準備好、at 要亮的東西
     act  按了亮的地方就到下一步
     free 亮的地方可以自由操作（打字、上傳），按「下一步」才走
     都沒寫就只看不能按
   教程裡的「我要委託」是練習，結束後會把原本的內容放回去。角色會留下來。
   ============================================================ */
const tq  = s=> [...document.querySelectorAll(s)].filter(n=> n.offsetWidth);
const tqt = (s, t)=> tq(s).filter(n=> n.textContent.includes(t)).slice(0,1);
const tIcon = (...ids)=> ids.map(id=> tq(".home-icon")[TABS.findIndex(t=> t.id === id)]).filter(Boolean);
const tHome = ()=>{ closeMenus(); if(winState !== "min") setWinState("min"); };
const tOpen = id=>{ closeMenus(); if(tab !== id || winState === "min") goTab(id); };
const tChar = (lf, ed)=>{ tOpen("chars"); if(leaf !== lf || editing !== ed){ leaf = lf; editing = ed; renderStage(); } };
const tFlow = n=>{
  tOpen("flow"); const f = FL();
  if(n > 0 && !f.type) f.type = "half";
  if(n > 1){ if(!flowChars().length) f.chars = [DB.characters[Math.min(ci, DB.characters.length-1)].id]; if(flowMissing(1)) f.type = "half"; }
  if(f.step !== n || n === 4) flowGo(n); else renderStage();
};
const TOUR = [
  { ch:"認識桌面", t:"嗨，我是帶路的小貓！", x:"我會帶你走一次：放角色、做委託、看注意事項。\n亮起來的地方可以照著按，也可以一直按右下角的按鈕，只看不做。", pre:tHome, at:()=>[] },
  { ch:"認識桌面", t:"這三個放你的東西", x:"「我的角色」放設定和圖片。「參考圖」收喜歡的姿勢和衣服。「換外觀」換成你喜歡的樣子。", pre:tHome, at:()=> tIcon("chars","pics","look") },
  { ch:"認識桌面", t:"這三個用來跟畫師說話", x:"「我要委託」一步步做出訊息。「構圖板」用小人擺姿勢。「訊息範本」有問價錢、請畫師修改、道謝的句子。", pre:tHome, at:()=> tIcon("flow","board","msg") },
  { ch:"認識桌面", t:"這兩個幫你記", x:"「委託紀錄」放每一筆的內容、進度、成品。「記帳本」看這個月花多少。兩邊會自己同步。", pre:tHome, at:()=> tIcon("orders","ledger") },

  { ch:"放角色", t:"打開「我的角色」", x:"按一下這個圖示。", pre:tHome, at:()=> tIcon("chars"), act:true },
  { ch:"放角色", t:"新增一個角色", x:"按「＋ 新增角色」。這個角色會真的留下來，之後可以繼續用。\n不想現在加，就按「跳過這步」，用範例看就好。", pre:()=> tChar("look", editing), at:()=> tqt(".rail button","新增角色"), act:true },
  { ch:"放角色", t:"幫角色取名字", x:"直接在這裡打字。邊打邊存，沒有儲存鍵。", pre:()=> tChar("look", true), at:()=> tq("input.fin.big"), free:true },
  { ch:"放角色", t:"填外型", x:"用中文寫給自己看就好，例如「棕色中長髮」。沒想好可以空著。", pre:()=> tChar("look", true), at:()=> tq(".specs").slice(0,1), free:true },
  { ch:"放角色", t:"選顏色", x:"按「＋」加顏色。可以拖色塊、拉 RGB，或直接貼色碼。\n點色塊下面的色碼會複製。", pre:()=> tChar("look", true), at:()=> tq(".palette").slice(0,1) },
  { ch:"放角色", t:"圖片放這裡", x:"按「參考圖」這一頁。", pre:()=> tChar("look", true), at:()=> tqt(".leaves button","參考圖"), act:true },
  { ch:"放角色", t:"上傳圖片", x:"按「＋ 上傳圖片」選圖，可以一次選很多張。\n放好後按圖上的 ☆，就會變成角色的大圖。圖只存在你的瀏覽器裡，不會上傳。", pre:()=> tChar("ref", true), at:()=> tqt(".ref-bar button","上傳圖片"), free:true },
  { ch:"放角色", t:"給畫師看的設定", x:"「設定對照」放翻譯好的設定。選語言，一邊放外文，一邊放中文。之後做訊息會自動帶進去。", pre:()=> tChar("bi", true), at:()=> tqt(".leaves button","設定對照") },
  { ch:"放角色", t:"做成角色卡", x:"按「↓ 角色卡」，圖片、設定、色票會排成一張圖，看過再存。\n每張圖只調整大小，不裁切也不疊在一起。", pre:()=> tChar("look", true), at:()=> tqt(".folio-head button","角色卡") },
  { ch:"放角色", t:"編輯完按這裡", x:"按「完成編輯」。之後想改，同一個位置會變成「✎ 編輯」。", pre:()=> tChar(leaf, true), at:()=> tqt("#mainwin button","完成編輯"), act:true },

  { ch:"我要委託", t:"來做一次委託", x:"按「我要委託」。這裡是練習，不會真的送出去，選的東西也不會留下。", pre:tHome, at:()=> tIcon("flow"), act:true },
  { ch:"我要委託", t:"1 選類型", x:"選一種想畫的，例如「半身」。", pre:()=> tFlow(0), at:()=> innerWidth < 1024 ? tq(".flow-card").slice(0,4) : tq(".flow-grid"), act:true, only:".flow-card" },
  { ch:"我要委託", t:"2 選角色", x:"你放的角色都在這裡，點一下就選好。雙人互動要選兩個。", pre:()=> tFlow(1), at:()=> tq(".flow-grid"), free:true },
  { ch:"我要委託", t:"3 選衣服", x:"角色有存服裝，這裡就會出現。也可以自己寫，或交給畫師設計。", pre:()=> tFlow(2), at:()=> tq(".flow-main .flow-grid").slice(0,1), free:true },
  { ch:"我要委託", t:"4 選感覺", x:"點標題打開每一類，再點想要的氣氛。沒有想要的，就到「自己加的」新增。往下還有背景、預算、日期，都可以不填。", pre:()=> tFlow(3), at:()=> tq(".flow-folds").slice(0,1), free:true },
  { ch:"我要委託", t:"5 擺姿勢", x:"小人已經放好了，直接拖就能換位置，弄錯就按「↶ 復原」。\n不想排，按右下角「交給畫師，不排」就好。", pre:()=> tFlow(4), at:()=> tq(".c2-stage"), free:true },
  { ch:"我要委託", t:"6 訊息做好了", x:"先選畫師用的語言，訊息會跟著換。", pre:()=> tFlow(5), at:()=> tq(".flow-msg .tpl-list").slice(0,1), free:true },
  { ch:"我要委託", t:"複製，貼給畫師", x:"這一格是給畫師的，按「複製」就能貼過去。另一格是中文意思。\n想改字，直接在格子裡打就好。\n圖片要另外存、另外傳。", pre:()=> tFlow(5), at:()=> tq(".flow-msg .mini").filter(n=> n.textContent === "複製").slice(0,1) },
  { ch:"我要委託", t:"把需求做成一張圖", x:"按「預覽委託需求」，選好要放的角色參考圖，就會和設定、構圖排在同一張。看過沒問題再存、再傳。", pre:()=> tFlow(5), at:()=> tq(".flow-pv") },
  { ch:"我要委託", t:"存成一筆紀錄", x:"真的要委託時按這裡，就會存到「委託紀錄」，記帳本也會一起有。現在是練習，先不用按。", pre:()=> tFlow(5), at:()=> tqt(".flow-foot button","委託紀錄") },

  { ch:"注意事項", t:"最重要的一件事", x:"你的東西只存在這個瀏覽器。清除瀏覽器資料、換手機或電腦，就會看不到。", pre:tHome, at:()=> tq("#local") },
  { ch:"注意事項", t:"記得匯出備份", x:"左下角「開始」裡有「匯出備份」，建議每週一次。換裝置時用「匯入備份」搬過去。", pre:()=>{ tHome(); renderStartMenu(); $("#startmenu").hidden = false; }, at:()=> tq("#startItems button").filter(n=> /匯出備份|匯入備份/.test(n.textContent)) },
  { ch:"注意事項", t:"注意事項在這裡", x:"也在「開始」裡。下面的「圖片保障」說明這個工具怎麼對待畫師的圖。", pre:()=>{ tHome(); renderStartMenu(); $("#startmenu").hidden = false; }, at:()=> tq("#startItems button").filter(n=> /注意事項|圖片保障/.test(n.textContent)) },
  { ch:"注意事項", t:"忘記了就看說明書", x:"每顆按鈕是做什麼的都寫在裡面，也能從那裡再看一次教程。", pre:tHome, at:()=> tIcon("guide") },
  { ch:"完成", t:"走完了，你很棒！", x:"現在可以開始用了。祝你遇到喜歡的畫師！", pre:tHome, at:()=>[] }
];

let tourOff = null;
function startTour(){
  if(tourOff) tourOff();
  const keep = JSON.stringify({ f:DB.flow || null, b:DB.boards || null, id:DB.boardId || "", lang:DB.settings.lang || "" });
  const n = el("div"); n.id = "tour"; n.className = "in-" + styleNow();
  n.innerHTML = '<svg class="t-dim" aria-hidden="true"><path fill-rule="evenodd"/></svg><div class="t-rings"></div>';
  const box = el("div","t-box"); box.setAttribute("role","dialog"); box.setAttribute("aria-label","新手教程");
  const cat = el("div","t-cat"); cat.innerHTML = INTRO_CAT; const tx = el("div","t-tx"), ch = el("div","t-ch"), h = el("b"), p = el("p"); tx.setAttribute("aria-live","polite");
  tx.appendChild(ch); tx.appendChild(h); tx.appendChild(p); box.appendChild(cat); box.appendChild(tx);
  const bar = el("div","t-bar"); bar.appendChild(el("i")); box.appendChild(bar);
  const ft = el("div","t-ft"), skip = el("button","t-skip","結束教程"), back = el("button", null, "← 上一步"), next = el("button","t-go"); ft.appendChild(skip); ft.appendChild(el("span","gap")); ft.appendChild(back); ft.appendChild(next); box.appendChild(ft);
  n.appendChild(box); document.body.appendChild(n);
  const path = n.querySelector("path"), rings = n.querySelector(".t-rings");
  let i = -1, raf = 0, last = "";

  const go = k=>{
    i = Math.max(0, Math.min(TOUR.length-1, k)); const s = TOUR[i]; last = "";
    s.pre(); const t = s.at()[0]; if(t){ const low = innerWidth < 1024; t.style.scrollMarginTop = "110px"; t.scrollIntoView({ block:low ? "start" : "center", inline:"nearest" }); }      /* 手機把它捲到上面，下面才放得下說明 */
    const chs = [...new Set(TOUR.map(x=> x.ch))];
    ch.textContent = (chs.indexOf(s.ch)+1) + " / " + chs.length + "　" + s.ch; h.textContent = s.t; p.textContent = s.x;
    bar.firstChild.style.width = (i+1)/TOUR.length*100 + "%";
    back.hidden = !i; next.textContent = i === TOUR.length-1 ? "開始使用" : s.act ? "跳過這步 →" : "下一步 →"; skip.hidden = i === TOUR.length-1;
    n.classList.toggle("lock", !s.act && !s.free); next.focus({ preventScroll:true });
  };
  /* 畫面會重畫、會捲動，所以每一格都重新量位置 */
  const draw = ()=>{
    raf = requestAnimationFrame(draw);
    const W = innerWidth, H = innerHeight, rs = TOUR[i].at().map(e=>{ const r = e.getBoundingClientRect(), x = Math.max(3, r.left-6), y = Math.max(3, r.top-6); return { x, y, w:Math.min(W-3, r.right+6)-x, h:Math.min(H-3, r.bottom+6)-y }; }).filter(r=> r.w > 8 && r.h > 8);
    const key = W + "," + H + "," + box.offsetHeight + rs.map(r=> [r.x,r.y,r.w,r.h].map(Math.round)).join("|"); if(key === last) return; last = key;
    path.setAttribute("d", "M0 0H" + W + "V" + H + "H0Z" + rs.map(r=> "M" + r.x + " " + r.y + "h" + r.w + "v" + r.h + "h" + -r.w + "Z").join(""));
    rings.innerHTML = ""; rs.forEach(r=>{ const d = el("i"); d.style.cssText = "left:" + r.x + "px;top:" + r.y + "px;width:" + r.w + "px;height:" + r.h + "px"; rings.appendChild(d); });
    const bw = box.offsetWidth, bh = box.offsetHeight, g = 14, cl = (v,a,b)=> Math.max(a, Math.min(b, v));
    let x = (W-bw)/2, y = (H-bh)/2;
    if(rs.length){
      const a = { l:Math.min(...rs.map(r=> r.x)), t:Math.min(...rs.map(r=> r.y)), r:Math.max(...rs.map(r=> r.x+r.w)), b:Math.max(...rs.map(r=> r.y+r.h)) };
      const cx = cl((a.l+a.r-bw)/2, 10, W-bw-10), cy = cl((a.t+a.b-bh)/2, 10, H-bh-10);
      const c = [[cx, a.b+g], [a.r+g, cy], [cx, a.t-g-bh], [a.l-g-bw, cy]].filter(([x,y])=> x >= 8 && y >= 8 && x+bw <= W-8 && y+bh <= H-8);
      const o = ([x,y])=> rs.reduce((s,r)=> s + Math.max(0, Math.min(x+bw,r.x+r.w)-Math.max(x,r.x)) * Math.max(0, Math.min(y+bh,r.y+r.h)-Math.max(y,r.y)), 0);
      [x,y] = c[0] || [[10,10],[W-bw-10,10],[10,H-bh-10],[W-bw-10,H-bh-10]].sort((p,q)=> o(p)-o(q))[0];      /* 四邊都放不下，就挑蓋到最少的角落 */
    }
    box.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; box.style.visibility = "visible";
  };
  const hit = e=>{
    const s = TOUR[i]; if(!s.act || n.contains(e.target)) return;
    const t = s.at().find(x=> x.contains(e.target)); if(t && (!s.only || e.target.closest(s.only))){ const at = i; setTimeout(()=>{ if(tourOff && i === at) go(at+1); }, 60); }
  };
  const key = e=>{ if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); end(); } };
  const end = done=>{
    cancelAnimationFrame(raf); document.removeEventListener("click", hit, true); document.removeEventListener("keydown", key, true); n.remove(); tourOff = null;
    const k = JSON.parse(keep); DB.flow = k.f; if(k.b) DB.boards = k.b; else delete DB.boards; DB.boardId = k.id; DB.settings.lang = k.lang; _c2sel = ""; undoForget(); catReset();
    editing = false; DB.settings.toured = true; saveDB(); tHome();
    if(done !== true) toast("之後可以從「開始 → 新手教程」再看");
  };
  tourOff = ()=> end(true);
  document.addEventListener("click", hit, true); document.addEventListener("keydown", key, true);
  n.addEventListener("click", e=> e.stopPropagation());      /* 不然會把剛打開的開始選單關掉 */
  skip.onclick = ()=> end(); back.onclick = ()=> go(i-1); next.onclick = ()=> i === TOUR.length-1 ? end(true) : go(i+1);
  go(0); draw();
}

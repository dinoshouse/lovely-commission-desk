/* ============================================================
   委託記帳
   每筆委託一列，上面固定顯示本月支出與預算進度。
   金額可以填 P、韓元或台幣，會自動換算成台幣統計。
   ============================================================ */

const STATUS = ["洽談中","已送出","已付款","進行中","已完成"];
const PLATFORMS = ["CREPE","clibo","其他"];
/* 韓國報價常寫成「3.5」意思是 35,000，所以「萬」要是獨立選項，
   不然很容易少打一個零。預設就選萬P。 */
const CURRENCIES = [
  {v:"P10K",   t:"萬P"},
  {v:"P",      t:"P"},
  {v:"KRW10K", t:"萬원"},
  {v:"KRW",    t:"원"},
  {v:"JPY",    t:"日圓"},
  {v:"USD",    t:"美金"},
  {v:"CNY",    t:"人民幣"},
  {v:"TWD",    t:"台幣"}
];
const UNIT = { P10K:10000, KRW10K:10000, P:1, KRW:1, TWD:1 };
/* 匯率：d 是一開始的大概數字，使用者可以自己改 */
const RATES = [ {k:"krwToTwd", t:"韓元/P", d:.023}, {k:"jpyToTwd", t:"日圓", d:.21}, {k:"usdToTwd", t:"美金", d:32}, {k:"cnyToTwd", t:"人民幣", d:4.4} ];
const rateOf = k=> Number(DB.settings[k]) || RATES.find(r=> r.k === k).d;
const RATE_KEY = { JPY:"jpyToTwd", USD:"usdToTwd", CNY:"cnyToTwd" };
const LEDGER_PER = 7;
let ledPage = 0, ledMonth = null;   /* null = 看全部 */

/* 換算成台幣。P 和韓元用同一個匯率（1 萬 P ≈ 台幣 230）。 */
function toTwd(row){
  const amt = (Number(row.amount) || 0) * (UNIT[row.currency] || 1);
  if(row.currency === "TWD") return amt;
  return amt * rateOf(RATE_KEY[row.currency] || "krwToTwd");
}
function rowMonth(row){ return (row.orderDate || "").slice(0,7); }

function monthTotal(ym){
  return (DB.commissions || [])
    .filter(r=> rowMonth(r) === ym)
    .reduce((s,r)=> s + toTwd(r), 0);
}
function allMonths(){
  const set = {};
  (DB.commissions || []).forEach(r=>{ const m = rowMonth(r); if(m) set[m] = true; });
  return Object.keys(set).sort().reverse();
}

function addCommission(){
  (DB.commissions = DB.commissions || []).unshift({
    id: "x" + Date.now().toString(36),
    artist: "", account: "", platform: "CREPE", content: "",
    charIds: [], amount: "", currency: "P10K",
    orderDate: todayStr(), dueDate: "", status: "洽談中", reviewed: false, note: ""
  });
  ledPage = 0;
  saveDB(); renderStage();
}

/* 記帳和委託紀錄是同一筆資料，兩邊都用這個刪。成品圖會留著，只是不再連到它 */
function delCommission(r){
  ask("刪除委託","要刪掉這一筆嗎？",
    (r.artist || "（沒填畫師）") + "　" + (r.content || "") + "\n委託紀錄和記帳會一起刪掉，成品圖會留著。按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。",
    ()=>{
      const k = DB.commissions.indexOf(r); if(k >= 0) DB.commissions.splice(k,1);
      (DB.finished || []).forEach(w=>{ if(w.commissionId === r.id) w.commissionId = ""; });
      saveDB(); renderStage();
    });
}

function ledgerBody(){
  const wrap = el("div","ledger");

  /* ── 上方：預算進度 ── */
  const ym = thisMonth();
  const spent = monthTotal(ym);
  const budget = Number(DB.settings.monthlyBudget) || 3000;
  const pct = budget ? Math.min(100, spent / budget * 100) : 0;
  const over = spent > budget;

  const top = el("div","led-top");

  const bud = el("div","budget");
  const bh = el("div","budget-head");
  bh.appendChild(el("span","eyebrow", ym + " 本月支出"));
  bh.appendChild(el("div","gap"));
  bh.appendChild(el("span","big num", "NT$" + money(spent)));
  bh.appendChild(el("span","of num", " / " + money(budget)));
  bud.appendChild(bh);

  const track = el("div","budget-bar" + (over ? " over" : ""));
  const fill = el("i"); fill.style.width = pct + "%";
  track.appendChild(fill);
  bud.appendChild(track);

  const foot = el("div","budget-foot");
  if(over){
    foot.appendChild(el("span","warn", "⚠ 超出 NT$" + money(spent - budget)));
  }else{
    foot.appendChild(el("span", null, "還可以用 NT$" + money(budget - spent)));
  }
  foot.appendChild(el("div","gap"));
  foot.appendChild(el("span","hint",
    "其他固定 " + money(DB.settings.fixedGame || 0) + "，委託約 " +
    money(budget - (DB.settings.fixedGame || 0))));
  bud.appendChild(foot);
  top.appendChild(bud);

  /* 設定 */
  const set = el("div","led-set");
  const r1 = el("div","set-row");
  r1.appendChild(el("span","k","月預算"));
  r1.appendChild(inp(DB.settings.monthlyBudget, v=>{ DB.settings.monthlyBudget = Number(v)||0; },
    {type:"number", cls:"w70", live:refreshBudget}));
  r1.appendChild(el("span","k","其他固定"));
  r1.appendChild(inp(DB.settings.fixedGame, v=>{ DB.settings.fixedGame = Number(v)||0; },
    {type:"number", cls:"w70", live:refreshBudget}));
  set.appendChild(r1);
  const r2 = el("div","set-row rates");
  r2.appendChild(el("span","k","1 元換台幣"));
  RATES.forEach(r=>{
    const l = el("label"); l.appendChild(el("span","k", r.t));
    l.appendChild(inp(rateOf(r.k), v=>{ DB.settings[r.k] = Number(v)||0; }, {type:"number", cls:"w70", onChangeOnly:true, after:renderStage}));
    r2.appendChild(l);
  });
  set.appendChild(r2);
  set.appendChild(el("div","hint","匯率是大概值，請改成你看到的。韓國的 1.0 ＝ 1 萬。"));
  top.appendChild(set);

  /* 歷史月份 */
  const months = allMonths();
  if(months.length){
    const hist = el("div","led-hist");
    hist.appendChild(el("div","eyebrow","歷史月份"));
    const list = el("div","hist-list scroller");
    const allBtn = el("button","hist-row" + (ledMonth === null ? " on" : ""));
    allBtn.appendChild(el("span","m","全部"));
    allBtn.appendChild(el("span","v num",
      "NT$" + money((DB.commissions||[]).reduce((s,r)=> s + toTwd(r), 0))));
    allBtn.onclick = ()=>{ ledMonth = null; ledPage = 0; renderStage(); };
    list.appendChild(allBtn);
    months.forEach(m=>{
      const t = monthTotal(m);
      const b = el("button","hist-row" + (ledMonth === m ? " on" : "") + (t > budget ? " over" : ""));
      b.appendChild(el("span","m", m));
      b.appendChild(el("span","v num", "NT$" + money(t)));
      b.onclick = ()=>{ ledMonth = m; ledPage = 0; renderStage(); };
      list.appendChild(b);
    });
    hist.appendChild(list);
    top.appendChild(hist);
  }
  wrap.appendChild(top);

  /* ── 表格 ── */
  const rows = (DB.commissions || []).filter(r=> !ledMonth || rowMonth(r) === ledMonth);
  const total = Math.max(1, Math.ceil(rows.length / LEDGER_PER));
  if(ledPage >= total) ledPage = total - 1;

  const head = el("div","led-head");
  head.appendChild(el("span","eyebrow", (ledMonth || "全部") + " · " + rows.length + " 筆"));
  head.appendChild(el("div","gap"));
  const add = el("button", null, "＋ 新增一筆"); add.className = "mini";
  add.onclick = addCommission;
  head.appendChild(add);
  wrap.appendChild(head);

  const panel = el("div","led-table scroller");
  const t = el("table");
  const thead = el("thead");
  const hr = el("tr");
  ["畫師／帳號","平台","委託內容","角色","金額","台幣","下單日","付款期限","狀態","評價",""]
    .forEach(x=> hr.appendChild(el("th", null, x)));
  thead.appendChild(hr); t.appendChild(thead);

  const tb = el("tbody");
  if(!rows.length){
    const tr = el("tr");
    const td = el("td", null, "還沒有紀錄。按右上角「＋ 新增一筆」開始。");
    td.colSpan = 11; td.className = "empty";
    tr.appendChild(td); tb.appendChild(tr);
  }
  const COLNAMES = ["畫師","平台","內容","角色","金額","台幣","下單","期限","狀態","評價",""];
  rows.slice(ledPage*LEDGER_PER, ledPage*LEDGER_PER + LEDGER_PER).forEach(r=>{
    const tr = el("tr");
    tr.className = "st-" + STATUS.indexOf(r.status);

    const c1 = el("td");
    c1.appendChild(inp(r.artist, v=>{ r.artist = v; }, {placeholder:"畫師名", cls:"w100"}));
    c1.appendChild(inp(r.account, v=>{ r.account = v; }, {placeholder:"@帳號", cls:"w100 sub"}));
    tr.appendChild(c1);

    const c2 = el("td");
    c2.appendChild(sel(r.platform, PLATFORMS, v=>{ r.platform = v; }));
    tr.appendChild(c2);

    const c3 = el("td");
    c3.appendChild(inp(r.content, v=>{ r.content = v; }, {placeholder:"半身／全身…", cls:"wide"}));
    tr.appendChild(c3);

    const c4 = el("td");
    c4.appendChild(charPicker(r));
    tr.appendChild(c4);

    const twdCell = el("td","twd num", "NT$" + money(toTwd(r)));
    const recalc = ()=>{
      twdCell.textContent = "NT$" + money(toTwd(r));
      refreshBudget();
    };
    const c5 = el("td","amt");
    c5.appendChild(inp(r.amount, v=>{ r.amount = v; },
      {type:"number", cls:"w70", live:recalc, title:"韓國報價的「3.5」＝ 35,000，選萬P就直接填 3.5"}));
    c5.appendChild(sel(r.currency, CURRENCIES, v=>{ r.currency = v; }, {after:recalc}));
    tr.appendChild(c5);
    tr.appendChild(twdCell);

    const c7 = el("td");
    c7.appendChild(inp(r.orderDate, v=>{ r.orderDate = v; },
      {type:"date", onChangeOnly:true, after:renderStage}));
    tr.appendChild(c7);

    const c8 = el("td");
    const due = inp(r.dueDate, v=>{ r.dueDate = v; }, {type:"date"});
    if(r.dueDate && r.dueDate < todayStr() && r.status !== "已完成" && r.status !== "已付款"){
      due.classList.add("late"); due.title = "已過期限";
    }
    c8.appendChild(due);
    tr.appendChild(c8);

    const c9 = el("td");
    c9.appendChild(sel(r.status, STATUS, v=>{ r.status = v; }, {after:renderStage, cls:"stsel"}));
    tr.appendChild(c9);

    const c10 = el("td","mid");
    c10.appendChild(chk(r.reviewed, "", v=>{ r.reviewed = v; }, "評價已寫"));
    tr.appendChild(c10);

    const c11 = el("td","mid");
    const rc = el("button","tiny","☰");
    rc.title = "看這一筆的委託單和成品";
    rc.onclick = ()=> openRecord(r.id);
    c11.appendChild(rc);
    const x = el("button","tiny","✕");
    x.title = "刪除這筆";
    x.onclick = ()=> delCommission(r);
    c11.appendChild(x);
    tr.appendChild(c11);

    /* 手機上表格排不下，會改成一列一張卡片，欄名由 CSS 從這裡取出來印在前面 */
    Array.prototype.forEach.call(tr.children, (td, k)=>{ td.dataset.k = COLNAMES[k] || ""; });
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  panel.appendChild(t);
  wrap.appendChild(panel);

  if(total > 1){
    const pg = el("div","pager");
    const pv = el("button", null, "◀"); pv.disabled = ledPage <= 0;
    pv.onclick = ()=>{ ledPage--; renderStage(); };
    pg.appendChild(pv);
    pg.appendChild(el("span","of num", (ledPage+1) + " / " + total));
    const nx = el("button", null, "▶"); nx.disabled = ledPage >= total-1;
    nx.onclick = ()=>{ ledPage++; renderStage(); };
    pg.appendChild(nx);
    wrap.appendChild(pg);
  }
  return wrap;
}

/* 只更新預算那一塊，不重畫整頁 */
function refreshBudget(){
  const spent = monthTotal(thisMonth());
  const budget = Number(DB.settings.monthlyBudget) || 3000;
  const over = spent > budget;
  const big = document.querySelector(".budget-head .big");
  if(!big) return;
  big.textContent = "NT$" + money(spent);
  big.nextElementSibling.textContent = " / " + money(budget);
  const bar = document.querySelector(".budget-bar");
  bar.classList.toggle("over", over);
  bar.querySelector("i").style.width = (budget ? Math.min(100, spent/budget*100) : 0) + "%";
  const foot = document.querySelector(".budget-foot");
  foot.innerHTML = "";
  if(over) foot.appendChild(el("span","warn","⚠ 超出 NT$" + money(spent - budget)));
  else foot.appendChild(el("span", null, "還可以用 NT$" + money(budget - spent)));
  foot.appendChild(el("div","gap"));
  foot.appendChild(el("span","hint",
    "其他固定 " + money(DB.settings.fixedGame || 0) + "，委託約 " +
    money(budget - (DB.settings.fixedGame || 0))));
}

/* 角色多選：點一下切換有沒有包含 */
function charPicker(r){
  const box = el("div","chpick");
  r.charIds = r.charIds || [];
  DB.characters.forEach(c=>{
    const on = r.charIds.indexOf(c.id) >= 0;
    const b = el("button","chtag" + (on ? " on" : ""), c.name.slice(0,3));
    b.title = c.name;
    b.onclick = ()=>{
      const k = r.charIds.indexOf(c.id);
      if(k >= 0) r.charIds.splice(k,1); else r.charIds.push(c.id);
      saveDB(); renderStage();
    };
    box.appendChild(b);
  });
  return box;
}

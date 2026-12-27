/* ============================================================
   月曆
   每天是什麼節日（資料在 節日.js）＋自己的委託：送出、進行中、預計送達、完成，
   還有「想在哪天委託誰、委託什麼」的計畫。
   計畫存在 DB.plans：{ id, date, kind, artist, what, charIds, note }
     kind："go" 這天去委託　"get" 希望這天收到
   每年都要過的日子存在 DB.marks：{ id, date（第一次那天）, name, who }
   委託的預計送達：r.eta（自己填的），沒填就用貼上來的交稿期限 rec.deadline
   ============================================================ */
let calYm = "", calDay = "", calAll = false;
const calPad = n=> ("0" + n).slice(-2);
const calStr = (y,m,d)=> y + "-" + calPad(m) + "-" + calPad(d);
const calDate = s=>{ const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const calOf = t=> calStr(t.getFullYear(), t.getMonth()+1, t.getDate());
const calAdd = (s,n)=>{ const t = calDate(s); t.setDate(t.getDate() + n); return calOf(t); };
const calGap = (a,b)=> Math.round((calDate(b) - calDate(a)) / 864e5);
const etaOf = r=> (r.eta || recOf(r).deadline || "").slice(0,10);
const doneOf = r=> (recOf(r).done || "").slice(0,10);
const CAL_WEEK = "日一二三四五六";

/* ── 節日 ───────────────────────────────────────── */
/* 閏月不算節日 */
const lunarMemo = {};
function lunarOf(s){
  if(lunarMemo[s] !== undefined) return lunarMemo[s];
  let y = +s.slice(0,4); const at = k=>{ const v = LUNAR_YEARS[k]; return v && k + "-" + v.slice(0,2) + "-" + v.slice(2,4); };
  if(!at(y) || s < at(y)) y--;
  if(!at(y)) return lunarMemo[s] = null;
  const [, len, lp] = LUNAR_YEARS[y].split(" "); let n = calGap(at(y), s), i = 0;
  while(i < len.length && n >= 29 + +len[i]) n -= 29 + +len[i++];
  if(i >= len.length) return lunarMemo[s] = null;
  const L = lp ? +lp : 99; return lunarMemo[s] = { m:i < L ? i+1 : i, d:n+1, leap:i === L };
}
const LUNAR_M = ["","正","二","三","四","五","六","七","八","九","十","冬","臘"];
function lunarText(s){
  const l = lunarOf(s); if(!l || !l.m || !l.d) return "";
  const n = "一二三四五六七八九十", d = l.d <= 10 ? "初" + n[l.d-1] : l.d < 20 ? "十" + n[l.d-11] : l.d === 20 ? "二十" : l.d < 30 ? "廿" + n[l.d-21] : "三十";
  return "農曆" + (l.leap ? "閏" : "") + LUNAR_M[l.m] + "月" + d;
}
/* 二十四節氣：太陽走到第幾個 15 度。用台灣時間的日期 */
const TERMS = ["春分","清明","穀雨","立夏","小滿","芒種","夏至","小暑","大暑","立秋","處暑","白露","秋分","寒露","霜降","立冬","小雪","大雪","冬至","小寒","大寒","立春","雨水","驚蟄"];
function sunAt(ms){
  const T = (ms/864e5 + 2440587.5 + 69/86400 - 2451545)/36525, r = Math.PI/180, M = (357.52911 + 35999.05029*T)*r;
  const L = 280.46646 + 36000.76983*T + .0003032*T*T + (1.914602 - .004817*T)*Math.sin(M) + .019993*Math.sin(2*M) + .000289*Math.sin(3*M) - .00569 - .00478*Math.sin((125.04 - 1934.136*T)*r);
  return ((L % 360) + 360) % 360;
}
function termOf(s){
  const [y,m,d] = s.split("-").map(Number), t = Date.UTC(y, m-1, d) - 8*36e5, a = Math.floor(sunAt(t)/15), b = Math.floor(sunAt(t + 864e5)/15);
  return a === b ? "" : TERMS[b];
}
const DAY_KINDS = { m:"兔女郎和裝扮", d:"夢向和推", l:"情人和愛", p:"貓狗動物", h:"傳統和放假", a:"創作", f:"吃喝", x:"有趣的" };
const DAY_SOLEMN = ["清明","和平紀念日"];     /* 這些不要排賀圖 */
const dayMemo = {}, DAY_BIG = /新年$|^除夕|元宵|清明|端午|中秋|七夕情人|^元旦|西洋情人|白色情人|^母親節|^父親節|^國慶日|^聖誕節|^萬聖節|^平安夜|^跨年夜|^和平紀念日|^兒童節|^勞動節/;
const dayRank = f=> DAY_BIG.test(f.t) ? -1 : "mdlphafx".indexOf(f.k);
/* 回傳這天的節日 [{ t:名字, k:分類 }]，重要的在前面 */
function daysOf(s){
  if(dayMemo[s]) return dayMemo[s];
  const [y,m,d] = s.split("-").map(Number), wd = calDate(s).getDay(), last = new Date(y, m, 0).getDate(), out = [], add = x=>{ if(x && !out.some(o=> o.t === x.slice(1))) out.push({ k:x[0], t:x.slice(1) }); };
  const l = lunarOf(s); if(l && !l.leap) add(DAY_LUNAR[l.m + "-" + l.d]);
  const n = lunarOf(calAdd(s, 1)); if(n && !n.leap && n.m === 1 && n.d === 1) add("h除夕");
  DAY_MOVE.forEach(([mm, nth, w, name])=>{ if(mm === m && w === wd && (nth > 0 ? Math.ceil(d/7) === nth : d + 7 > last)) add(name); });
  if(termOf(calAdd(s, 1)) === "立春") add("h日本節分");
  const fix = (DAY_LIST[m + "-" + d] || "").split("|").filter(Boolean);
  const t = termOf(s);
  fix.forEach(add); if(t) add("h" + t);
  out.sort((a,b)=> dayRank(a, l) - dayRank(b, l));      /* 大節日最前面，再來兔女郎、夢向、情人、貓狗 */
  return dayMemo[s] = out;
}
function daysShown(s){ const k = DB.settings.calKind || ""; return k === "off" ? [] : daysOf(s).filter(x=> !k || (k === "top" ? "mdlp".includes(x.k) : x.k === k)); }

/* ── 委託和計畫 ─────────────────────────────────── */
const planText = p=> [p.artist, p.what].filter(Boolean).join("　") || "還沒寫內容";
const jobText = r=> [r.artist, recTitle(r) === "（還沒寫內容）" ? "" : recTitle(r)].filter(Boolean).join("　") || "還沒寫內容";
function calEvents(){
  const by = {}, mk = (y,m)=> (DB.marks || []).forEach(x=>{ if(!x.date) return; const n = y - x.date.slice(0,4); if(n < 0) return; let s = y + x.date.slice(4); if(calOf(calDate(s)) !== s) s = y + "-02-28"; add(s, { k:"mark", tag:"♥", t:markText(x) + (n ? " " + n + " 週年" : ""), mark:x }); });
  const add = (s, e)=>{ if(/^\d{4}-\d\d-\d\d$/.test(s)) (by[s] = by[s] || []).push(e); };
  const y0 = +calYm.slice(0,4) || new Date().getFullYear(), ys = new Set([y0-1, y0, y0+1, new Date().getFullYear(), new Date().getFullYear()+1]); ys.forEach(mk);
  (DB.plans || []).forEach(p=> add(p.date, { k:p.kind === "get" ? "want" : "plan", tag:p.kind === "get" ? "想收到" : "要委託", t:planText(p), plan:p }));
  (DB.commissions || []).forEach(r=>{
    const over = r.status === "已完成", t = jobText(r), sent = recWhen(r).slice(0,10), eta = etaOf(r), done = doneOf(r);
    if(eta && !over) add(eta, { k:eta < todayStr() ? "late" : "due", tag:eta < todayStr() ? "已過預計日" : "預計送達", t, r });
    if(r.dueDate && !over && r.status !== "已付款" && r.status !== "進行中") add(r.dueDate, { k:"pay", tag:"付款期限", t, r });
    if(done) add(done, { k:"done", tag:"完成", t, r });
    add(sent, { k:"sent", tag:"送出", t, r });
  });
  return by;
}
const markText = x=> [x.who, x.name].filter(Boolean).join(" ") || "紀念日";
/* 進行中的委託畫成一條線：從送出到預計送達。沒寫預計日，就畫到今天 */
function calRuns(){
  return (DB.commissions || []).filter(r=> r.status !== "已完成" && r.status !== "洽談中" && recWhen(r)).map(r=>{
    const from = recWhen(r).slice(0,10), to = etaOf(r); return { r, from, to:to && to >= from ? to : todayStr() };
  }).filter(x=> x.to >= x.from).sort((a,b)=> a.from.localeCompare(b.from));
}
function newPlan(date, what, kind){
  (DB.plans = DB.plans || []).push({ id:"p" + Date.now().toString(36) + Math.random().toString(36).slice(2,4), date, kind:kind || "go", artist:"", what:what || "", charIds:[], note:"" });
  saveDB(); renderStage(); const n = [...document.querySelectorAll(".cal-plan .plan-who")].pop(); if(n && innerWidth > 1023) n.focus();
}
/* 計畫變成真的委託紀錄，記帳也會一起有 */
function planToJob(p){
  const id = "x" + Date.now().toString(36);
  (DB.commissions = DB.commissions || []).unshift({ id, artist:p.artist, account:"", platform:"CREPE", content:p.what, charIds:(p.charIds || []).slice(), amount:"", currency:"P10K", artistUrl:p.artistUrl || "", itemUrl:p.itemUrl || "",
    orderDate:todayStr(), dueDate:"", eta:p.kind === "get" ? p.date : "", status:"洽談中", reviewed:false, note:p.note || "" });
  DB.plans.splice(DB.plans.indexOf(p), 1); saveDB(); renderStage(); toast("變成委託紀錄了，可以到「委託紀錄」繼續填");
}

/* ── 畫面 ───────────────────────────────────────── */
function calGo(s){ calDay = s; calYm = s.slice(0,7); renderStage(); }
function calBody(){
  const today = todayStr(); calDay = calDay || today; calYm = calYm || calDay.slice(0,7);
  const [y,m] = calYm.split("-").map(Number), wrap = el("div","cal scroller"), main = el("div","cal-main");
  const bar = el("div","cal-bar"), step = n=>{ const t = new Date(y, m-1+n, 1); calYm = calOf(t).slice(0,7); calDay = calYm === today.slice(0,7) ? today : calYm + "-01"; renderStage(); };
  const btn = (t, name, f)=>{ const b = el("button","mini", t); b.setAttribute("aria-label", name); b.onclick = f; bar.appendChild(b); return b; };
  btn("‹","上個月", ()=> step(-1)); bar.appendChild(el("h3", null, y + " 年 " + m + " 月")); btn("›","下個月", ()=> step(1)); btn("今天","回到今天", ()=> calGo(today));
  bar.appendChild(el("div","gap"));
  bar.appendChild(sel(DB.settings.calKind || "", [{ v:"", t:"全部節日" }, { v:"top", t:"兔女郎、夢向、貓狗" }].concat(Object.keys(DAY_KINDS).map(k=>({ v:k, t:DAY_KINDS[k] })), [{ v:"off", t:"不看節日" }]), v=>{ DB.settings.calKind = v; }, { after:renderStage }));
  main.appendChild(bar);

  const grid = el("div","cal-grid"), ev = calEvents(), runs = calRuns(), first = new Date(y, m-1, 1), start = calAdd(calYm + "-01", -first.getDay());
  const rows = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  CAL_WEEK.split("").forEach((w,i)=> grid.appendChild(el("div","cal-w" + (i % 6 ? "" : " off"), w)));
  for(let i = 0; i < rows*7; i++){
    const s = calAdd(start, i), b = el("button","cal-day"), fs = daysShown(s), es = ev[s] || [], n = +s.slice(8);
    if(s.slice(0,7) !== calYm) b.classList.add("dim"); if(s === today) b.classList.add("today"); if(s === calDay) b.classList.add("on"); if(!(i % 7 % 6)) b.classList.add("off");
    b.dataset.day = s; b.setAttribute("aria-pressed", s === calDay ? "true" : "false");
    b.setAttribute("aria-label", +s.slice(5,7) + "月" + n + "日" + (fs.length ? "，" + fs[0].t : "") + (es.length ? "，" + es.length + " 件委託的事" : ""));
    b.appendChild(el("span","num", String(n)));
    if(fs.length) b.appendChild(el("span","fest k-" + fs[0].k, fs[0].t.replace(/^日本(?!、)|（.*）$/g, "")));
    if(es.length){ const g = el("span","evs"); es.slice(0, es.length > 2 ? 1 : 2).forEach(e=>{ const t = el("span","ev e-" + e.k); t.appendChild(el("span", null, e.tag + " " + e.t)); g.appendChild(t); }); if(es.length > 2) g.appendChild(el("span","more","還有 " + (es.length-1) + " 件")); b.appendChild(g); }
    const lines = el("span","runs");
    runs.slice(0,3).forEach((x,k)=>{ const on = s >= x.from && s <= x.to, l = el("i", on ? "r" + k + (s === x.from ? " a" : "") + (s === x.to ? " z" : "") : ""); lines.appendChild(l); });
    if(runs.length) b.appendChild(lines);
    b.onclick = ()=>{ const phone = innerWidth < 1024; calGo(s); if(phone){ const p = document.querySelector(".cal-side"); if(p) p.scrollIntoView({ block:"nearest", behavior:"smooth" }); } }; grid.appendChild(b);
  }
  main.appendChild(grid);
  if(runs.length){ const lg = el("div","cal-legend"); lg.appendChild(el("span", null, "進行中：")); runs.forEach((x,k)=>{ const b = el("button","mini"); if(k < 3) b.appendChild(el("i","r" + k)); b.appendChild(document.createTextNode(jobText(x.r))); b.onclick = ()=> openRecord(x.r.id); lg.appendChild(b); }); main.appendChild(lg); }
  wrap.appendChild(main); wrap.appendChild(calSide(calDay, ev)); return wrap;
}
function calSide(s, ev){
  const P = el("div","cal-side scroller"), today = todayStr(), far = calGap(today, s), sec = t=> P.appendChild(el("h4", null, t));
  const hd = el("div","cal-hd"); hd.appendChild(el("b", null, +s.slice(5,7) + " 月 " + +s.slice(8) + " 日　星期" + CAL_WEEK[calDate(s).getDay()]));
  hd.appendChild(el("span", null, [lunarText(s), !far ? "今天" : far > 0 ? "還有 " + far + " 天" : -far + " 天前"].filter(Boolean).join("　"))); P.appendChild(hd);

  const all = daysShown(s);
  if(all.length){
    const g = el("div","cal-fests"); (calAll ? all : all.slice(0,8)).forEach(f=>{ const b = el("button","fest-b k-" + f.k, f.t); if(DAY_SOLEMN.includes(f.t)) b.disabled = true; else { b.title = "排一張" + f.t + "的委託"; b.onclick = ()=> newPlan(s, f.t + "賀圖", "get"); } g.appendChild(b); });
    if(all.length > 8){ const mo = el("button","mini", calAll ? "收起來" : "全部 " + all.length + " 個"); mo.onclick = ()=>{ calAll = !calAll; renderStage(); }; g.appendChild(mo); }
    P.appendChild(g); P.appendChild(el("div","hint","點一個節日，就會排一張賀圖。"));
  }
  const jobs = (ev[s] || []).filter(e=> e.r);
  if(jobs.length){ sec("這天的委託"); jobs.forEach(e=> P.appendChild(calRow(e))); }

  sec("我的計畫");
  (DB.plans || []).filter(p=> p.date === s).forEach(p=>{
    const c = el("div","cal-plan"), up = ()=>{ const t = document.querySelector('.cal-day[data-day="' + s + '"] .e-plan span, .cal-day[data-day="' + s + '"] .e-want span'); if(t && (DB.plans || []).filter(x=> x.date === s).length === 1) t.textContent = (p.kind === "get" ? "想收到 " : "要委託 ") + planText(p); };
    const r1 = el("div","plan-r"); r1.appendChild(sel(p.kind, [{ v:"go", t:"這天去委託" },{ v:"get", t:"希望這天收到" }], v=>{ p.kind = v; }, { after:renderStage }));
    const dt = inp(p.date, v=>{ if(v) p.date = v; }, { type:"date", onChangeOnly:true, after:()=> calGo(p.date) }); dt.setAttribute("aria-label","改日期"); r1.appendChild(dt);
    const x = el("button","tiny","✕"); x.title = "刪掉這個計畫"; x.setAttribute("aria-label","刪掉這個計畫"); x.onclick = ()=>{ DB.plans.splice(DB.plans.indexOf(p), 1); saveDB(); renderStage(); toast("已刪除，按錯可以按「↶ 復原」"); }; r1.appendChild(x); c.appendChild(r1);
    c.appendChild(inp(p.artist, v=>{ p.artist = v; }, { placeholder:"要委託誰，例如 @畫師", cls:"plan-who", live:up })); c.appendChild(inp(p.what, v=>{ p.what = v; }, { placeholder:"委託什麼，例如 半身、賀圖", live:up }));
    c.appendChild(linkRow(p)); c.appendChild(charPicker(p)); c.appendChild(inp(p.note, v=>{ p.note = v; }, { multi:true, rows:2, placeholder:"備註，例如 開單時間、預算" }));
    if(p.kind === "get" && calGap(today, p.date) > 0){ const b = calAdd(p.date, -30); c.appendChild(el("div","hint", b > today ? "抓一個月的話，" + +b.slice(5,7) + "/" + +b.slice(8) + " 前就要去委託。" : "剩 " + calGap(today, p.date) + " 天，先問畫師來不來得及。")); }
    const go = el("button","mini solid","變成委託紀錄"); go.title = "已經去委託了，就按這個"; go.onclick = ()=> planToJob(p); c.appendChild(go); P.appendChild(c);
  });
  const ad = el("button","cal-add","＋ 標記要委託誰"); ad.onclick = ()=> newPlan(s); P.appendChild(ad);

  sec("我們的紀念日");
  P.appendChild(el("div","hint","相遇、告白、推的生日。每年自動出現，會算第幾年。"));
  (DB.marks || []).filter(x=> x.date.slice(5) === s.slice(5) && x.date <= s).forEach(x=>{
    const c = el("div","cal-plan"), r1 = el("div","plan-r"), dt = inp(x.date, v=>{ if(v) x.date = v; }, { type:"date", onChangeOnly:true, after:()=> calGo(s.slice(0,4) >= x.date.slice(0,4) ? s.slice(0,4) + x.date.slice(4) : x.date) }); dt.setAttribute("aria-label","第一次是哪一天"); dt.title = "第一次是哪一天"; r1.appendChild(dt);
    const d = el("button","tiny","✕"); d.setAttribute("aria-label","刪掉這個紀念日"); d.title = "刪掉這個紀念日"; d.onclick = ()=>{ DB.marks.splice(DB.marks.indexOf(x), 1); saveDB(); renderStage(); toast("已刪除，按錯可以按「↶ 復原」"); }; r1.appendChild(d); c.appendChild(r1);
    c.appendChild(inp(x.who, v=>{ x.who = v; }, { placeholder:"跟誰，例如 角色名字" })); c.appendChild(inp(x.name, v=>{ x.name = v; }, { placeholder:"什麼日子，例如 相遇、告白、生日" }));
    const g = el("button","mini","排一張賀圖"); g.onclick = ()=> newPlan(s, markText(x) + "賀圖", "get"); c.appendChild(g); P.appendChild(c);
  });
  const am = el("button","cal-add","＋ 每年都要過這天"); am.onclick = ()=>{ (DB.marks = DB.marks || []).push({ id:"m" + Date.now().toString(36), date:s, name:"", who:"" }); saveDB(); renderStage(); }; P.appendChild(am);

  const next = Object.keys(ev).filter(d=> d >= today && d <= calAdd(today, 60)).sort().flatMap(d=> ev[d].filter(e=> !["sent","done"].includes(e.k)).map(e=>({ d, e })));
  const late = Object.keys(ev).filter(d=> d < today).sort().flatMap(d=> ev[d].filter(e=> e.k === "late").map(e=>({ d, e })));
  if(late.length || next.length){ sec("接下來"); late.concat(next).slice(0,8).forEach(({ d, e })=> P.appendChild(calRow(e, d))); }
  return P;
}
function calRow(e, d){
  const b = el("button","cal-row"); if(d) b.appendChild(el("time", null, +d.slice(5,7) + "/" + +d.slice(8)));
  b.appendChild(el("span","ev e-" + e.k, e.tag)); b.appendChild(el("span","tx", e.t)); b.onclick = ()=> e.r ? openRecord(e.r.id) : calGo(d || e.plan.date); return b;
}

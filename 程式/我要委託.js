/* ============================================================
   我要委託
   類型 → 角色 → 服裝 → 感覺 → 構圖 → 訊息，一步一步選完就有給畫師的訊息。
   選項都先翻好五種語言，不用連網也不用 AI。自己打的字會原樣放進去。
   資料放在 DB.flow，做到一半關掉，下次會從同一步繼續。
   ============================================================ */

/* 想加類型就在這裡加一行：ratio 畫布、shot 取景、max 最多幾個人 */
const FLOW_TYPES = [
  { v:"icon",  d:"大頭或胸上，方形", ratio:"1:1", shot:"bust",  max:2, w:W("프로필 아이콘","アイコン","icon / avatar","头像","頭像") },
  { v:"half",  d:"腰以上",           ratio:"3:4", shot:"waist", max:4, w:W("반신","上半身","half body","半身","半身") },
  { v:"full",  d:"從頭到腳",         ratio:"2:3", shot:"full",  max:4, w:W("전신","全身立ち絵","full body","全身立绘","全身立繪") },
  { v:"duo",   d:"兩個人一起",       ratio:"3:4", shot:"knee",  max:4, min:2, w:W("2인 일러스트","2人のイラスト","two characters together","双人互动","雙人互動") },
  { v:"scene", d:"有背景、有故事",   ratio:"4:3", shot:"full",  max:4, bg:"scene", w:W("배경 포함 일러스트","背景ありの一枚絵","full illustration with background","完整插画","完整插畫") },
  { v:"chibi", d:"小小胖胖的",       ratio:"1:1", shot:"full",  max:4, q:true, w:W("SD 캐릭터","デフォルメ（ちびキャラ）","chibi","Q 版","Q 版") },
  { v:"other", d:"後面自己寫",       ratio:"2:3", shot:"full",  max:4, w:W("기타","その他","other","其他","其他") }
];
const FLOW_MOOD = [
  W("다정한","優しい","gentle","温柔","溫柔"), W("달콤한","甘い","sweet","甜蜜","甜蜜"), W("귀여운","可愛い","cute","可爱","可愛"),
  W("멋있는","かっこいい","cool","帅气","帥氣"), W("차가운","クール","cold","冷淡","冷淡"), W("나른한","気だるい","languid","慵懒","慵懶"),
  W("신비로운","神秘的","mysterious","神秘","神秘"), W("우울한","憂いのある","melancholic","忧郁","憂鬱"),
  W("활기찬","にぎやか","lively","热闹","熱鬧"), W("위험한","危険な","dangerous","危险","危險")
];
const FLOW_BG = [
  { v:"artist", w:W("작가님께 맡길게요","お任せします","up to you","交给老师决定","交給畫師") },
  { v:"none",   w:W("흰색 / 투명","白／透過","white or transparent","白底／透明","白底／透明") },
  { v:"solid",  w:W("단색","単色","solid color","单色","單色") },
  { v:"simple", w:W("간단한 배경","簡単な背景","simple background","简单背景","簡單背景") },
  { v:"scene",  w:W("전체 배경","しっかりした背景","detailed background","完整场景","完整場景") }
];
/* 自己新增的氣氛、背景，存在 DB.flowOwn.mood / .bg：{ id, w:{ko,ja,en,cn,tw} }。
   選起來時記的是 id；內建的氣氛記中文、背景記 v，舊存檔才讀得到 */
const ownList = k=> (DB.flowOwn||{})[k] || [];
const ownWord = o=>{ const r = {}; LANGS.forEach(l=>{ r[l.v] = o.w[l.v] || o.w.tw || LANGS.map(x=> o.w[x.v]).find(Boolean) || ""; }); return r; };
const moodOf = k=>{ const o = ownList("mood").find(x=> x.id === k); return o ? ownWord(o) : FLOW_MOOD.find(m=> m.tw === k); };
const bgOf = k=>{ const o = ownList("bg").find(x=> x.id === k); return o ? ownWord(o) : (FLOW_BG.find(b=> b.v === k)||{}).w; };
/* 選了、但沒寫這個語言的，會先放中文，要提醒 */
const ownMiss = ()=> ownList("mood").filter(o=> FL().mood.includes(o.id)).concat(ownList("bg").filter(o=> o.id === FL().bg)).filter(o=> !o.w[lang().v]).map(o=> "「" + ownWord(o).tw + "」還沒寫" + lang().t + "，先放中文");
function editOwn(k, o){
  const what = k === "mood" ? "氣氛" : "背景", box = el("div","blk-ed"), n = {};
  [LANGS.find(l=> l.v === "tw"), ...LANGS.filter(l=> l.v !== "tw")].forEach(l=>{
    const r = el("label","own-row"); r.appendChild(el("span", null, l.v === "tw" ? "中文" : l.t)); const i = n[l.v] = el("input"); i.type = "text"; i.value = o ? o.w[l.v] || "" : "";
    i.placeholder = l.v === "tw" ? (k === "mood" ? "例如：安靜的" : "例如：海邊") : l === lang() ? "這次的畫師看這個" : "用不到可以空著"; r.appendChild(i); box.appendChild(r); });
  box.appendChild(el("div","hint","不會自動翻譯。那個語言沒寫，就會先放中文並提醒你。"));
  const btns = [["取消", false, null]];
  if(o) btns.push(["刪除", false, ()=> ask("刪除" + what, "要刪掉「" + ownWord(o).tw + "」嗎？", "五種語言都會一起刪掉，無法復原。", ()=>{
    const a = ownList(k); a.splice(a.indexOf(o), 1); const f = FL(); f.mood = f.mood.filter(x=> x !== o.id); if(f.bg === o.id) f.bg = ""; saveDB(); flowRedraw(); toast("已刪除"); })]);
  btns.push(["存起來", true, ()=>{
    const w = {}; LANGS.forEach(l=>{ const v = n[l.v].value.trim(); if(v) w[l.v] = v; });
    if(!Object.keys(w).length) return toast("沒有寫內容，所以沒有存", true);
    if(o) o.w = w; else { const x = { id:"own_" + Date.now().toString(36), w }, f = FL(); DB.flowOwn = DB.flowOwn || {}; (DB.flowOwn[k] = DB.flowOwn[k] || []).push(x); if(k === "mood") f.mood.push(x.id); else f.bg = x.id; }
    saveDB(); flowRedraw(); toast(o ? "改好了" : "新增好了，已經選起來"); }]);
  openPop((o ? "改" : "新增") + what, box, btns); n.tw.focus();
}
/* 重畫，但不要跳回最上面 */
function flowRedraw(){ const m = document.querySelector(".flow-main"), y = m ? m.scrollTop : 0; renderStage(); const n = document.querySelector(".flow-main"); if(n) n.scrollTop = y; }
const FLOW_CUR = [ {v:"KRW",t:"韓元"}, {v:"JPY",t:"日圓"}, {v:"USD",t:"美金"}, {v:"CNY",t:"人民幣"}, {v:"TWD",t:"台幣"} ];
const CUR_W = {
  KRW:W("원","ウォン"," KRW","韩元","韓元"), JPY:W("엔","円"," JPY","日元","日圓"), USD:W("달러","ドル"," USD","美元","美金"),
  CNY:W("위안","人民元"," CNY","元人民币","人民幣"), TWD:W("대만 달러","台湾ドル"," TWD","新台币","台幣")
};
const FLOW_STEPS = ["類型","角色","服裝","感覺","構圖","訊息"];

function FL(){
  const f = DB.flow = DB.flow || {};
  f.step = f.step || 0; f.chars = f.chars || []; f.wear = f.wear || {}; f.mood = f.mood || []; f.kind = f.kind || "apply";
  return f;
}
const flowType  = ()=> FLOW_TYPES.find(t=> t.v === FL().type);
const flowChars = ()=> FL().chars.map(id=> DB.characters.find(c=> c.id === id)).filter(Boolean);
const flowBoardNow = ()=> boardsAll().find(x=> x.id === FL().boardId);

/* 還缺什麼才能往下走。沒缺就回空字串 */
function flowMissing(step){
  const t = flowType(), n = flowChars().length;
  if(step === 0 && !t) return "先選一種類型";
  if(step === 1 && !n) return "先選一個角色";
  if(step === 1 && t && n < (t.min||1)) return "雙人互動要選兩個角色";
  return "";
}
function flowGo(to){
  const f = FL();
  for(let i = 0; i < to; i++){ const m = flowMissing(i); if(m){ f.step = i; saveDB(); renderStage(); toast(m, true); return; } }
  if(to === 4) flowBoard();
  f.step = to; f.top = 0; saveDB(); renderStage();
}

/* ── 組成訊息 ───────────────────────────────────── */
/* 這次穿什麼：回傳 {w:各語言, raw:是不是沒有翻譯的原文} */
function flowWear(c){
  const w = FL().wear[c.id] || {}, l = lang().v;
  if(w.v === "free") return { w:W("작가님께 맡길게요","お任せします","up to you","交给老师设计","交給畫師設計") };
  if(w.v === "own") return (w.own||"").trim() ? { w:w.own.trim(), raw:true } : null;
  const o = (c.outfits||[]).find(x=> "o:" + x.id === w.v);
  if(!o) return null;
  const r = {}; LANGS.forEach(x=>{ r[x.v] = fitOf(o, x.v); });
  r.tw = [o.name, o.zh].filter(Boolean).join("：");
  const miss = l !== "tw" && !r[l]; if(miss) r[l] = r.tw;
  return { w:r, raw:miss };
}
/* 氣氛、背景、預算、日期。訊息和委託需求圖都用這一份 */
function flowFacts(){
  const f = FL(), o = [];
  if(f.mood.length) o.push([W("분위기","雰囲気","Mood","氛围","氣氛"), listW(f.mood.map(moodOf).filter(Boolean))]);
  const bg = bgOf(f.bg); if(bg) o.push([W("배경","背景","Background","背景","背景"), bg]);
  if(Number(f.budget)){ const m = {}, u = CUR_W[f.cur || lang().cur]; LANGS.forEach(l=>{ m[l.v] = money(f.budget) + u[l.v]; }); o.push([W("예산","ご予算","Budget","预算","預算"), m]); }
  if(f.due) o.push([DUE_W, f.due.replace(/-/g, "/")]);
  return o;
}
function flowLines(){
  const f = FL(), t = flowType(), cs = flowChars(), raw = [];
  const o = [HELLO];
  o.push(f.kind === "dm" ? TEMPLATES.find(x=> x.id === "ask").build({}, null, {})[1] : TEMPLATES[0].build({}, null, {})[1], "");
  o.push(pairW(TYPE_W, t.w));
  o.push(pairW(CHAR_W, listW(cs.map(c=> c.name))));
  cs.forEach(c=>{
    const w = flowWear(c); if(!w) return;
    if(w.raw) raw.push(c.name + "的服裝");
    const lab = W("의상","衣装","Outfit","服装","服裝"), lb = {};
    LANGS.forEach(x=>{ lb[x.v] = lab[x.v] + (cs.length > 1 ? (x.v === "ko" || x.v === "en" ? " (" + c.name + ")" : "（" + c.name + "）") : ""); });
    o.push(pairW(lb, w.w));
  });
  flowFacts().forEach(([a,b])=> o.push(pairW(a, b))); raw.push(...ownMiss());
  o.push("", f.skipBoard || !flowBoardNow()
    ? W("구도와 포즈는 작가님께 맡길게요.","構図とポーズはお任せいたします。","I'll leave the composition and pose up to you.","构图和姿势交给老师决定。","構圖和姿勢交給畫師決定。")
    : W("첨부한 구도 이미지의 위치와 포즈를 참고해 주세요.","添付した構図の画像の位置とポーズを参考にしていただけますと幸いです。","Please refer to the attached layout image for the placement and pose.","请参考附上的构图图片里的位置和姿势。","請參考附上的構圖圖片裡的位置和姿勢。"));
  if(f.sheet) o.push(W("캐릭터 참고 이미지와 신청 내용은 첨부한 이미지에 정리해 두었어요.","キャラクターの参考画像とご依頼内容は、添付の画像にまとめました。","I've put the character references and request details together in the attached image.","角色参考图和委托内容都整理在附上的图片里了。","角色參考圖和委託內容都整理在附上的圖片裡了。"));
  if(f.kind !== "dm"){
    o.push(...descLines(cs));
    cs.forEach(c=>{ if(!descOf(c, lang().v)) raw.push(c.name + "的" + lang().t + "設定還沒填，沒有放進訊息"); });
  }
  if((f.more||"").trim()){ o.push("", f.more.trim()); if(lang().v !== "tw") raw.push("你另外寫的那段"); }
  if(f.kind === "dm") o.push("", ASK_W);
  o.push("", TEMPLATES[0].build({}, null, {}).pop());
  return { lines:o, raw:raw };
}
const flowMsg = ()=> finishMsg(flowLines().lines);

/* ── 構圖：照前面選的開一塊板子 ───────────────────── */
function flowBoard(){
  const f = FL(), t = flowType(), cs = flowChars();
  let b = flowBoardNow();
  if(!b){ newBoardSilent(); b = boardsAll()[0]; f.boardId = b.id; f.put = []; f.boardType = ""; }
  DB.boardId = b.id;
  b.name = t.w.tw + "｜" + cs.map(c=> c.name).join("、");
  dollsOf(b);
  /* 換過類型才改畫布，不然會蓋掉在構圖板裡調好的 */
  if(f.boardType !== t.v){ b.ratio = t.ratio; b.shot = t.shot; }
  /* 角色有增減就跟著增減，自己另外放的人不動 */
  b.figures = b.figures.filter(x=> !f.put.includes(x.id) || f.chars.includes(x.charId));
  cs.forEach(c=>{ if(!b.figures.some(x=> x.charId === c.id)) f.put.push(c2PutFigure(b, c).id); });
  if(f.boardType !== t.v){
    const was = FLOW_TYPES.find(x=> x.v === f.boardType);
    if(t.q || (was && was.q)) b.figures.forEach(x=>{
      if(t.q){ if(x.type !== "q"){ x.sex = x.type; x.type = "q"; x.pose = dollPose("站直","q"); } }
      else if(x.type === "q"){ x.type = x.sex || "f"; x.pose = dollPose("站直", x.type); }
    });
    if(b.figures.length > 1){                 /* 照新的取景重新排開 */
      const w = c2VisW(b)*.8/b.figures.length;
      b.figures.forEach((x,i)=>{ x.x = (i - (b.figures.length-1)/2) * w; });
    }
    f.boardType = t.v;
  }
  if(!b.figures.some(x=> x.id === _c2sel)) _c2sel = b.figures[0] ? b.figures[0].id : "";
  f.skipBoard = false;
}

/* ── 畫面 ───────────────────────────────────────── */
/* 類型的小圖：畫布比例＋看得到多少身體 */
function flowPic(t){
  const r = RATIOS.find(x=> x.v === t.ratio), H = 60, W = Math.round(H*r.w/r.h), id = "fp" + t.v;
  const man = (x, y, k, q)=> '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">'
    + (q ? '<circle cx="0" cy="12" r="12"/><rect x="-7" y="23" width="14" height="13" rx="6"/><rect x="-6" y="33" width="5" height="9" rx="2.5"/><rect x="1" y="33" width="5" height="9" rx="2.5"/>'
         : '<circle cx="0" cy="6" r="5.5"/><rect x="-7" y="13" width="14" height="19" rx="5"/><rect x="-6" y="29" width="5" height="21" rx="2.5"/><rect x="1" y="29" width="5" height="21" rx="2.5"/>') + '</g>';
  const m = { icon:man(W/2,8,2.4), half:man(W/2,6,1.75), full:man(W/2,5,1), duo:man(W*.32,10,1.2)+man(W*.68,6,1.2),
    scene:'<path d="M0 46 L20 26 L34 40 L52 20 L80 46 V60 H0Z" opacity=".3"/>' + man(W*.4,16,.8), chibi:man(W/2,8,1.05,true),
    other:'<text x="' + W/2 + '" y="38" text-anchor="middle" font-size="24" font-weight="700">?</text>' }[t.v];
  return '<svg class="flow-pic" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><clipPath id="' + id + '"><rect width="' + W + '" height="' + H + '"/></clipPath>'
    + '<rect width="' + W + '" height="' + H + '" class="fr"/><g clip-path="url(#' + id + ')">' + m + '</g></svg>';
}
function flowCard(on, fill, name, desc, fn){
  const b = el("button","flow-card" + (on ? " on" : "")); b.setAttribute("aria-pressed", on ? "true" : "false");
  if(fill) b.appendChild(fill);
  b.appendChild(el("b", null, name));
  if(desc) b.appendChild(el("small", null, desc));
  b.onclick = fn; return b;
}
function flowChips(host, own, list, isOn, fn){
  const g = el("div","flow-chips"), mine = ownList(own); list = list.concat(mine.map(o=> [o.id, ownWord(o).tw]));
  list.forEach(([v,t])=>{ const b = el("button","flow-chip" + (isOn(v) ? " on" : ""), t); b.setAttribute("aria-pressed", isOn(v) ? "true" : "false");
    b.onclick = ()=>{ fn(v); saveDB(); flowRedraw(); }; const o = mine.find(x=> x.id === v);
    if(!o){ g.appendChild(b); return; }
    const s = el("span","flow-own"), e = el("button","mini","改"); e.setAttribute("aria-label","改「" + t + "」"); e.onclick = ()=> editOwn(own, o); s.appendChild(b); s.appendChild(e); g.appendChild(s); });
  const add = el("button","flow-chip add","＋ 新增"); add.setAttribute("aria-label", own === "mood" ? "新增氣氛" : "新增背景"); add.onclick = ()=> editOwn(own, null); g.appendChild(add);
  host.appendChild(g);
}

function flowBody(){
  const f = FL(), wrap = el("div","flow");
  const bar = el("div","flow-bar");
  FLOW_STEPS.forEach((t,i)=>{
    const b = el("button","flow-dot" + (i === f.step ? " on" : i < f.step ? " done" : ""));
    b.appendChild(el("i", null, i < f.step ? "✓" : String(i+1))); b.appendChild(el("span", null, t));
    if(i === f.step) b.setAttribute("aria-current","step");
    b.onclick = ()=> flowGo(i);
    bar.appendChild(b);
  });
  wrap.appendChild(bar);

  const main = el("div","flow-main s" + f.step + (f.step < 4 ? " scroller" : ""));
  [flowS0, flowS1, flowS2, flowS3, flowS4, flowS5][f.step](main, f);
  wrap.appendChild(main);

  const ft = el("div","flow-foot");
  if(f.step){ const p = el("button","mini","← 上一步"); p.onclick = ()=> flowGo(f.step - 1); ft.appendChild(p); }
  if(f.type){ const r = el("button","mini flow-new","重新開始"); r.onclick = flowReset; ft.appendChild(r); }
  ft.appendChild(el("div","gap"));
  if(f.step === 4){ const s = el("button","mini","交給畫師，不排"); s.onclick = ()=>{ f.skipBoard = true; f.step = 5; saveDB(); renderStage(); }; ft.appendChild(s); }
  if(f.step < 5){
    const n = el("button","solid flow-next","下一步 →"); n.disabled = !!flowMissing(f.step); n.title = flowMissing(f.step);
    n.onclick = ()=>{ if(f.step === 4) f.skipBoard = false; flowGo(f.step + 1); }; ft.appendChild(n);
  }else{
    const j = (DB.commissions||[]).find(x=> x.id === f.jobId);
    const k = el("button","solid flow-next", j ? "✓ 已記錄，去看" : "存到委託紀錄");
    k.onclick = ()=>{ const id = j ? j.id : flowToLedger(); openRecord(id); }; ft.appendChild(k);
  }
  wrap.appendChild(ft);
  return wrap;
}
function flowReset(){
  ask("重新開始","要從第一步重來嗎？","會清掉這次選的東西。排好的構圖會留在構圖板，存好的紀錄也不會動。", ()=>{ DB.flow = null; saveDB(); renderStage(); });
}

function flowS0(m, f){
  m.appendChild(el("h3", null, "想委託哪一種？"));
  const g = el("div","flow-grid");
  FLOW_TYPES.forEach(t=>{
    const p = el("span","flow-art"); p.innerHTML = flowPic(t);
    g.appendChild(flowCard(f.type === t.v, p, t.w.tw, t.d, ()=>{ f.type = t.v; if(t.bg && !f.bg) f.bg = t.bg; flowGo(1); }));
  });
  m.appendChild(g);
}
function flowS1(m, f){
  const t = flowType(), max = t ? t.max : 4;
  m.appendChild(el("h3", null, t && t.min ? "選兩個角色" : "要畫誰？"));
  m.appendChild(el("div","hint","可以選好幾個，再點一次取消。要加角色請到「我的角色」。"));
  const g = el("div","flow-grid who");
  DB.characters.forEach(c=>{
    const a = charPortrait(c), p = el("span","flow-face");
    if(a){ const im = el("img"); im.src = a.src; im.alt = ""; p.appendChild(im); }
    else { p.style.background = c.color || "#3F7FD0"; p.textContent = (c.name||"?").slice(0,1); }
    g.appendChild(flowCard(f.chars.includes(c.id), p, c.name, "", ()=>{
      const i = f.chars.indexOf(c.id);
      if(i >= 0) f.chars.splice(i,1);
      else if(flowChars().length >= max){ toast("這種最多選 " + max + " 個", true); return; }
      else f.chars.push(c.id);
      saveDB(); renderStage(); }));
  });
  m.appendChild(g);
}
function flowS2(m, f){
  m.appendChild(el("h3", null, "穿什麼？"));
  m.appendChild(el("div","hint","沒選就照角色設定。這裡的選項來自「我的角色 → 服裝」。"));
  flowChars().forEach(c=>{
    m.appendChild(el("div","flow-name", c.name));
    const w = f.wear[c.id] = f.wear[c.id] || { v:"" };
    const set = v=>{ w.v = w.v === v ? "" : v; saveDB(); renderStage(); if(w.v === "own"){ const n = document.getElementById("own_" + c.id); if(n) n.focus(); } };
    const g = el("div","flow-grid wear");
    (c.outfits||[]).filter(o=> o.name || o.zh).forEach(o=> g.appendChild(flowCard(w.v === "o:" + o.id, null, o.name || "服裝", o.zh, ()=> set("o:" + o.id))));
    g.appendChild(flowCard(w.v === "own", null, "自己寫", "這次想穿別的", ()=> set("own")));
    g.appendChild(flowCard(w.v === "free", null, "交給畫師", "讓畫師設計", ()=> set("free")));
    m.appendChild(g);
    if(w.v === "own"){ const n = inp(w.own, v=>{ w.own = v; }, { multi:true, rows:2, placeholder:"用" + lang().t + "寫，會原樣放進訊息" }); n.id = "own_" + c.id; m.appendChild(n); }
  });
}
function flowS3(m, f){
  m.appendChild(el("h3", null, "想要什麼感覺？"));
  m.appendChild(el("div","hint","都可以不選。"));
  const sec = t=> m.appendChild(el("div","flow-name", t));
  sec("氣氛");
  flowChips(m, "mood", FLOW_MOOD.map(x=> [x.tw, x.tw]), t=> f.mood.includes(t), t=>{ const i = f.mood.indexOf(t); if(i >= 0) f.mood.splice(i,1); else f.mood.push(t); });
  sec("背景");
  flowChips(m, "bg", FLOW_BG.map(x=> [x.v, x.w.tw]), t=> f.bg === t, t=>{ f.bg = f.bg === t ? "" : t; });
  const two = el("div","flow-two");
  const a = el("label"); a.appendChild(el("span","flow-name","預算"));
  const br = el("span","flow-money"); br.appendChild(inp(f.budget, v=>{ f.budget = v; f.cur = f.cur || lang().cur; }, { type:"number", placeholder:"可以不填" }));
  br.appendChild(sel(f.cur || lang().cur, FLOW_CUR, v=>{ f.cur = v; })); a.appendChild(br); two.appendChild(a);
  const d = el("label"); d.appendChild(el("span","flow-name","希望什麼時候好")); d.appendChild(inp(f.due, v=>{ f.due = v; }, { type:"date" })); two.appendChild(d);
  m.appendChild(two);
  sec("還想跟畫師說什麼");
  m.appendChild(inp(f.more, v=>{ f.more = v; }, { multi:true, rows:3, placeholder:"會原樣放進訊息，沒有可以空著" }));
}
function flowS4(m, f){
  if(!flowBoardNow()) flowBoard();
  DB.boardId = f.boardId;
  m.appendChild(c2Body());
}
function flowS5(m, f){
  const g = el("div","msg flow-msg"), left = el("div","msg-form scroller");
  const pv = el("button","solid flow-pv","預覽委託需求"); pv.onclick = ()=> openSheet("req"); left.appendChild(pv);
  left.appendChild(el("div","hint","把角色參考圖、設定、構圖排成一張圖，看過再存、再傳。"));
  left.appendChild(el("div","eyebrow","畫師用哪種語言")); langPicker(left);
  left.appendChild(el("div","eyebrow","要寫哪一種"));
  const kinds = el("div","tpl-list");
  [["apply","委託申請"],["dm","先問檔期和價錢"]].forEach(([v,t])=>{
    const b = el("button","tpl" + (f.kind === v ? " on" : ""), t); b.onclick = ()=>{ f.kind = v; saveDB(); renderStage(); }; kinds.appendChild(b); });
  left.appendChild(kinds);
  left.appendChild(el("div","eyebrow","固定段落")); left.appendChild(fixedToggles(()=> paintOut(flowMsg())));
  const b = flowBoardNow();
  if(b && !f.skipBoard){ const dl = el("button","mini flow-save","↓ 存構圖圖片，傳給畫師"); dl.onclick = ()=> c2Export(b); left.appendChild(dl); }
  const raw = flowLines().raw;
  if(raw.length){
    const w = el("div","form-warn"); w.appendChild(el("b", null, "送出前看一下"));
    raw.forEach(t=> w.appendChild(el("div", null, t)));
    if(lang().v !== "tw") w.appendChild(el("div", null, "你自己打的字不會自動翻譯，要換成" + lang().t + "請先用翻譯工具。"));
    left.appendChild(w);
  }
  g.appendChild(left);
  g.appendChild(splitter("msg", { def:Math.min(270, Math.round(innerWidth*.32)), min:200, max:520 }));
  outPanels(g, flowMsg());
  m.appendChild(g);
}

/* 存成一筆委託，記帳會一起有，構圖板也綁上去 */
function flowToLedger(){
  const f = FL(), t = flowType(), l = lang(), out = flowMsg();
  addCommission();
  const j = DB.commissions[0], b = flowBoardNow();
  j.content = t.w.tw + "：" + flowChars().map(c=> c.name).join("、");
  j.name = j.content;
  j.charIds = f.chars.slice(); j.dueDate = f.due || "";
  if(l.v !== "ko") j.platform = "其他";
  j.currency = Number(f.budget) ? (f.cur || l.cur) : l.v === "ko" ? "P10K" : l.cur;
  if(Number(f.budget)) j.note = "預算 " + money(f.budget) + " " + FLOW_CUR.find(c=> c.v === j.currency).t;
  if(b && !f.skipBoard) b.jobId = j.id;
  j.rec = { asks:[{ q:"委託內容", a:out.to }], zh:{} };
  if(l.v !== "tw") j.rec.zh[out.to] = out.zh;
  f.jobId = j.id; saveDB(); toast("記好了，再補畫師和金額就完成");
  return j.id;
}

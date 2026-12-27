/* ============================================================
   委託紀錄&成品
   送出去的每一單：當時寫了什麼、附了什麼圖、什麼時候付款、收到什麼成品。
   跟「委託記帳」是同一筆資料（DB.commissions），細節放在那一筆的 rec 裡。
   把 CREPE 委託頁整頁的文字貼進來，parseCrepe 會照頁面上固定的韓文標題拆開。
   ============================================================ */
let recMode = "list", recPick = "", recQuery = "", recDraft = null, recBusy = "";
let finPage = 0, finTo = "";                       /* finTo：上傳的成品要連到哪一單 */

const recOf = r=> r.rec || {};
const recWorks = r=> (DB.finished || []).filter(w=> w.commissionId === r.id);
const recWhen = r=> recOf(r).applied || r.orderDate || "";
const recTitle = r=> [recOf(r).title, r.content].filter(Boolean).join(" ") || "（還沒寫內容）";
function openRecord(id){ recMode = "list"; recPick = id; recDraft = null; recQuery = ""; goTab("orders"); }

/* ── 拆 CREPE 委託頁的文字 ─────────────────────────── */
function parseCrepe(text){
  const L = String(text || "").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map(s=> s.trim());
  const idx = (k, from)=>{ for(let i = from || 0; i < L.length; i++) if(L[i] === k) return i; return -1; };
  const next = i=>{ while(++i < L.length) if(L[i]) return i; return -1; };
  const after = k=>{ const i = idx(k), n = i < 0 ? -1 : next(i); return n < 0 ? "" : L[n]; };
  const join = (a,b)=> L.slice(a, b).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const firstOf = (from, keys)=>{ const v = keys.map(k=> idx(k, from)).filter(i=> i >= 0); return v.length ? Math.min.apply(null, v) : L.length; };
  const p2 = n=> ("0" + n).slice(-2);
  const o = { asks:[], timeline:[], files:[] };

  const sheet = idx("커미션 신청서");
  if(sheet > 0) o.title = L.slice(0, sheet).filter(Boolean).pop() || "";
  const who = idx("커미션주");
  if(who >= 0){ const n = next(who); if(n > 0){ o.artist = L[n]; const a = next(n); if(a > 0 && L[a][0] === "@") o.account = L[a]; } }

  let m = /신청 시간\s*(\d{2,4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s+(\d{1,2}:\d{2})/.exec(L.join("\n"));
  if(m) o.applied = (m[1].length === 2 ? "20" + m[1] : m[1]) + "-" + p2(m[2]) + "-" + p2(m[3]) + " " + m[4];

  /* 我填的每一題 */
  let at = L.findIndex(s=> /^신청 시간/.test(s));
  if(at < 0) at = idx("신청 내용");
  if(at >= 0){
    const end = firstOf(at, ["거래 상대에게 DM","협의된 정보","타임라인"]);
    let q = null, no = 1, etc = false;
    for(let i = at + 1; i < end; i++){
      const s = L[i];
      if(s === "저장하기" || s === "신청 시간") continue;
      if(!etc && new RegExp("^" + no + "\\.\\s*\\S").test(s)){ q = { q:s, a:"" }; o.asks.push(q); no++; continue; }
      if(s === "기타 문의 내용"){ q = { q:s, a:"" }; o.asks.push(q); etc = true; continue; }
      if(q) q.a += s + "\n";
    }
    o.asks.forEach(x=>{
      /* 最後一題後面會黏著畫師的名片（名字＋帳號），拿掉 */
      let a = x.a.replace(/\n{3,}/g, "\n\n").trim();
      if(o.account && a.endsWith(o.account)) a = a.slice(0, -o.account.length).trim();
      if(x === o.asks[o.asks.length-1] && o.artist && (a === o.artist || a.endsWith("\n" + o.artist))) a = a.slice(0, -o.artist.length).trim();
      x.a = a;
    });
  }

  /* 談好的條件 */
  m = /^(?:(\d{2,4})\.\s*)?(\d{1,2})\.\s*(\d{1,2})\.?\s+(\d{1,2}:\d{2})/.exec(after("마감일"));
  if(m){
    let y = m[1] ? (m[1].length === 2 ? "20" + m[1] : m[1]) : (o.applied || todayStr()).slice(0,4);
    if(!m[1] && o.applied && p2(m[2]) < o.applied.slice(5,7)) y = String(+y + 1);          /* 跨年 */
    o.deadline = y + "-" + p2(m[2]) + "-" + p2(m[3]) + " " + m[4];
  }
  const ed = L.findIndex(s=> /^수정 횟수/.test(s)); if(ed >= 0 && next(ed) > 0) o.edits = L[next(ed)];
  const ag = idx("협의 사항"); if(ag >= 0) o.agree = join(ag + 1, firstOf(ag, ["신청서 링크","타임라인","결제 정보"]));
  m = /https?:\/\/[^\s)\]"']*crepe\.cm\/[^\s)\]"']*inquiries\/[^\s)\]"']+/.exec(L.join("\n")); if(m) o.link = m[0];

  /* 時間軸：一行事件、一行日期，下面可能跟著一段話。頁面上是新的在前 */
  const tl = idx("타임라인");
  if(tl >= 0){
    const end = firstOf(tl, ["결제 정보"]), rows = [];
    for(let i = tl + 1; i < end; i++){
      const d = /^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s+(\d{1,2}:\d{2})$/.exec(L[i]); if(!d) continue;
      let e = i - 1; while(e > tl && !L[e]) e--;
      if(e <= tl) continue;
      rows.push({ e:e, d:i, t:L[e], at:d[1] + "-" + p2(d[2]) + "-" + p2(d[3]) + " " + d[4] });
    }
    rows.forEach((r,i)=>{
      const lines = L.slice(r.d + 1, i + 1 < rows.length ? rows[i+1].e : end), isF = s=> /\.(png|jpe?g|webp|gif|psd|zip|clip)$/i.test(s);
      lines.filter(isF).forEach(f=>{ if(!o.files.includes(f)) o.files.push(f); });
      const body = lines.filter(s=> !isF(s)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
      if(/후기/.test(r.t)) o.review = body || o.review;
      else if(/최종.*전달/.test(r.t) && !o.msg) o.msg = body;
      const row = { t:r.t, at:r.at }; if(body && !/후기|최종.*전달/.test(r.t)) row.x = body;
      o.timeline.push(row);
      if(/완료됐어요|완료되었어요/.test(r.t) && !/결제|확인/.test(r.t)) o.done = r.at;
    });
    o.timeline.reverse();
  }
  const all = L.join("\n");
  m = /총 결제 금액\s*([\d,]+)\s*P/.exec(all) || /주문 금액\s*([\d,]+)\s*P/.exec(all) || /요청 금액\s*([\d,]+)\s*P/.exec(all);
  if(m) o.amount = Number(m[1].replace(/,/g, ""));
  m = /커미션 참조번호\s*(#\w+)/.exec(all); if(m) o.refNo = m[1];

  const has = re=> o.timeline.some(x=> re.test(x.t));
  o.status = o.done ? "已完成" : has(/전달했어요/) ? "進行中" : has(/결제를 완료/) ? "已付款" : "已送出";
  o.reviewed = has(/후기를 작성/);
  o.ok = !!(o.artist || o.applied || o.asks.length || o.timeline.length);
  return o;
}
/* 同一單貼第二次就更新，不要變兩筆 */
function recMatch(o){
  const all = DB.commissions || [];
  return all.find(r=> o.refNo && recOf(r).refNo === o.refNo)
      || all.find(r=> o.link && recOf(r).link === o.link)
      || all.find(r=> o.account && o.applied && r.account === o.account && recOf(r).applied === o.applied)
      || all.find(r=> o.account && o.applied && r.account === o.account && !recOf(r).applied && r.orderDate === o.applied.slice(0,10));
}

/* 頁面上固定會出現的韓文，直接附中文 */
const REC_ZH = { "캐릭터":"角色", "기타 문의 내용":"其他想說的", "신청 내용":"申請內容" };
const REC_EVENTS = [[/후기/,"寫了評價"],[/최종.*확인/,"確認收到成品"],[/최종.*전달/,"畫師交成品"],[/작업물.*확인/,"確認了進度"],[/작업물.*전달/,"畫師傳了進度"],
  [/결제를 완료/,"付款完成"],[/결제.*요청/,"畫師請款"],[/완료됐|완료되었/,"委託完成"],[/취소|중단/,"取消"],[/거절|반려/,"畫師婉拒"],[/수정/,"修改"],[/신청/,"送出申請"]];
function recZh(r, s){
  if(!s) return "";
  const z = recOf(r).zh || {}; if(z[s]) return z[s];
  const m = /^(\d+\.\s*)?(.*)$/.exec(s); return m && REC_ZH[m[2]] ? (m[1] || "") + REC_ZH[m[2]] : "";
}

/* ── 外框：委託單／成品 切換 ───────────────────────── */
function ordersBody(){
  const wrap = el("div","pics"), bar = el("div","mode-bar");
  [["list","委託單",(DB.commissions||[]).length],["work","成品",(DB.finished||[]).length],["book","手帳",0]].forEach(([m,t,n])=>{
    const b = el("button","mode" + (recMode === m ? " on" : ""), t + (n ? "　" + n : ""));
    b.onclick = ()=>{ recMode = m; recDraft = null; renderStage(); };
    bar.appendChild(b);
  });
  wrap.appendChild(bar);
  wrap.appendChild(recMode === "book" ? bookBody() : recMode === "work" ? worksBody() : recDraft ? recImport() : recList());
  return wrap;
}

/* ── 委託單：左邊清單、右邊那一單 ───────────────────── */
function recList(){
  const all = (DB.commissions || []).slice().sort((a,b)=> recWhen(b).localeCompare(recWhen(a)));
  const cur = all.find(r=> r.id === recPick);
  const w = el("div","rec" + (cur ? " picked" : "")), left = el("div","rec-side");
  const add = el("button","solid","＋ 加一筆"); add.onclick = ()=> recNew(); left.appendChild(add);
  const list = el("div","rec-list scroller");
  const fill = ()=>{
    list.textContent = "";
    const q = recQuery.trim().toLowerCase();
    const rows = all.filter(r=> !q || [r.artist, r.account, r.content, recOf(r).title, recOf(r).refNo].concat((r.charIds||[]).map(id=> (DB.characters.find(c=> c.id === id) || {}).name)).join(" ").toLowerCase().includes(q));
    rows.forEach(r=> list.appendChild(recRow(r)));
    if(!rows.length) list.appendChild(el("div","gal-empty", all.length ? "找不到。" : "還沒有紀錄。"));
  };
  if(all.length > 5) left.appendChild(inp(recQuery, v=>{ recQuery = v; }, { placeholder:"找畫師、內容、角色", live:fill }));
  fill(); left.appendChild(list); w.appendChild(left);
  w.appendChild(splitter("rec", { def:Math.min(270, Math.round(innerWidth*.28)), min:190, max:460 }));
  /* 電腦上右邊不要空著，先打開最新的一單；手機先看清單 */
  const show = cur || all[0], right = el("div","rec-main scroller");
  if(show) recDetail(right, show);
  else right.appendChild(el("div","gal-empty","按「＋ 加一筆」，把 CREPE 委託頁的文字貼進來。"));
  w.appendChild(right);
  if(show && !cur) queueMicrotask(()=>{ const f = list.querySelector('[data-id="' + show.id + '"]'); if(f) f.classList.add("on"); });
  return w;
}
function recRow(r){
  const b = el("button","rec-row" + (r.id === recPick ? " on" : "")); b.dataset.id = r.id;
  const pics = recWorks(r).concat(recOf(r).pics || []), t = el("span","rec-th");
  if(pics.length){ const im = el("img"); im.src = pics[0].src; im.alt = ""; t.appendChild(im); } else t.textContent = recOf(r).title || "♡";
  b.appendChild(t);
  const x = el("span","rec-tx"); x.appendChild(el("b", null, recTitle(r)));
  x.appendChild(el("small", null, (r.artist || "還沒填畫師") + "　" + recWhen(r).slice(0,10)));
  x.appendChild(el("span","rec-st s" + STATUS.indexOf(r.status), r.status)); b.appendChild(x);
  b.onclick = ()=>{ recPick = r.id; renderStage(); };
  return b;
}
function recShot(list, i, onDel){
  const d = el("div","rec-pic"), im = el("img"); im.src = list[i].src; im.alt = im.title = list[i].name || "";
  im.onclick = ()=> showArt(list.map(x=>({ name:x.name || "圖片", src:x.src })), i, null); d.appendChild(im);
  const x = el("button","tiny","✕"); x.title = "拿掉這張"; x.onclick = ()=> ask("拿掉圖片","要拿掉這張嗎？", (list[i].name || "這張圖") + "\n按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。", onDel); d.appendChild(x);
  return d;
}
function recKoZh(box, r, ko){
  const zh = recZh(r, ko), t = el("div","form-two" + (zh ? "" : " one"));
  t.appendChild(el("div","kr", ko)); if(zh) t.appendChild(el("div","zh", zh)); box.appendChild(t);
}
function recCard(box, r, q, a){
  const c = el("div","form-card"), h = el("div","form-head"), n = el("div","form-name"), z = recZh(r, q);
  n.appendChild(el("b", null, z || q)); if(z) n.appendChild(el("span", null, q)); h.appendChild(n);
  if(a){ const b = el("button","mini","複製"); b.onclick = ()=> copyText(a, "已複製韓文"); h.appendChild(b); }
  c.appendChild(h);
  if(a) recKoZh(c, r, a); else c.appendChild(el("div","rec-none","（這題放的是圖片，在上面）"));
  box.appendChild(c);
}

/* 使用者貼的網址：沒寫 https:// 就補上；不是網址就回傳空的，不給開 */
function safeUrl(v){
  v = (v || "").trim(); if(!v || /\s/.test(v)) return "";
  if(!/^https?:\/\//i.test(v)){ if(/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(v) || !/^[^\/]+\.[^\/]{2,}/.test(v)) return ""; v = "https://" + v; }
  try{ return new URL(v).href; }catch(e){ return ""; }
}
/* 畫師連結、商品連結：打字的格子＋「打開」。委託單、手帳、月曆的計畫都用這個 */
function linkRow(o){
  const w = el("div","rec-links");
  [["畫師連結","artistUrl","CREPE 首頁、X、IG 的網址"],["商品連結","itemUrl","你下單的那個頁面"]].forEach(([t,k,ph])=>{
    const l = el("label"), a = el("a","rec-link","打開 ↗"), see = ()=>{ const u = safeUrl(o[k]); a.hidden = !u; if(u) a.href = u; else a.removeAttribute("href"); };
    a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", "打開" + t);
    l.appendChild(el("span", null, t)); l.appendChild(inp(o[k], v=>{ o[k] = v; }, { placeholder:ph, live:see })); see();
    const g = el("div","lk"); g.appendChild(l); g.appendChild(a); w.appendChild(g);
  });
  return w;
}
/* 再委託一次：把畫師、連結、角色帶到新的一筆 */
function recAgain(r){
  const n = { id:"x" + Date.now().toString(36), artist:r.artist, account:r.account, platform:r.platform, content:"", charIds:(r.charIds || []).slice(), amount:"", currency:r.currency, artistUrl:r.artistUrl || "", itemUrl:r.itemUrl || "",
    orderDate:todayStr(), dueDate:"", status:"洽談中", reviewed:false, note:"" };
  DB.commissions.unshift(n); recPick = n.id; saveDB(); renderStage(); toast("開了新的一筆，畫師和連結都帶過來了");
}

/* part：不寫是整張；手帳用 "l"、"r" 分成左右兩頁。加欄位加在這裡，手帳就會一起有 */
function recDetail(m, r, part){
  const d = recOf(r), works = recWorks(r), pics = d.pics || [];
  if(part !== "r"){
  const bk = el("button","mini rec-back","← 全部委託"); bk.onclick = ()=>{ recPick = ""; renderStage(); }; if(!part) m.appendChild(bk);

  const h = el("div","rec-head"), nm = el("div","rec-nm");
  if(d.title) nm.appendChild(el("span","rec-ti", d.title));
  nm.appendChild(inp(r.content, v=>{ r.content = v; const b = document.querySelector('.rec-row[data-id="' + r.id + '"] b'); if(b) b.textContent = recTitle(r); }, { placeholder:"幫這一單取個好認的名字" }));
  if(!part) h.appendChild(nm);
  h.appendChild(sel(r.status, STATUS, v=>{ r.status = v; }, { after:renderStage }));
  m.appendChild(h);

  /* 畫師直接在這裡打字，左邊清單跟著變 */
  const who = el("div","rec-who"), seeRow = ()=>{ const s = document.querySelector('.rec-row[data-id="' + r.id + '"]'); if(s) s.replaceChildren(...recRow(r).childNodes); };
  [["畫師", "artist", "畫師名字"], ["帳號", "account", "@帳號"]].forEach(([t,k,ph])=>{ const l = el("label"); l.appendChild(el("span", null, t)); l.appendChild(inp(r[k], v=>{ r[k] = v; }, { placeholder:ph, live:seeRow })); who.appendChild(l); });
  { const l = el("label"); l.appendChild(el("span", null, "預計送達")); l.appendChild(inp(etaOf(r), v=>{ r.eta = v; }, { type:"date" })); who.appendChild(l); }
  { const l = el("label"); l.appendChild(el("span", null, "完成日")); l.appendChild(inp((d.done || "").slice(0,10), v=>{ (r.rec = r.rec || {}).done = v; }, { type:"date" })); who.appendChild(l); }
  m.appendChild(who); m.appendChild(linkRow(r));

  const a = el("div","rec-acts");
  if(/^https?:/.test(d.link || "")){ const k = el("a","rec-link","打開 CREPE 申請書 ↗"); k.href = d.link; k.target = "_blank"; k.rel = "noopener"; a.appendChild(k); }
  const btn = (t, f, dis)=>{ const b = el("button","mini", t); b.onclick = f; b.disabled = !!dis; a.appendChild(b); return b; };
  btn("貼新的進度", ()=> recNew(r.id));
  btn("再委託一次", ()=> recAgain(r));
  btn("看記帳", ()=>{ ledMonth = null; ledPage = Math.floor(DB.commissions.indexOf(r) / LEDGER_PER); goTab("ledger"); });
  btn("刪除", ()=> delCommission(r));
  m.appendChild(a);

  const f = el("dl","rec-facts"), fact = (k,v)=>{ if(!v) return; const x = el("div"); x.appendChild(el("dt", null, k)); x.appendChild(el("dd", null, v)); f.appendChild(x); };
  fact("送出", recWhen(r)); fact("交稿期限", d.deadline); fact("完成", d.done);
  if(Number(r.amount)) fact("金額", (r.amount >= 1000 ? money(r.amount) : r.amount) + " " + (CURRENCIES.find(c=> c.v === r.currency) || {}).t + (r.currency === "TWD" ? "" : "（NT$" + money(toTwd(r)) + "）"));
  const ed = /^(\d+)회\s*\((\d+)회\)/.exec(d.edits || ""); fact("修改次數", ed ? ed[1] + " 次（剩 " + ed[2] + " 次）" : d.edits); fact("編號", d.refNo);
  m.appendChild(f);

  }
  const sec = (t, act, fn)=>{ const s = el("div","rec-sec"); s.appendChild(el("h4", null, t)); if(act){ const b = el("button","mini", act); b.onclick = fn; s.appendChild(b); } m.appendChild(s); };
  if(part !== "r"){
  sec("成品", "＋ 放成品", ()=>{ finTo = r.id; $("#finFile").click(); });
  if(works.length){
    const g = el("div","rec-pics big");
    works.forEach((w,i)=> g.appendChild(recShot(works, i, ()=>{ DB.finished.splice(DB.finished.indexOf(w),1); saveDB(); renderStage(); })));
    m.appendChild(g);
    const c = el("button","mini","複製 credit"); c.onclick = ()=> copyText(creditText(works[0]), "已複製 credit"); m.appendChild(c);
  }else m.appendChild(el("div","hint", r.status === "已完成" ? "把收到的成品放這裡，成品牆也會出現。" : "收到成品之後放這裡。"));

  sec("我送出的內容", "＋ 加圖", ()=>{ recPicTo = r; $("#recFile").click(); });
  if(pics.length){
    const g = el("div","rec-pics mine");
    pics.forEach((x,i)=> g.appendChild(recShot(pics, i, ()=>{ pics.splice(i,1); saveDB(); renderStage(); }))); m.appendChild(g);
  }
  if((d.asks || []).length) d.asks.forEach(x=> recCard(m, r, x.q, x.a));
  else m.appendChild(el("div","hint","還沒有。按「貼新的進度」，把委託頁的文字貼進來。"));

  }
  if(part === "l") return;
  if(d.agree || d.msg){ sec("畫師說的話"); [["談好的條件",d.agree],["交件時",d.msg]].forEach(([q,t])=>{ if(t) recCard(m, r, q, t); }); }
  sec("我寫的評價", d.review ? "複製" : "", ()=> copyText(recOf(r).review, "已複製評價"));
  m.appendChild(inp(d.review, v=>{ (r.rec = r.rec || {}).review = v; }, { multi:true, rows:3, placeholder:"交圖後的感想，可以先寫好再貼去評價" }));
  { const z = recZh(r, d.review); if(z) m.appendChild(el("div","hint", z)); }
  sec("時間軸", "＋ 記一筆", ()=>{ const t = new Date(), x = r.rec = r.rec || {}; (x.log = x.log || []).push({ at:calOf(t) + " " + calPad(t.getHours()) + ":" + calPad(t.getMinutes()), x:"" }); saveDB(); renderStage(); const n = [...document.querySelectorAll(".rec-tl .own input:not([type])")].pop() || [...document.querySelectorAll(".rec-tl .own input[type=text]")].pop(); if(n) n.focus(); });
  /* 貼上來的在 timeline，自己記的在 log。分開放，再貼一次進度才不會蓋掉 */
  const log = d.log || [], tl = (d.timeline || []).concat(log).sort((a,b)=> String(a.at || "").localeCompare(String(b.at || "")));
  if(tl.length){
    const o = el("ol","rec-tl");
    let day = "";                                  /* 同一天只寫一次日期 */
    tl.forEach(x=>{
      const [ymd, hm] = String(x.at || "").split(" ");
      if(ymd !== day){ day = ymd; o.appendChild(el("li","day", ymd.slice(5).replace("-","/").replace(/(^|\/)0/g,"$1"))); }
      const li = el("li"), s = el("div"); li.appendChild(el("time", null, hm || ""));
      if(log.includes(x)){
        li.className = "own"; s.appendChild(inp(x.x, v=>{ x.x = v; }, { placeholder:"發生什麼事，例如 收到草稿" }));
        const w = inp(ymd, v=>{ if(v) x.at = v + " " + (hm || "00:00"); }, { type:"date", onChangeOnly:true, after:renderStage }); w.setAttribute("aria-label","改日期"); s.appendChild(w);
        const del = el("button","tiny","✕"); del.setAttribute("aria-label","刪掉這一筆"); del.onclick = ()=>{ log.splice(log.indexOf(x), 1); saveDB(); renderStage(); }; s.appendChild(del);
      }else{
        const e = REC_EVENTS.find(k=> k[0].test(x.t)); li.title = x.t; s.appendChild(el("b", null, e ? e[1] : x.t));
        if(x.x){ s.appendChild(el("p", null, x.x)); const z = recZh(r, x.x); if(z) s.appendChild(el("p","zh", z)); }
      }
      li.appendChild(s); o.appendChild(li);
    });
    m.appendChild(o);
  }else m.appendChild(el("div","hint","貼上 CREPE 的進度會自動排好，也可以按「＋ 記一筆」自己寫。"));
  sec("角色"); m.appendChild(charPicker(r));
  sec("自己的筆記"); m.appendChild(inp(r.note, v=>{ r.note = v; }, { multi:true, rows:2, placeholder:"例如：交得很快，下次還想找" }));
}

/* ── 加一筆：貼文字＋丟圖 ─────────────────────────── */
let recPicTo = null;
/* 檔名跟時間軸上畫師交的檔案一樣，就先當成品 */
const recKind = (p, o)=> p.set ? p.kind : o.files.includes(p.file) ? "work" : p.kind;
const REC_KINDS = [{v:"ref",t:"附上的圖"},{v:"work",t:"成品"},{v:"chat",t:"對話截圖"}];
function recNew(id){ recMode = "list"; recPicTo = null; recDraft = { text:"", pics:[], to:id || "", link:"" }; renderStage(); const t = $(".rec-paste"); if(t) t.focus(); }
function recParsed(){ const o = parseCrepe(recDraft.text); if(!o.link) o.link = recDraft.link; return o; }

function recImport(){
  const w = el("div","rec-new scroller"), D = recDraft;
  const to = (DB.commissions || []).find(r=> r.id === D.to);
  w.appendChild(el("h3", null, to ? "更新「" + recTitle(to) + "」" : "加一筆委託紀錄"));
  w.appendChild(el("div","eyebrow","1. 委託頁的文字"));
  w.appendChild(el("div","hint","在 CREPE 那一單的頁面按 Ctrl＋A 全選、Ctrl＋C 複製，貼到下面。貼過的單再貼一次會更新進度。"));
  const ta = el("textarea","rec-paste"); ta.value = D.text; ta.rows = 8; ta.placeholder = "貼在這裡"; ta.disabled = !!recBusy;
  ta.oninput = ()=>{ D.text = ta.value; recSee(); }; w.appendChild(ta);
  w.appendChild(el("div","rec-see"));

  w.appendChild(el("div","eyebrow","2. 圖片（可以沒有）"));
  const dz = el("div","gen-drop rec-drop");
  const g = el("div","rec-pics");
  D.pics.forEach((p,i)=>{
    const c = el("div","rec-pic"), im = el("img"); im.src = p.src; im.alt = im.title = p.name; c.appendChild(im);
    const s = el("select"); REC_KINDS.forEach(k=>{ const o = el("option", null, k.t); o.value = k.v; o.selected = p.kind === k.v; s.appendChild(o); });
    s.className = "rec-kind"; s.onchange = ()=>{ p.kind = s.value; p.set = true; }; s.setAttribute("aria-label","這張是什麼"); c.appendChild(s);
    const x = el("button","tiny","✕"); x.title = "拿掉"; x.onclick = ()=>{ D.pics.splice(i,1); renderStage(); }; c.appendChild(x); g.appendChild(c);
  });
  if(D.pics.length) dz.appendChild(g);
  const pk = el("button","gen-addimg", D.pics.length ? "＋ 再加圖" : "＋ 選圖片，或直接 Ctrl＋V 貼上"); pk.onclick = ()=> $("#recFile").click(); dz.appendChild(pk);
  dz.ondragover = e=>{ e.preventDefault(); dz.classList.add("over"); }; dz.ondragleave = ()=> dz.classList.remove("over");
  dz.ondrop = e=>{ e.preventDefault(); e.stopPropagation(); recTakeFiles(e.dataTransfer.files); };
  w.appendChild(dz);
  const ft = el("div","rec-foot");
  const no = el("button", null, "取消"); no.onclick = ()=>{ recDraft = null; renderStage(); }; ft.appendChild(no);
  const cl = el("button", null, "清空"); cl.onclick = ()=>{ const was = { text:D.text, pics:D.pics.slice() }; if(!was.text && !was.pics.length) return; D.text = ""; D.pics = []; renderStage();
    const back = [...document.querySelectorAll(".rec-foot button")].find(b=> b.textContent === "清空"); if(back){ back.textContent = "↶ 復原"; back.onclick = ()=>{ if(!D.text) D.text = was.text; D.pics = was.pics.concat(D.pics); renderStage(); }; } }; ft.appendChild(cl);
  const yes = el("button","solid","存進紀錄"); yes.disabled = !!recBusy; yes.onclick = recSave; ft.appendChild(yes); w.appendChild(ft);
  queueMicrotask(recSee);
  return w;
}
/* 貼上之後馬上說讀到了什麼，存之前就能看出對不對 */
function recSee(){
  const box = $(".rec-see"); if(!box || !recDraft) return;
  const o = recParsed();
  document.querySelectorAll(".rec-kind").forEach((n,i)=>{ if(recDraft.pics[i]) n.value = recKind(recDraft.pics[i], o); });
  box.textContent = ""; if(!recDraft.text.trim()) return;
  if(!o.ok){ box.appendChild(el("div","form-warn","這段看不出是 CREPE 的委託頁。還是可以存，整段會原樣收進「我送出的內容」。")); return; }
  const old = (DB.commissions || []).find(r=> r.id === recDraft.to) || recMatch(o);
  const bits = [["畫師",[o.artist,o.account].filter(Boolean).join(" ")],["送出",o.applied],["金額",o.amount != null ? money(o.amount) + " P" : ""],["狀態",o.status],
    ["我填的",o.asks.length ? o.asks.length + " 題" : ""],["時間軸",o.timeline.length ? o.timeline.length + " 筆" : ""],["申請書連結",o.link ? "有" : ""]].filter(x=> x[1]);
  bits.forEach(([k,v])=>{ const s = el("span","rec-bit"); s.appendChild(el("small", null, k)); s.appendChild(document.createTextNode(v)); box.appendChild(s); });
  if(!o.artist && !(old && old.artist)) box.appendChild(el("div","form-warn","沒有讀到畫師的名字，可能是頁面沒有全選到。可以回去按 Ctrl＋A 再複製一次，或存好之後自己填。"));
  if(old) box.appendChild(el("div","hint","會更新這一單：" + recTitle(old) + (old.artist ? "（" + old.artist + "）" : "")));
}
function recTakeFiles(files){
  Array.from(files || []).filter(f=> /^image\//.test(f.type)).forEach(f=>{
    const box = recDraft, r = box ? null : recPicTo;
    shrinkImage(f, 1100, src=>{
      const p = { src:src, name:(f.name || "截圖").replace(/\.[^.]+$/, ""), file:f.name || "", kind:"ref" };
      if(box) box.pics.push(p);
      else if(r){ r.rec = r.rec || {}; (r.rec.pics = r.rec.pics || []).push({ src:p.src, name:p.name, kind:"ref" }); saveDB(); }
      renderStage();
    });
  });
}
document.addEventListener("paste", ev=>{
  if(!$(".rec-drop") || !recDraft || !ev.clipboardData) return;
  /* 純文字會掉連結，從網頁格式把申請書網址撿回來 */
  const m = /https?:\/\/[^"'<>\s]*crepe\.cm\/[^"'<>\s]*inquiries\/[^"'<>\s]+/.exec(ev.clipboardData.getData("text/html") || "");
  if(m) recDraft.link = m[0].replace(/&amp;/g, "&");
  const fs = Array.from(ev.clipboardData.files || []).filter(f=> /^image\//.test(f.type));
  if(fs.length && !ev.clipboardData.getData("text/plain")){ ev.preventDefault(); recTakeFiles(fs); }
});

function recSave(){
  const D = recDraft, o = recParsed(), txt = D.text.trim();
  if(!txt && !D.pics.length){ toast("先貼文字或放圖片", true); return; }
  let r = (DB.commissions || []).find(x=> x.id === D.to) || (o.ok ? recMatch(o) : null);
  const isNew = !r;
  if(isNew){
    r = { id:"x" + Date.now().toString(36), artist:"", account:"", platform:"CREPE", content:"", charIds:[], amount:"", currency:"P",
          orderDate:(o.applied || todayStr()).slice(0,10), dueDate:"", status:"已送出", reviewed:false, note:"" };
    (DB.commissions = DB.commissions || []).unshift(r);
  }
  const d = r.rec = r.rec || {};
  if(o.ok){
    if(o.artist) r.artist = o.artist; if(o.account) r.account = o.account;
    if(o.applied) r.orderDate = o.applied.slice(0,10);
    if(o.amount != null){ r.amount = o.amount; r.currency = "P"; }
    /* 只貼到一半（沒有時間軸）時，不要把已經完成的單改回「已送出」 */
    if(isNew || o.timeline.length || STATUS.indexOf(o.status) > STATUS.indexOf(r.status)) r.status = o.status;
    if(o.reviewed) r.reviewed = true;
    ["title","applied","done","deadline","edits","agree","msg","review","link","refNo"].forEach(k=>{ if(o[k]) d[k] = o[k]; });
    if(o.asks.length) d.asks = o.asks;
    if(o.timeline.length) d.timeline = o.timeline;
  }else if(txt) (d.asks = d.asks || []).push({ q:"신청 내용", a:txt });
  D.pics.forEach(p=>{
    if(recKind(p, o) === "work") recAddWork(r, p.src, p.name);
    else (d.pics = d.pics || []).push({ src:p.src, name:p.name, kind:p.kind });
  });
  recWorks(r).forEach(w=>{ if(!w.artist){ w.artist = r.artist; w.account = r.account; } });
  recDraft = null; recPick = r.id; saveDB(); renderStage(); toast(isNew ? "存好了，記帳也一起記了" : "更新好了");
}

/* ── 成品牆 ─────────────────────────────────────── */
const DIVIDERS = [
  {v:"cloud", t:"雲朵", s:"｡ﾟ☁︎｡⋆｡ ﾟ☁︎｡⋆｡ ﾟ☁︎｡"},
  {v:"heart", t:"愛心", s:"♡ ⋆ ｡ﾟ♡ ﾟ｡ ⋆ ♡"},
  {v:"flower",t:"花花", s:"❀ ⋆ ｡ﾟ❀ ﾟ｡ ⋆ ❀"}
];
const VIA = { "CREPE":"ᶜʳᵉᵖᵉ", "clibo":"ᶜˡⁱᵇᵒ" };

function creditText(w){
  const div = (DIVIDERS.find(d=> d.v === (w.divider || "heart")) || DIVIDERS[1]).s;
  const lines = [];
  lines.push(div);
  lines.push("ᵃʳᵗⁱˢᵗ ⁝ " + (w.artist || "작가님") +
             (w.account ? " (" + w.account + ")" : "") + " ♡");
  const via = VIA[w.platform];
  lines.push(via ? ("ᶜᵒᵐᵐⁱˢˢⁱᵒⁿᵉᵈ ᵛⁱᵃ " + via + " ✧")
                 : ("ᶜᵒᵐᵐⁱˢˢⁱᵒⁿᵉᵈ ✧" + (w.platform ? " " + w.platform : "")));
  lines.push(div);
  return lines.join("\n");
}

function recAddWork(r, src, name){
  (DB.finished = DB.finished || []).unshift({
    id: "w" + Date.now().toString(36) + Math.random().toString(36).slice(2,5),
    src: src, name: name, commissionId: r ? r.id : "",
    artist: r ? r.artist : "", account: r ? r.account : "", platform: r ? r.platform : "CREPE",
    divider: "heart", note: ""
  });
}
function addFinishedImage(file, id){
  shrinkImage(file, 1400, src=>{
    recAddWork((DB.commissions || []).find(r=> r.id === id), src, file.name.replace(/\.[^.]+$/, ""));
    finPage = 0; saveDB(); renderStage(); toast("已收進成品");
  });
}

function worksBody(){
  const wrap = el("div","gal");

  const bar = el("div","gal-bar");
  bar.appendChild(el("span","hint","點圖就會打開當時的委託單"));
  bar.appendChild(el("div","gap"));
  const up = el("button", null, "＋ 上傳成品"); up.className = "mini solid";
  up.onclick = ()=>{ finTo = ""; document.getElementById("finFile").click(); };
  bar.appendChild(up);
  wrap.appendChild(bar);

  const rows = DB.finished || [];
  const total = Math.max(1, Math.ceil(rows.length / 4));
  if(finPage >= total) finPage = total - 1;

  const grid = el("div","work-grid");
  if(!rows.length){
    grid.appendChild(el("div","gal-empty","還沒有成品。按右上角「＋ 上傳成品」開始。"));
  }
  rows.slice(finPage*4, finPage*4 + 4).forEach(w=>{
    const card = el("div","work-card");

    const thumb = el("div","work-thumb");
    const im = el("img"); im.src = w.src; im.alt = w.name;
    const job = (DB.commissions || []).find(r=> r.id === w.commissionId);
    im.onclick = ()=> job ? openRecord(job.id) : showArt(rows.map(x=>({name:x.name, src:x.src})), rows.indexOf(w), null);
    im.title = job ? "看當時的委託單" : "放大（還沒連到委託單）";
    if(job) im.style.cursor = "pointer";
    thumb.appendChild(im);
    card.appendChild(thumb);

    const form = el("div","work-form");
    const r0 = el("div","gal-row");
    r0.appendChild(el("span","k","關聯委託"));
    r0.appendChild(sel(w.commissionId,
      [{v:"",t:"未關聯"}].concat((DB.commissions || []).map(x=>({
        v:x.id, t:(x.artist || "未填畫師") + " · " + recTitle(x) + " · " + (x.orderDate || "")
      }))),
      v=>{
        w.commissionId = v;
        const src = (DB.commissions || []).find(x=> x.id === v);
        if(src){ w.artist = src.artist; w.account = src.account; w.platform = src.platform; }
        renderStage();
      }));
    form.appendChild(r0);

    if(job){ const go = el("button","mini solid","看委託單：" + recTitle(job)); go.onclick = ()=> openRecord(job.id); form.appendChild(go); }

    const r1 = el("div","gal-row");
    r1.appendChild(inp(w.artist, v=>{ w.artist = v; }, {placeholder:"畫師名", after:repaintCredit}));
    r1.appendChild(inp(w.account, v=>{ w.account = v; }, {placeholder:"@帳號", after:repaintCredit}));
    r1.appendChild(sel(w.platform, PLATFORMS, v=>{ w.platform = v; }, {after:renderStage}));
    form.appendChild(r1);

    const r2 = el("div","gal-row");
    r2.appendChild(el("span","k","分隔線"));
    r2.appendChild(sel(w.divider || "heart", DIVIDERS.map(d=>({v:d.v,t:d.t})),
      v=>{ w.divider = v; }, {after:renderStage}));
    r2.appendChild(el("div","gap"));
    const x = el("button","tiny","✕");
    x.onclick = ()=> ask("刪除成品","要刪掉這件成品嗎？", (w.name || "這件") + "\n按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。",
      ()=>{ const k = DB.finished.indexOf(w); if(k>=0) DB.finished.splice(k,1); saveDB(); renderStage(); });
    r2.appendChild(x);
    form.appendChild(r2);

    const cred = el("div","credit");
    const ch = el("div","credit-head");
    ch.appendChild(el("span","eyebrow","Credit"));
    ch.appendChild(el("div","gap"));
    const cb = el("button", null, "複製"); cb.className = "mini";
    cb.onclick = ()=> copyText(creditText(w), "已複製 credit");
    ch.appendChild(cb);
    cred.appendChild(ch);
    cred.appendChild(el("pre","credit-text", creditText(w)));
    form.appendChild(cred);

    card.appendChild(form);
    grid.appendChild(card);
  });
  wrap.appendChild(grid);

  if(total > 1) wrap.appendChild(pagerFor(total, finPage, p=>{ finPage = p; renderStage(); }));
  return wrap;
}
function repaintCredit(){ renderStage(); }

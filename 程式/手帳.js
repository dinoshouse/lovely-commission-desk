/* ============================================================
   手帳
   「委託紀錄」的另一種看法：一筆委託一個跨頁，左邊貼圖、右邊寫日記。
   往下是第二個跨頁，放委託單的全部欄位（評價、時間軸、期限…）。
   和委託單是同一筆資料，多出來的存在 r.diary：
     { text, mood, paper, tape, stick:[{ k, x, y }] }　x、y 是左頁或整本的比例 0–1
   圖片只是擺上去看，不裁切、不改圖。
   ============================================================ */
let bookEdit = false;
const BOOK_MOODS = ["超開心","很滿意","期待中","普通","等到焦慮","錢包空了"];
const BOOK_PAPERS = [["line","橫線"],["grid","方格"],["dot","點點"],["plain","空白"]];
const BOOK_TAPES = [["pink","粉紅"],["yellow","黃色"],["mint","薄荷"],["blue","淡藍"]];
const BOOK_STICKS = ["heart","star","cloud","moon","tulip","cat","letter","gift"];
const diaryOf = r=> Object.assign({ text:"", mood:"", paper:"line", tape:"pink", stick:[] }, r.diary || {});
function setDiary(r, o){ r.diary = Object.assign(diaryOf(r), o); }

function bookBody(){
  const all = (DB.commissions || []).slice().sort((a,b)=> recWhen(a).localeCompare(recWhen(b))), w = el("div","book-wrap scroller");
  if(!all.length){ w.appendChild(el("div","gal-empty","還沒有委託。到「委託單」加一筆，這裡就會多一頁。")); return w; }
  let i = all.findIndex(r=> r.id === recPick); if(i < 0) i = all.length - 1;
  const r = all[i], D = diaryOf(r), go = k=>{ recPick = all[k].id; renderStage(); };
  const bar = el("div","book-bar"), nav = (t, name, k)=>{ const b = el("button","mini", t); b.setAttribute("aria-label", name); b.disabled = k < 0 || k >= all.length; b.onclick = ()=> go(k); bar.appendChild(b); };
  nav("‹ 上一頁","上一頁", i-1); bar.appendChild(sel(r.id, all.map((x,k)=>({ v:x.id, t:(k+1) + "　" + recWhen(x).slice(0,10) + "　" + jobText(x) })), v=>{ recPick = v; }, { after:renderStage })); nav("下一頁 ›","下一頁", i+1);
  bar.appendChild(el("div","gap"));
  const ed = el("button","mini" + (bookEdit ? " solid" : ""), bookEdit ? "✓ 裝飾好了" : "✎ 裝飾"); ed.onclick = ()=>{ bookEdit = !bookEdit; renderStage(); }; bar.appendChild(ed); w.appendChild(bar);

  if(bookEdit){
    const t = el("div","book-tools"), pick = (name, list, cur, k)=>{ const g = el("div","bt-g"); g.appendChild(el("span", null, name)); list.forEach(([v,n])=>{ const b = el("button","tpl" + (cur === v ? " on" : ""), n); b.setAttribute("aria-pressed", cur === v); b.onclick = ()=>{ setDiary(r, { [k]:v }); saveDB(); renderStage(); }; g.appendChild(b); }); t.appendChild(g); };
    pick("紙", BOOK_PAPERS, D.paper, "paper"); pick("膠帶", BOOK_TAPES, D.tape, "tape");
    const g = el("div","bt-g"); g.appendChild(el("span", null, "貼紙"));
    BOOK_STICKS.forEach(k=>{ const b = el("button","bt-s"), im = el("img"); im.src = artSrc(k); im.alt = ""; b.setAttribute("aria-label","貼上" + k); b.appendChild(im);
      b.onclick = ()=>{ const n = D.stick.length; setDiary(r, { stick:D.stick.concat({ k, x:.18 + (n*.13) % .7, y:.1 + (n*.17) % .75 }) }); saveDB(); renderStage(); }; g.appendChild(b); });
    if(D.stick.length) g.appendChild(wipeBtn("清空貼紙", ()=> setDiary(r, { stick:[] })));
    t.appendChild(g); t.appendChild(el("div","hint","貼紙可以直接拖，按 ✕ 拿掉。")); w.appendChild(t);
  }

  const bk = el("div","book p-" + D.paper), L = el("div","pg pg-l"), R = el("div","pg pg-r"), d = recOf(r), when = recWhen(r).slice(0,10);
  /* 左頁：日期、圖片 */
  const dt = el("div","pg-date"); if(when){ dt.appendChild(el("b", null, +when.slice(5,7) + "." + +when.slice(8))); dt.appendChild(el("span", null, when.slice(0,4) + "　星期" + CAL_WEEK[calDate(when).getDay()])); const f = daysOf(when)[0]; if(f) dt.appendChild(el("em", null, f.t)); }
  L.appendChild(dt);
  const works = recWorks(r), pics = works.concat(d.pics || []), ph = el("div","pg-pics n" + Math.min(3, pics.length));
  pics.slice(0,3).forEach((x,k)=>{ const c = el("button","photo t-" + D.tape), im = el("img"); im.src = x.src; im.alt = x.name || "圖片"; c.appendChild(im); c.appendChild(el("span", null, k < works.length ? "成品" + (x.artist ? "　" + x.artist : "") : "參考圖")); c.onclick = ()=> showArt(pics.map(q=>({ name:q.name || "圖片", src:q.src })), k, null); ph.appendChild(c); });
  if(!pics.length){ const c = el("button","photo none t-" + D.tape,"＋ 放成品"); c.onclick = ()=>{ finTo = r.id; $("#finFile").click(); }; ph.appendChild(c); }
  L.appendChild(ph); if(pics.length > 3) L.appendChild(el("div","pg-more","還有 " + (pics.length-3) + " 張，在委託單裡"));
  /* 右頁：標題、小資訊、日記 */
  const h = inp(r.content, v=>{ r.content = v; }, { placeholder:"幫這一單取個名字", cls:"pg-ti" }); h.setAttribute("aria-label","名字"); R.appendChild(h);
  const f = el("dl","pg-facts"), fact = (k,v)=>{ if(!v) return; const x = el("div"); x.appendChild(el("dt", null, k)); x.appendChild(el("dd", null, v)); f.appendChild(x); };
  fact("畫師", [r.artist, r.account].filter(Boolean).join(" ")); fact("角色", (r.charIds || []).map(id=> (DB.characters.find(c=> c.id === id) || {}).name).filter(Boolean).join("、"));
  fact("狀態", r.status); fact(doneOf(r) ? "收到" : "預計送達", doneOf(r) || etaOf(r)); if(doneOf(r) && when) fact("等了", calGap(when, doneOf(r)) + " 天"); if(Number(r.amount)) fact("花了", "NT$" + money(toTwd(r))); R.appendChild(f);
  const md = el("div","pg-mood"); BOOK_MOODS.forEach(t=>{ const b = el("button","tpl" + (D.mood === t ? " on" : ""), t); b.setAttribute("aria-pressed", D.mood === t); b.onclick = ()=>{ setDiary(r, { mood:D.mood === t ? "" : t }); saveDB(); renderStage(); }; md.appendChild(b); }); R.appendChild(md);
  const ta = inp(D.text, v=> setDiary(r, { text:v }), { multi:true, rows:9, placeholder:"今天的心得：為什麼想委託、收到圖的心情、下次還想找這位畫師嗎…", cls:"pg-text" }); ta.setAttribute("aria-label","日記"); R.appendChild(ta);
  const see = el("button","mini","↓ 評價、時間軸、期限"); see.onclick = ()=> document.querySelector(".book-2").scrollIntoView({ behavior:"smooth", block:"start" }); R.appendChild(see);
  bk.appendChild(L); bk.appendChild(R);

  D.stick.forEach((s,k)=>{
    const n = el("div","stick"), im = el("img"); im.src = artSrc(s.k); im.alt = ""; im.draggable = false; n.appendChild(im); n.style.left = s.x*100 + "%"; n.style.top = s.y*100 + "%"; n.style.setProperty("--tilt", (k*37 % 30 - 15) + "deg");
    if(bookEdit){
      n.classList.add("edit"); const x = el("button","tiny","✕"); x.setAttribute("aria-label","拿掉貼紙"); x.onclick = ()=>{ setDiary(r, { stick:D.stick.filter(q=> q !== s) }); saveDB(); renderStage(); }; n.appendChild(x);
      n.onpointerdown = e=>{ if(e.target === x) return; e.preventDefault(); const b = bk.getBoundingClientRect(); let at = { x:s.x, y:s.y };
        const mv = q=>{ at = { x:Math.max(.03, Math.min(.97, (q.clientX-b.left)/b.width)), y:Math.max(.03, Math.min(.97, (q.clientY-b.top)/b.height)) }; n.style.left = at.x*100 + "%"; n.style.top = at.y*100 + "%"; };
        const up = ()=>{ removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); if(at.x !== s.x || at.y !== s.y){ s.x = at.x; s.y = at.y; setDiary(r, { stick:D.stick }); saveDB(); } };
        addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up); };
    }
    bk.appendChild(n);
  });
  w.appendChild(bk);
  /* 第二個跨頁：委託單的全部欄位，和委託單共用 recDetail */
  const b2 = el("div","book book-2 p-" + (D.paper === "line" ? "plain" : D.paper)), l2 = el("div","pg rec-main"), r2 = el("div","pg rec-main");
  recDetail(l2, r, "l"); recDetail(r2, r, "r"); b2.appendChild(l2); b2.appendChild(r2); w.appendChild(b2);
  return w;
}

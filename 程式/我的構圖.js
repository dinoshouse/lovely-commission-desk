/* ============================================================
   我的構圖
   擺好的構圖一直都有自動存，這裡把它們排成看得到的小圖。
   構圖板：點一張就打開那一張。我要委託：點一張，就把它複製進這次的構圖，原本那張不會動。
   ============================================================ */
const boardBusy = b=> !!((b.figures || []).length || (b.notes || []).length || b.bg);
const _bdPic = new Map(); let _bdWait = 0;
/* 小圖：只畫小人，很小一張，畫過的先留著 */
function bdSig(b){ return JSON.stringify([b.figures, b.ratio, b.shot, b.figAlpha]); }
function bdDraw(b){
  const r = ratioOf(b), k = 200/Math.max(r.w, r.h), cv = document.createElement("canvas"); cv.width = Math.round(r.w*k); cv.height = Math.round(r.h*k);
  const hov = DOLL_UI.showHover; dollsOf(b); c2DrawDolls(Object.assign({}, b, { bg:null }), cv.getContext("2d"), cv.width, cv.height, null); DOLL_UI.showHover = hov;
  return cv.toDataURL("image/png");
}
/* 一次畫一張，畫面才不會卡；畫完把大畫布補回來（兩邊共用同一組小人） */
function bdFill(){
  clearTimeout(_bdWait);
  _bdWait = setTimeout(()=>{
    const im = Array.from(document.querySelectorAll("img.bd-im")).find(i=>{ const b = boardsAll().find(x=> x.id === i.dataset.b), h = b && _bdPic.get(b.id); return b && !(h && h.sig === bdSig(b)); });
    if(!im) return;
    if(document.querySelector(".c2-frame.drag")){ bdFill(); return; }
    const b = boardsAll().find(x=> x.id === im.dataset.b), sig = bdSig(b); let u = "";
    try{ u = bdDraw(b); }catch(e){ console.warn(e); }
    _bdPic.set(b.id, { sig, url:u }); if(u) im.src = u;
    c2Paint(); bdFill();
  }, 120);
}
function bdCard(b, on, fn){
  const x = el("button","bd-card" + (on ? " on" : "")), p = el("span","bd-pic"), im = el("img","bd-im"), r = ratioOf(b), h = _bdPic.get(b.id);
  x.setAttribute("aria-pressed", on ? "true" : "false"); x.title = b.name || "未命名"; p.style.aspectRatio = r.w + " / " + r.h;
  if(b.bg){ const g = el("img","bd-bg"); g.src = b.bg; g.alt = ""; p.appendChild(g); }
  im.dataset.b = b.id; im.alt = ""; if(h && h.url) im.src = h.url; p.appendChild(im);
  const w = el("span","bd-box"); w.appendChild(p); x.appendChild(w); x.appendChild(el("b", null, b.name || "未命名")); x.onclick = fn; return x;
}
/* 構圖板左邊最上面那一塊 */
function bdShelf(P, b){
  const d = c2Fold(P, "mine", "我的構圖（" + boardsAll().length + "）", true), g = el("div","bd-list");
  d.appendChild(el("div","hint","擺好會自動存在這裡，不用按存檔。"));
  boardsAll().forEach(x=> g.appendChild(bdCard(x, x === b, ()=>{ DB.boardId = x.id; _c2sel = ""; saveDB(); renderStage(); }))); d.appendChild(g);
  const nm = inp(b.name, v=>{ b.name = v; const t = g.querySelector(".on b"); if(t) t.textContent = v || "未命名"; }, { placeholder:"構圖名稱" }); nm.setAttribute("aria-label","構圖名稱"); d.appendChild(nm);
  const r = el("div","bd-act"), add = (t, fn)=>{ const z = el("button","mini", t); z.onclick = fn; r.appendChild(z); };
  add("＋ 新的", ()=>{ newBoardSilent(); _c2sel = ""; saveDB(); renderStage(); });
  add("複製一份", ()=>{ const n = JSON.parse(JSON.stringify(b)); n.id = "b" + Date.now().toString(36); n.name = (b.name || "構圖") + "（複製）"; delete n.jobId; boardsAll().unshift(n); DB.boardId = n.id; _c2sel = ""; saveDB(); renderStage(); toast("複製好了，改這張不會動到原本的"); });
  add("刪掉", ()=> ask("刪除構圖","要刪掉「" + (b.name || "未命名") + "」嗎？","刪了就救不回來。", ()=>{ boardsAll().splice(boardsAll().indexOf(b),1); DB.boardId = ""; _c2sel = ""; saveDB(); renderStage(); }));
  d.appendChild(r); bdFill(); return d;
}
/* 我要委託第 5 步：拿存過的來用 */
function bdPickFlow(P, b){
  const list = boardsAll().filter(x=> x !== b && boardBusy(x)); if(!list.length) return;
  const d = c2Fold(P, "use", "用存過的構圖（" + list.length + "）", false), g = el("div","bd-list");
  d.appendChild(el("div","hint","點一張就套用到這次，原本那張不會動。按錯可以按「↶ 復原」。"));
  list.forEach(x=> g.appendChild(bdCard(x, false, ()=>{ bdUse(x, b); }))); d.appendChild(g);
  d.addEventListener("toggle", ()=>{ if(d.open) bdFill(); }); if(d.open) bdFill();
}
/* 把 a 的內容複製到 b，小人換成這次的角色：先配同性別的，再照順序 */
function bdUse(a, b){
  const f = FL(), n = JSON.parse(JSON.stringify(a)), left = flowChars().slice(), t = Date.now().toString(36);
  n.figures.forEach((x,i)=>{ x.id = "f" + t + "u" + i; });
  const sexOf = c=> /男/.test(c.sex || "") ? "m" : "f", put = [], give = (x, c)=>{ left.splice(left.indexOf(c), 1); x.done = 1; x.charId = c.id; x.name = c.name; if(x.type === "q") x.sex = sexOf(c); else x.type = x.sex = sexOf(c); put.push(x.id); };
  n.figures.forEach(x=>{ const c = left.find(c=> c.id === x.charId); if(c) give(x, c); });
  n.figures.forEach(x=>{ const c = !x.done && left.find(c=> sexOf(c) === (x.type === "q" ? x.sex : x.type)); if(c) give(x, c); });
  n.figures.forEach(x=>{ if(!x.done && left.length) give(x, left[0]); });
  n.figures.forEach((x,i)=>{ if(!x.done){ x.charId = ""; x.name = "人 " + (i+1); } delete x.done; });
  ["bg","bgOpacity","bgHide","figures","notes","notesHide","ratio","shot","figAlpha"].forEach(k=>{ if(n[k] === undefined) delete b[k]; else b[k] = n[k]; });
  left.forEach(c=> put.push(c2PutFigure(b, c).id));
  f.put = put; f.boardType = f.type; _c2sel = b.figures[0] ? b.figures[0].id : "";
  saveDB(); c2Paint(); c2PaintPanel(); toast("套用好了，可以再調整");
}

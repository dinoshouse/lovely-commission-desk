/* ============================================================
   要一起傳的圖
   訊息貼不了圖，所以把這次的圖排在一起：角色、構圖、其他參考圖。
   按「複製圖」就把那一張放進剪貼簿，到畫師的表格或聊天室貼上；再按一次換下一張。
   複製的是整張圖，只縮到長邊 1200。全程在這台裝置上，不會傳出去。
   ============================================================ */
/* file 是存檔用的名字，畫師會看到，所以不寫角色名。
   這次有哪些圖：{kind,name,src} 或 {kind,name,make}，make 是現畫的（構圖） */
function cpPool(){
  const f = FL(), l = lang().v, out = [], ai = m=> m && m.isAI ? say(SH.ai, l) : "";
  flowChars().forEach((c,i,cs)=> sheetPics("req", c).forEach(a=> out.push({ key:"c:" + c.id + ":" + a.key, kind:"char", src:a.src, name:c.name, file:whoW(c, cs).tw, cap:ai(a.m), char:c })));
  flowChars().forEach((c,i,cs)=> fitOn("req", c).forEach((p,n)=> out.push({ key:"w:" + c.id + ":" + (p.id || n), kind:"wear", src:p.src, name:c.name + "的服裝", file:whoW(c, cs).tw + "_服裝", cap:ai(p), char:c })));
  const b = flowBoardNow(); if(b && !f.skipBoard) out.push({ key:"comp", kind:"comp", make:()=> c2Canvas(b), sig:JSON.stringify(b), name:"構圖", cap:"" });
  (f.others || []).forEach(o=>{ o.id = o.id || "o" + Date.now().toString(36) + Math.random().toString(36).slice(2,6); out.push({ key:o.id, kind:"other", src:o.src, name:o.kind || o.note || "其他參考圖", cap:[othersText(o, l), ai(o)].filter(Boolean).join(" · ") }); });
  return out;
}
/* 先把圖準備好，按下去才能馬上複製。{url,blob,p}，p 等它準備完 */
const cpData = new Map(); let cpBoard = null;
function cpReady(p){
  if(p.make && cpBoard && cpBoard.sig === p.sig) return cpBoard;
  if(!p.make && cpData.has(p.src)) return cpData.get(p.src);
  const x = { url:"", blob:null, sig:p.sig }; if(p.make) cpBoard = x; else cpData.set(p.src, x);
  x.p = (async()=>{
    let cv = p.make ? await p.make() : null;
    if(!cv){
      const im = await shLoad(p.src); if(!im || !im.width) return;
      const k = Math.min(1, 1200/Math.max(im.width, im.height)); cv = document.createElement("canvas"); cv.width = Math.round(im.width*k); cv.height = Math.round(im.height*k);
      const c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, cv.width, cv.height);
    }
    x.blob = await new Promise(ok=> cv.toBlob(ok, "image/png")); if(x.blob) x.url = URL.createObjectURL(x.blob);
  })().catch(()=>{});
  return x;
}
const cpShow = (im, p)=>{ const x = cpReady(p); if(x.url || p.src) im.src = x.url || p.src; x.p.then(()=>{ if(x.url) im.src = x.url; }); };
async function cpCopyOne(p){
  const x = cpReady(p); if(!x.blob) await x.p;
  try{ await navigator.clipboard.write([new ClipboardItem({ "image/png":x.blob })]); toast("已複製「" + p.name + "」的圖，去貼給畫師"); return true; }
  catch(e){ toast("這裡不能直接複製圖片。在圖上按右鍵（手機長按），選「複製圖片」", true); return false; }
}
/* 按一次複製一張，下一次換下一張 */
const cpTurn = new Map();
function cpNext(id, pics, label){
  const b = el("button","mini"), at = ()=> (cpTurn.get(id) || 0) % pics.length;
  const show = ()=>{ b.textContent = label + (pics.length > 1 ? " " + (at() + 1) + "／" + pics.length : ""); b.title = pics[at()].name; }; show();
  b.onclick = async()=>{ b.disabled = true; if(await cpCopyOne(pics[at()])) cpTurn.set(id, at() + 1); b.disabled = false; show(); };
  return b;
}
/* 貼不上的時候：照順序編號存下來再上傳 */
async function cpSave(pics){
  let n = 0;
  for(const [i,p] of pics.entries()){
    const x = cpReady(p); await x.p; const own = p.src && picBlob(p.src), keep = own && { "image/jpeg":"jpg", "image/png":"png", "image/gif":"gif" }[own.type], b = keep ? own : x.blob; if(!b) continue;
    if(await saveFile(b, (i+1) + "_" + (p.file || p.name).replace(/[\\\/:*?"<>|]/g, "") + "." + (keep || "png")) === false) break;
    n++; if(i < pics.length - 1) await new Promise(ok=> setTimeout(ok, 350));
  }
  toast(n ? "存了 " + n + " 張圖，可以上傳給畫師" : "沒有存到圖", !n);
}
/* 「我要委託」最後一步左邊那一塊 */
function cpBox(){
  const pics = cpPool(); if(!pics.length) return null;
  const box = el("div","cp"), hd = el("div","sheet-hd"); hd.appendChild(el("b", null, "要一起傳的圖")); hd.appendChild(el("span", null, pics.length + " 張")); box.appendChild(hd);
  const g = el("div","cp-row"); pics.forEach(p=>{ const b = el("button"), im = el("img"); im.alt = p.name; cpShow(im, p); b.title = "複製「" + p.name + "」"; b.setAttribute("aria-label", b.title); b.appendChild(im); b.onclick = ()=> cpCopyOne(p); g.appendChild(b); }); box.appendChild(g);
  const r = el("div","cp-act"); r.appendChild(cpNext("flow", pics, "複製圖")); const s = el("button","mini","↓ 存圖"); s.title = "貼不上的時候，存下來再上傳"; s.onclick = ()=> cpSave(pics); r.appendChild(s); box.appendChild(r);
  box.appendChild(el("div","hint","文字貼好後，按「複製圖」再貼上，一次一張，會自動換下一張。角色要用哪張圖，在「預覽委託需求」裡選。"));
  return box;
}

/* ============================================================
   服裝的圖和圖源
   每套服裝可以放幾張參考圖，每張記「圖源」：網址，或是誰畫的、哪裡看到的。
   存在 outfit.pics：{id,src,by,isAI}，by 就是圖源。
   角色的「服裝」頁、「我要委託」選衣服、要一起傳的圖、委託需求圖和角色卡都用這一份。
   ============================================================ */
const FIT_MAX = 4, FIT_W = W("의상 참고","衣装の参考","Outfit reference","服装参考","服裝參考"), FIT_BY = W("출처 : ","出典：","Source: ","来源：","圖源：");
/* 是網址才回傳。沒打 https:// 的也認得，和委託紀錄的連結同一套規則 */
const fitUrl = t=> safeUrl(t);
const fitPics = o=> (o && o.pics) || [];
function fitAdd(o, files){
  const list = Array.from(files || []).filter(x=> /^image\//.test(x.type)), a = o.pics = o.pics || [];
  if(!list.length){ toast("這裡要放圖片", true); return; }
  const go = list.slice(0, Math.max(0, FIT_MAX - a.length)); if(go.length < list.length) toast("一套最多放 " + FIT_MAX + " 張", true);
  Promise.all(go.map(x=> shrinkImage(x, 1200, src=> a.push({ id:"g" + picId(), src, by:"" })))).then(()=>{ saveDB(); renderStage(); });
}
/* 圖源是網址就變成可以點的 */
function fitLink(t){
  const u = fitUrl((t || "").trim()); if(!u) return null;
  const a = el("a","fit-link","↗ 打開"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; return a;
}
/* 服裝卡片裡的那一塊。不用按「編輯」就能放 */
function fitPicBox(c, o){
  const box = el("div","fit-pics"), a = fitPics(o);
  a.forEach((p,i)=>{
    const r = el("div","fit-row"), b = el("button","fit-th"), im = el("img"); im.src = p.src; im.alt = (o.name || "服裝") + "參考圖 " + (i+1); b.title = "放大看"; b.appendChild(im);
    b.onclick = ()=> showArt(a.map(x=>({ name:o.name || "服裝", src:x.src })), i, c); r.appendChild(b);
    const d = el("div"), by = inp(p.by, v=>{ p.by = v; }, { placeholder:"圖源：貼網址，或寫誰畫的" }); by.setAttribute("aria-label","圖源");
    const ln = el("div","fit-act"), show = ()=>{ const old = ln.querySelector("a"), n = fitLink(p.by); if(old) old.remove(); if(n) ln.prepend(n); };
    by.addEventListener("change", ()=>{ p.by = by.value; show(); });
    ln.appendChild(chk(p.isAI, "AI 生成", v=>{ p.isAI = v; }));
    const x = el("button","mini","✕"); x.title = "拿掉這張"; x.setAttribute("aria-label","拿掉這張"); x.onclick = ()=>{ a.splice(i,1); saveDB(); renderStage(); }; ln.appendChild(x);
    show(); d.appendChild(by); d.appendChild(ln); r.appendChild(d); box.appendChild(r);
  });
  if(a.length < FIT_MAX){
    const f = el("input"); f.type = "file"; f.accept = "image/*"; f.multiple = true; f.hidden = true; f.onchange = ()=> fitAdd(o, f.files);
    const b = el("button","mini fit-add", a.length ? "＋ 再放一張" : "＋ 放圖片"); b.onclick = ()=> f.click(); box.appendChild(f); box.appendChild(b);
  }
  box.ondragover = e=>{ e.preventDefault(); e.stopPropagation(); box.classList.add("over"); };
  box.ondragleave = ()=> box.classList.remove("over");
  box.ondrop = e=>{ e.preventDefault(); e.stopPropagation(); box.classList.remove("over"); fitAdd(o, e.dataTransfer.files); };
  return box;
}
/* 新增一套，直接打開編輯 */
function fitNew(c){
  (c.outfits = c.outfits || []).push({ id:"o" + Date.now().toString(36), name:"新造型", zh:"", ko:"" });
  editing = true; saveDB(); renderStage();
}
/* 這次選的那一套 */
function fitNow(c){ const v = (FL().wear[c.id] || {}).v || ""; return v.startsWith("o:") ? (c.outfits || []).find(x=> "o:" + x.id === v) : null; }
/* 圖上、訊息裡要放的：委託只放這次選的那套，角色卡放全部 */
function fitOn(kind, c){ return kind === "card" ? (c.outfits || []).flatMap(fitPics).slice(0, 8) : fitPics(fitNow(c)); }
const fitBox = (kind, c)=> kind === "card" ? (c.card = c.card || {}) : FL();
const fitShow = (kind, c)=> fitBox(kind, c).noFit ? [] : fitOn(kind, c);
/* 圖上寫的圖源。網址太長就縮短，完整的在訊息裡 */
function fitSay(t){ t = (t || "").trim(); if(fitUrl(t)) t = t.replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, ""); return t.length > 44 ? t.slice(0, 43) + "…" : t; }
/* 訊息裡的圖源：只放網址，畫師可以點 */
function fitLines(c){ return fitOn("req", c).map(p=> fitUrl((p.by || "").trim())).filter(Boolean).map(u=> pairW(FIT_W, W(u,u,u,u,u))); }
/* 畫進委託需求圖、角色卡：一排最多四張，一張一格，下面寫圖源 */
async function fitDraw(kind, c, y, k){
  const got = []; for(const p of fitShow(kind, c)){ const im = await shLoad(p.src); if(im && im.width) got.push([p, im]); }
  if(!got.length) return y;
  y += k.label(say(FIT_W, k.l), SH_P, y) + 8; const per = Math.max(3, Math.min(4, got.length)), w = (k.IN - SH_GAP*(per-1))/per;
  for(let i = 0; i < got.length; i += per){
    const hs = got.slice(i, i + per).map(([p,im],n)=>{ const X = SH_P + n*(w + SH_GAP), z = Math.min(w/im.width, 560/im.height), by = fitSay(p.by);
      let h = k.photo(im, X, y, im.width*z, im.height*z, { ai:!!p.isAI }); if(by) h += k.text(say(FIT_BY, k.l) + by, X, y + h, w, 24, { c:"#4a4e57", lh:1.45 }); return h; });
    y += Math.max(...hs) + 26;
  }
  return y + 8;
}

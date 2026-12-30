/* ============================================================
   其他參考圖
   不屬於哪個角色的圖：道具、背景、動物、姿勢……每張可以寫一句說明。
   存在 DB.flow.others：{src,kind,note,by,isAI}。「我要委託」最後一步和委託需求預覽共用這一塊。
   ============================================================ */
const OTHERS_W = W("기타 참고 이미지","その他の参考画像","Other references","其他参考图","其他參考圖"), OTHERS_MAX = 6;
/* 現成的說法，會自動換成畫師的語言。存的是中文，已經有的不要改 */
const OTHERS_KIND = [
  W("소품","小物","Props","道具","道具"), W("배경","背景","Background","背景","背景"), W("동물","動物","Animal","动物","動物"),
  W("포즈","ポーズ","Pose","姿势","姿勢"), W("표정","表情","Expression","表情","表情"), W("의상 디테일","衣装のディテール","Outfit details","服装细节","服裝細節"),
  W("헤어스타일","髪型","Hairstyle","发型","髮型"), W("색감","色味","Color mood","色调","色調"), W("분위기","雰囲気","Mood","氛围","氣氛")
];
/* 說明要怎麼寫在圖上：現成的有各國語言，自己打的照原樣 */
function othersSay(t){ return t; }
function othersText(o, l){ const k = OTHERS_KIND.find(x=> x.tw === o.kind), n = (o.note || "").trim(); return [k ? say(k, l) : "", n ? othersSay(n, l) : ""].filter(Boolean).join(" : "); }
function othersMiss(){ return lang().v !== "tw" && (FL().others || []).some(o=> (o.note || "").trim()) ? ["「其他參考圖」自己打的說明不會翻譯。可以改選「這是什麼」裡現成的，或直接打" + lang().t + "。"] : []; }
function othersAdd(files, done){
  const f = FL(), list = Array.from(files || []).filter(x=> /^image\//.test(x.type)), a = f.others = f.others || [];
  if(!list.length){ toast("這裡要放圖片", true); return; }
  const go = list.slice(0, Math.max(0, OTHERS_MAX - a.length)); if(go.length < list.length) toast("最多放 " + OTHERS_MAX + " 張", true);
  let n = go.length;
  go.forEach(x=> shrinkImage(x, 1200, src=>{ a.push({ src, note:"" }); if(!--n){ saveDB(); done(); } }));
}
/* 說明打完之後要做的事。這一版沒有 */
function othersTyped(){}
/* done：圖有增減時重畫；typed：說明或畫師改了，等離開那一格才翻譯、更新預覽 */
function othersBox(done, typed){
  const f = FL(), a = f.others || [], box = el("div","others");
  const hd = el("div","sheet-hd"); hd.appendChild(el("b", null, "其他參考圖")); hd.appendChild(el("span", null, a.length ? a.length + "／" + OTHERS_MAX + " 張" : "道具、背景、動物都可以")); box.appendChild(hd);
  a.forEach((o,i)=>{
    const r = el("div","others-row"), im = el("img"); im.src = o.src; im.alt = o.note || "其他參考圖"; r.appendChild(im);
    const d = el("div"), kind = sel(o.kind || "", [{ v:"", t:"這是什麼？（可以不選）" }].concat(OTHERS_KIND.map(k=> k.tw)), v=>{ o.kind = v; typed(); }, { cls:"others-kind" }), note = inp(o.note, v=>{ o.note = v; }, { placeholder:"再補一句說明（可以空著）" }), by = inp(o.by, v=>{ o.by = v; }, { placeholder:"誰畫的／誰拍的（可以空著）" });
    kind.setAttribute("aria-label","這是什麼"); note.setAttribute("aria-label","補充說明"); by.setAttribute("aria-label","誰畫的或誰拍的");
    note.onchange = ()=>{ typed(); othersTyped(typed); }; by.onchange = typed;
    d.appendChild(kind); d.appendChild(note); d.appendChild(by); d.appendChild(chk(o.isAI, "這張是 AI 生成的", v=>{ o.isAI = v; typed(); })); r.appendChild(d);
    const x = el("button","mini","✕"); x.title = "拿掉這張"; x.setAttribute("aria-label","拿掉這張"); x.onclick = ()=>{ a.splice(i,1); saveDB(); done(); }; r.appendChild(x);
    box.appendChild(r);
  });
  if(a.length < OTHERS_MAX){
    const p = el("input"); p.type = "file"; p.accept = "image/*"; p.multiple = true; p.hidden = true; p.onchange = ()=> othersAdd(p.files, done);
    const b = el("button","mini others-add","＋ 加其他參考圖"); b.onclick = ()=> p.click(); box.appendChild(p); box.appendChild(b);
  }
  box.ondragover = e=>{ e.preventDefault(); e.stopPropagation(); box.classList.add("over"); };
  box.ondragleave = ()=> box.classList.remove("over");
  box.ondrop = e=>{ e.preventDefault(); e.stopPropagation(); box.classList.remove("over"); othersAdd(e.dataTransfer.files, done); };
  box._add = fs=> othersAdd(fs, done);
  return box;
}
/* 預覽開著時貼上圖片，放進這裡，不要跑到後面的表格截圖去 */
document.addEventListener("paste", ev=>{
  const box = document.querySelector(".sheet .others"); if(!box) return;
  const fs = Array.from((ev.clipboardData && ev.clipboardData.files) || []).filter(x=> /^image\//.test(x.type)); if(!fs.length) return;
  ev.preventDefault(); ev.stopImmediatePropagation(); box._add(fs);
}, true);
/* 畫進委託需求圖：一排三張，一張一格，下面寫說明 */
async function othersDraw(y, k){
  const got = []; for(const o of FL().others || []){ const im = await shLoad(o.src); if(im && im.width) got.push([o, im]); }
  if(!got.length) return y;
  y += k.label(say(OTHERS_W, k.l), SH_P, y) + 8; const w = (k.IN - SH_GAP*2)/3;
  for(let i = 0; i < got.length; i += 3){
    const hs = got.slice(i, i+3).map(([o,im],n)=>{ const X = SH_P + n*(w + SH_GAP), z = Math.min(w/im.width, 520/im.height), t = othersText(o, k.l);
      let h = k.photo(im, X, y, im.width*z, im.height*z, { by:(o.by || "").trim(), ai:!!o.isAI }); if(t) h += k.text(t, X, y + h, w, 26, { lh:1.5 }); return h; });
    y += Math.max(...hs) + 30;
  }
  return y + 14;
}

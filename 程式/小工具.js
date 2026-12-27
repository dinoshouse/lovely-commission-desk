/* ============================================================
   小工具
   整個網站共用的小功能：抓元素、跳提示、確認視窗、複製文字。
   ============================================================ */

const $  = (s,r)=>(r||document).querySelector(s);
const el = (t,c,x)=>{const n=document.createElement(t); if(c)n.className=c; if(x!=null)n.textContent=x; return n;};
const esc = s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 用這台裝置的日期。toISOString 是國際時間，台灣早上 8 點前會變成昨天 */
const todayStr = ()=>{ const d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); };

let toastT=null;
function toast(msg,bad){
  const t=$("#toast"); t.textContent=msg;
  t.dataset.on="1"; t.dataset.tone = bad?"bad":"ok";
  clearTimeout(toastT); toastT=setTimeout(()=>{t.dataset.on="0";},2500);
}
/* onYes 給 null 就是純通知，只留一顆「知道了」。
   以前「關於」把取消鈕藏起來卻沒有還原，之後每個對話框都少一顆按鈕。 */
function ask(eyebrow,title,body,onYes){
  $("#dlgEyebrow").textContent=eyebrow; $("#dlgTitle").textContent=title; $("#dlgBody").textContent=body;
  $("#dlgNo").hidden = !onYes;
  $("#dlgYes").textContent = onYes ? "確定" : "知道了";
  const sc=$("#scrim"); sc.dataset.on="1";
  const close=()=>{sc.dataset.on="0"; $("#dlgYes").onclick=null; $("#dlgNo").onclick=null;};
  $("#dlgYes").onclick=()=>{close(); onYes&&onYes();};
  $("#dlgNo").onclick=close;
}
async function copyText(text, ok){
  try{
    if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(text); }
    else{
      const ta=document.createElement("textarea");
      ta.value=text; ta.style.cssText="position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select(); const done=document.execCommand("copy"); ta.remove(); if(!done) throw 0;
    }
    toast(ok||"已複製"); return true;
  }catch(e){ toast("複製失敗，請手動選取文字",true); return false; }
}
function tint(hex,amt){
  try{
    const n=parseInt(hex.slice(1),16);
    const r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));
    return "#"+((r<<16)|(g<<8)|b).toString(16).padStart(6,"0");
  }catch(e){ return hex; }
}
const grad = c => "linear-gradient(150deg,"+tint(c,34)+","+c+" 55%,"+tint(c,-26)+")";

/* 把使用者選的圖片縮小，交回可以直接顯示、也會自動存檔的網址。
   maxSide 是長邊的上限（像素）。優先用 WebP；iPhone 存不了 WebP，
   就看有沒有透明背景：有的存 PNG，沒有的存 JPEG，才不會大好幾倍。
   一次選很多張時一張一張來，手機才不會當掉。 */
let shrinkQ = Promise.resolve();
function shrinkImage(file, maxSide, done){
  const job = shrinkQ.then(()=> shrinkOne(file, maxSide)).catch(()=>{ toast("「" + (file.name || "這個檔案") + "」讀不起來", true); return null; });
  shrinkQ = job;
  return job.then(b=>{ if(b) done(picNew(b)); return !!b; });
}
async function shrinkOne(file, maxSide){
  const u = URL.createObjectURL(file), cv = document.createElement("canvas");
  try{
    const im = await new Promise((ok,no)=>{ const i = new Image(); i.onload = ()=> ok(i); i.onerror = no; i.src = u; });
    const sc = Math.min(1, maxSide / Math.max(im.width, im.height));
    cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    const to = (t,q)=> new Promise(ok=> cv.toBlob(ok, t, q));
    let b = await to("image/webp", .86);
    if(!b || b.type !== "image/webp") b = await to(hasAlpha(cv) ? "image/png" : "image/jpeg", .88);
    if(!b) throw new Error("empty");
    return b;
  }finally{ URL.revokeObjectURL(u); cv.width = cv.height = 0; }
}
function hasAlpha(cv){
  const s = document.createElement("canvas"); s.width = s.height = 128;
  const x = s.getContext("2d"); x.drawImage(cv, 0, 0, 128, 128);
  const d = x.getImageData(0, 0, 128, 128).data;
  for(let i = 3; i < d.length; i += 4) if(d[i] < 250) return true;
  return false;
}

/* ── 表單元件 ────────────────────────────────────────
   各分頁共用。輸入時只存檔、不重畫，游標才不會跳掉。 */
function inp(value, onSave, opts){
  opts = opts || {};
  const n = el(opts.multi ? "textarea" : "input");
  if(!opts.multi) n.type = opts.type || "text";
  n.value = value == null ? "" : value;
  if(opts.placeholder) n.placeholder = opts.placeholder;
  if(opts.multi) n.rows = opts.rows || 3;
  if(opts.cls) n.className = opts.cls;
  if(opts.title) n.title = opts.title;
  n.oninput = ()=>{
    onSave(n.value); saveDB();
    if(opts.live) opts.live();
    if(opts.after && !opts.onChangeOnly) opts.after();
  };
  if(opts.onChangeOnly && opts.after) n.onchange = ()=> opts.after();
  return n;
}
function sel(value, options, onSave, opts){
  opts = opts || {};
  const n = el("select");
  if(opts.cls) n.className = opts.cls;
  options.forEach(o=>{
    const v = typeof o === "string" ? o : o.v;
    const t = typeof o === "string" ? o : o.t;
    const op = el("option", null, t); op.value = v;
    if(v === value) op.selected = true;
    n.appendChild(op);
  });
  n.onchange = ()=>{ onSave(n.value); saveDB(); if(opts.after) opts.after(); };
  return n;
}
/* 98.css 把原本的勾選框藏起來，方框是用 input + label 的兄弟選擇器畫的。
   所以 input 和 label 必須是兄弟，而且要用 id/for 綁在一起，
   不能把 input 包在 label 裡面，不然方框完全不會出現。 */
let chkSeq = 0;
function chk(checked, label, onSave, title){
  const id = "cb" + (++chkSeq);
  const box = el("span","chk");
  const n = el("input"); n.type = "checkbox"; n.id = id; n.checked = !!checked;
  n.onchange = ()=>{ onSave(n.checked); saveDB(); };
  const l = el("label", null, label == null ? "" : label);
  l.htmlFor = id;
  if(title){ l.title = title; n.title = title; }
  box.appendChild(n); box.appendChild(l);
  return box;
}
/* 金額格式：1234567 → 1,234,567 */
function money(n){
  const v = Math.round(Number(n) || 0);
  return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
/* 今天是哪個月，格式 2026-11 */
function thisMonth(){ return todayStr().slice(0,7); }

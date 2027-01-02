/* ============================================================
   語言
   給畫師看的字用哪一國語言。介面都是中文，這裡只管「要傳出去的訊息」。
   加新語言：LANGS 加一行，再把 W( ) 裡每一句補上那個語言。
   ============================================================ */
const LANGS = [
  { v:"ko", t:"韓文", own:"한국어",  cur:"KRW" },
  { v:"ja", t:"日文", own:"日本語",  cur:"JPY" },
  { v:"en", t:"英文", own:"English", cur:"USD" },
  { v:"cn", t:"簡體中文", own:"简体中文", cur:"CNY" },
  { v:"tw", t:"繁體中文", own:"繁體中文", cur:"TWD" }
];
const lang = ()=> LANGS.find(l=> l.v === (DB.settings.lang || "ko")) || LANGS[0];
/* 一句話的各種語言。tw 同時是右邊的中文對照 */
const W = (ko, ja, en, cn, tw)=> ({ ko, ja, en, cn, tw });
const say = (x, l)=> x == null ? "" : typeof x === "string" ? x : x[l];
/* 「▪ 名稱：內容」這種一行 */
function pairW(label, val){
  const o = {};
  LANGS.forEach(l=>{ o[l.v] = "▪ " + say(label, l.v) + (l.v === "en" ? ": " : l.v === "ko" ? " : " : "：") + say(val, l.v); });
  return o;
}
/* 好幾個項目連成一串 */
function listW(items){
  const o = {};
  LANGS.forEach(l=>{ o[l.v] = items.map(x=> say(x, l.v)).join(l.v === "ko" || l.v === "en" ? ", " : "、"); });
  return o;
}

/* 角色設定、服裝：每種語言各存一份。韓文和中文沿用原本的欄位，舊存檔才讀得到 */
function descOf(c, l){ return l === "ko" ? c.koreanDesc || "" : l === "tw" ? c.chineseDesc || "" : (c.desc || {})[l] || ""; }
function setDesc(c, l, v){
  if(l === "ko") c.koreanDesc = v; else if(l === "tw") c.chineseDesc = v;
  else (c.desc = c.desc || {})[l] = v;
}
function fitOf(o, l){ return l === "ko" ? o.ko || "" : l === "tw" ? o.zh || "" : (o.tr || {})[l] || ""; }
function setFit(o, l, v){
  if(l === "ko") o.ko = v; else if(l === "tw") o.zh = v;
  else (o.tr = o.tr || {})[l] = v;
}

/* 一套服裝要顯示哪些語言：有寫的、自己加的。都沒有就先放目前選的那一種 */
function fitLangs(o){
  const a = LANGS.filter(l=> l.v !== "tw" && (fitOf(o, l.v) || (o.langs || []).includes(l.v)));
  return a.length ? a : LANGS.filter(l=> l.v !== "tw" && l === lang());
}
/* 一種語言一格，下面可以再加 */
function fitLangBox(o, g){
  const now = fitLangs(o), rest = LANGS.filter(l=> l.v !== "tw" && !now.includes(l)), redo = ()=>{ saveDB(); renderStage(); };
  now.forEach(l=>{
    const k = el("div","ko"), h = el("div","fl-hd"); k.dataset.l = l.v; k.lang = { cn:"zh-Hans" }[l.v] || l.v; h.appendChild(el("b", null, l.t));
    if(fitOf(o, l.v)){ const b = el("button","mini","複製"); b.onclick = ()=> copyText(fitOf(o, l.v), "已複製「" + (o.name || "服裝") + "」的" + l.t); h.appendChild(b); }
    if(editing && now.length > 1){ const x = el("button","mini","✕"); x.title = "拿掉" + l.t; x.setAttribute("aria-label", x.title); x.onclick = ()=>{ setFit(o, l.v, ""); o.langs = now.filter(q=> q !== l).map(q=> q.v); redo(); }; h.appendChild(x); }
    k.appendChild(h); k.appendChild(field(fitOf(o, l.v), v=> setFit(o, l.v, v), { multi:true, rows:3, placeholder:l.t + "描述" })); g.appendChild(k);
  });
  if(!rest.length) return;
  const d = el("details","fl-add"), t = el("div","tpl-list"); d.appendChild(el("summary", null, "＋ 加語言")); d.appendChild(t); g.appendChild(d);
  rest.forEach(l=>{ const b = el("button","tpl", l.t); b.onclick = ()=>{ o.langs = now.concat(l).map(q=> q.v); editing = true; redo(); fitLangAdded(o, l); }; t.appendChild(b); });
}
/* 自用版在這裡接上自動翻譯 */
let fitLangAdded = ()=>{};

function langPicker(host){
  const g = el("div","tpl-list lang-list");
  LANGS.forEach(l=>{
    const b = el("button","tpl" + (l === lang() ? " on" : ""), l.t);
    b.setAttribute("aria-pressed", l === lang() ? "true" : "false");
    b.onclick = ()=>{ DB.settings.lang = l.v; saveDB(); renderStage(); };
    g.appendChild(b);
  });
  host.appendChild(g);
}

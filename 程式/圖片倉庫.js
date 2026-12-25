/* ============================================================
   圖片倉庫
   瀏覽器放文字的地方（localStorage）只有 5MB，圖片放幾張就滿。
   所以圖片放在 IndexedDB（通常有好幾 GB），文字裡只留編號 "idb:編號"。
   畫面上用的是 blob: 網址，瀏覽器看到哪張才讀哪張，放幾百張也不會佔滿記憶體。
   其他程式照常把 .src 丟給 <img> 就好；要拿檔案本身用 picBlob(src)。
   ============================================================ */
const PIC_DB = "commission-desk.pics", PIC_MARK = "idb:";
let _picDb = null, picTotal = 0;
const pics = new Map();                            /* 網址（或原始字串）→ { id, data, saved } */

const isData = v=> typeof v === "string" && v.length >= 2000 && v.startsWith("data:");
const picId = ()=> Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,9);
function picOpen(){
  return _picDb = _picDb || new Promise((ok,no)=>{
    const q = indexedDB.open(PIC_DB, 1);
    q.onupgradeneeded = ()=> q.result.createObjectStore("pics");
    q.onsuccess = ()=>{ q.result.onversionchange = ()=>{ q.result.close(); _picDb = null; }; ok(q.result); };
    q.onerror = q.onblocked = ()=> no(q.error || new Error("blocked"));
  }).catch(e=>{ _picDb = null; throw e; });
}
function picTx(d, mode, work){
  return new Promise((ok,no)=>{
    const t = d.transaction("pics", mode); work(t.objectStore("pics"));
    t.oncomplete = ()=> ok(); t.onerror = t.onabort = ()=> no(t.error || new Error("abort"));
  });
}
/* 新圖片：給一個可以直接顯示的網址，下次存檔時才真的放進倉庫 */
function picNew(blob, id, saved){
  const u = URL.createObjectURL(blob);
  pics.set(u, { id:id || picId(), data:blob, saved:!!saved }); return u;
}
function dataToBlob(u){
  const m = /^data:([^;,]+);base64,/.exec(u || ""); if(!m) return null;
  const s = atob(u.slice(m[0].length)), a = new Uint8Array(s.length);
  for(let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return new Blob([a], { type:m[1] });
}
function blobToData(b){
  return new Promise((ok,no)=>{ const r = new FileReader(); r.onload = ()=> ok(r.result); r.onerror = ()=> no(r.error); r.readAsDataURL(b); });
}
/* 顯示用的網址 → 檔案本身 */
function picBlob(u){ const p = pics.get(u); return p && p.data instanceof Blob ? p.data : dataToBlob(u); }

function picWalk(o, hit){
  if(o && typeof o === "object") Object.keys(o).forEach(k=>{ if(typeof o[k] === "string") hit(o, k, o[k]); else picWalk(o[k], hit); });
}
/* 只當立繪用的是內建圖，要留原本的字串，才對得到是哪一張 */
const onlyPortrait = spots=> spots.every(s=> s[1] === "portrait");
/* 資料裡還是一長串文字的圖（舊存檔、內建範例），換成網址 */
function picSettle(data){
  const by = new Map();
  picWalk(data, (o,k,v)=>{ if(isData(v)){ if(!by.has(v)) by.set(v, []); by.get(v).push([o,k]); } });
  by.forEach((spots, v)=>{
    if(onlyPortrait(spots)) return;
    const b = dataToBlob(v); if(!b) return;
    const u = picNew(b); spots.forEach(([o,k])=>{ o[k] = u; });
  });
}
/* 變成要存的文字。fresh＝還沒進倉庫的 */
function picPack(data){
  const fresh = new Set(), used = new Set();
  const text = JSON.stringify(data, (k,v)=>{
    if(typeof v !== "string") return v;
    if(!pics.has(v)){ if(!isData(v)) return v; pics.set(v, { id:picId(), data:v, saved:false }); }
    const p = pics.get(v); used.add(p); if(!p.saved) fresh.add(p);
    return PIC_MARK + p.id;
  });
  let bytes = 0; used.forEach(p=> bytes += p.data.size || p.data.length);
  return { text, fresh, bytes };
}
async function picPut(fresh){
  await picTx(await picOpen(), "readwrite", s=> fresh.forEach(p=> s.put(p.data, p.id)));
  fresh.forEach(p=> p.saved = true);
  /* 請瀏覽器不要在空間不夠時自動清掉 */
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(e){}
}
/* 打開網站時：把編號換成網址。讀不到的編號原樣留著，不會當成沒有圖而刪掉 */
async function picFill(data){
  const by = new Map();
  picWalk(data, (o,k,v)=>{ if(v.startsWith(PIC_MARK)){ const id = v.slice(4); if(!by.has(id)) by.set(id, []); by.get(id).push([o,k]); } });
  if(!by.size) return 0;
  const got = new Map(), d = await picOpen(), old = [];
  await picTx(d, "readonly", s=> by.forEach((_,id)=>{ const q = s.get(id); q.onsuccess = ()=>{ if(q.result) got.set(id, q.result); }; }));
  let miss = 0;
  by.forEach((spots, id)=>{
    let v = got.get(id); if(!v){ miss += spots.length; return; }
    if(typeof v === "string" && !onlyPortrait(spots)){ const b = dataToBlob(v); if(b){ v = b; old.push([id, b]); } }
    let u = v;
    if(v instanceof Blob) u = picNew(v, id, true); else pics.set(v, { id, data:v, saved:true });
    spots.forEach(([o,k])=>{ o[k] = u; });
  });
  if(old.length) picTx(d, "readwrite", s=> old.forEach(([id,b])=> s.put(b, id))).catch(()=>{});
  picSweep(d, new Set(by.keys())).catch(()=>{});
  return miss;
}
/* 刪掉已經沒有人用的圖。放進來不到一天的先不動，免得另一個分頁正在存 */
function picSweep(d, used){
  return picTx(d, "readwrite", s=>{ const q = s.getAllKeys();
    q.onsuccess = ()=> q.result.forEach(id=>{ if(!used.has(id) && Date.now() - parseInt(id, 36) > 864e5) s.delete(id); }); });
}
/* 倉庫不能用時（例如無痕模式），把圖直接寫回文字裡 */
async function picInline(data){
  const m = new Map(), us = new Set(); picWalk(data, (o,k,v)=>{ if(pics.has(v)) us.add(v); });
  for(const u of us){ const p = pics.get(u); m.set(u, p.data instanceof Blob ? await blobToData(p.data) : p.data); }
  return JSON.stringify(data, (k,v)=> m.has(v) ? m.get(v) : v);
}

/* ── 備份檔 ──────────────────────────────────────
   第一行是資料，後面一行一張圖。一張一張寫、一行一行讀，幾百張也不會把手機塞爆。 */
async function picBackup(data){
  const list = new Map();
  const text = JSON.stringify(data, (k,v)=>{ const p = typeof v === "string" && pics.get(v); if(!p) return v; list.set(p.id, p); return PIC_MARK + p.id; });
  let parts = ['{"pack":2,"db":', text, ',"pics":{'], n = 0;
  for(const [id,p] of list){
    parts.push((n ? "," : "") + '\n"' + id + '":"', p.data instanceof Blob ? await blobToData(p.data) : p.data, '"');
    if(++n % 10 === 0) parts = [new Blob(parts)];
  }
  parts.push("\n}}");
  return new Blob(parts, { type:"application/json" });
}
async function* fileLines(file){
  const dec = new TextDecoder(), step = 4*1024*1024; let rest = [];
  for(let at = 0; at < file.size; at += step){
    const bits = dec.decode(await file.slice(at, at + step).arrayBuffer(), { stream:at + step < file.size }).split("\n");
    while(bits.length > 1){ rest.push(bits.shift()); yield rest.join(""); rest = []; }
    rest.push(bits[0]);
  }
  if(rest.length) yield rest.join("");
}
/* 回傳 { data, fill }：先看內容問過使用者，確定要用再呼叫 fill() 把圖放回去 */
async function picOpenBackup(file){
  if(!(await file.slice(0,10).text()).startsWith('{"pack":2')) return { data:JSON.parse(await file.text()), fill:async()=> 0 };   /* 以前的備份 */
  const lines = fileLines(file), head = (await lines.next()).value;
  const data = JSON.parse(head + "}}").db;
  return { data, fill:async()=>{
    const by = new Map(); let miss = 0;
    picWalk(data, (o,k,v)=>{ if(v.startsWith(PIC_MARK)){ const id = v.slice(4); if(!by.has(id)) by.set(id, []); by.get(id).push([o,k]); } });
    for await(const l of lines){
      const m = /^"(\w+)":"/.exec(l), spots = m && by.get(m[1]); if(!spots) continue;
      const v = l.slice(m[0].length, l.lastIndexOf('"')), b = onlyPortrait(spots) ? null : dataToBlob(v), u = b ? picNew(b) : v;
      spots.forEach(([o,k])=>{ o[k] = u; }); by.delete(m[1]);
    }
    by.forEach(s=> miss += s.length); return miss;
  } };
}

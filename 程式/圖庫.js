/* ============================================================
   圖庫
   平常收集的參考圖，可以一次選很多張。收到的成品放在「委託紀錄&成品」（紀錄.js）。
   圖片上傳時會自動壓縮，不然瀏覽器空間很快就滿了。
   ============================================================ */

const GAL_PER = 10;
let galPage = 0, galQuery = "", galChar = "", galAI = "";

/* ── 參考圖 ─────────────────────────────────────── */
async function addGalleryImages(files){
  files = Array.from(files || []); let n = 0;
  for(let i = 0; i < files.length; i++){
    const f = files[i];
    if(files.length > 3) toast("正在放第 " + (i+1) + " / " + files.length + " 張…");
    await shrinkImage(f, 1400, src=>{
      (DB.gallery = DB.gallery || []).splice(n++, 0, {
        id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2,5),
        src: src, name: f.name.replace(/\.[^.]+$/, ""),
        tags: "", charId: "", isAI: false
      });
    });
    if(i % 20 === 19) await writeDB();        /* 邊放邊存，中途關掉也不會全部重來 */
  }
  if(!n) return;
  saveDB(); galPage = 0;
  if(tab === "pics") renderStage();
  toast("已加入 " + n + " 張" + (n < files.length ? "，" + (files.length - n) + " 張讀不起來" : ""), n < files.length);
}

function galleryRows(){
  const q = galQuery.trim().toLowerCase();
  return (DB.gallery || []).filter(g=>{
    if(galChar && g.charId !== galChar) return false;
    if(galAI === "ai" && !g.isAI) return false;
    if(galAI === "human" && g.isAI) return false;
    if(!q) return true;
    const who = (DB.characters.find(c=> c.id === g.charId) || {}).name || "";
    return ((g.name || "") + " " + (g.tags || "") + " " + who).toLowerCase().indexOf(q) >= 0;
  });
}

function galleryBody(){
  const wrap = el("div","gal");

  const bar = el("div","gal-bar");
  bar.appendChild(inp(galQuery, v=>{ galQuery = v; }, {
    placeholder:"搜尋名稱、標籤、角色", cls:"search",
    after:()=>{ galPage = 0; repaintGallery(); }
  }));
  bar.appendChild(sel(galChar,
    [{v:"",t:"全部角色"}].concat(DB.characters.map(c=>({v:c.id, t:c.name}))),
    v=>{ galChar = v; galPage = 0; }, {after:renderStage}));
  bar.appendChild(sel(galAI,
    [{v:"",t:"全部來源"},{v:"ai",t:"只看 AI 生成"},{v:"human",t:"只看非 AI"}],
    v=>{ galAI = v; galPage = 0; }, {after:renderStage}));
  if(galQuery || galChar || galAI){ const cl = el("button","mini","清除搜尋"); cl.onclick = ()=>{ galQuery = galChar = galAI = ""; galPage = 0; renderStage(); }; bar.appendChild(cl); }
  bar.appendChild(el("div","gap"));
  const up = el("button", null, "＋ 上傳圖片"); up.className = "mini solid";
  up.onclick = ()=> document.getElementById("galFile").click();
  bar.appendChild(up);
  wrap.appendChild(bar);

  const rows = galleryRows();
  const total = Math.max(1, Math.ceil(rows.length / GAL_PER));
  if(galPage >= total) galPage = total - 1;

  const grid = el("div","gal-grid");
  if(!rows.length){
    grid.appendChild(el("div","gal-empty",
      (DB.gallery||[]).length ? "沒有符合條件的圖。" : "還沒有圖。按右上角「＋ 上傳圖片」開始。"));
  }
  rows.slice(galPage*GAL_PER, galPage*GAL_PER + GAL_PER).forEach(g=>{
    const card = el("div","gal-card");
    const thumb = el("div","gal-thumb");
    const im = el("img"); im.src = g.src; im.alt = g.name;
    im.onclick = ()=> showArt(rows.map(x=>({name:x.name, src:x.src})),
                              rows.indexOf(g), null);
    thumb.appendChild(im);
    if(g.isAI) thumb.appendChild(el("span","ai-tag","AI"));
    card.appendChild(thumb);

    card.appendChild(inp(g.name, v=>{ g.name = v; }, {placeholder:"名稱", cls:"gname"}));
    card.appendChild(inp(g.tags, v=>{ g.tags = v; }, {placeholder:"標籤，用空白分開", cls:"gtag"}));
    const row = el("div","gal-row");
    row.appendChild(sel(g.charId,
      [{v:"",t:"未指定角色"}].concat(DB.characters.map(c=>({v:c.id, t:c.name}))),
      v=>{ g.charId = v; }));
    card.appendChild(row);
    const row2 = el("div","gal-row");
    row2.appendChild(chk(g.isAI, "AI 生成", v=>{ g.isAI = v; renderStage(); }));
    row2.appendChild(el("div","gap"));
    const x = el("button","tiny","✕");
    x.title = "刪除";
    x.onclick = ()=> ask("刪除圖片","要刪掉這張嗎？", (g.name || "這張圖") + "\n按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。",
      ()=>{ const k = DB.gallery.indexOf(g); if(k>=0) DB.gallery.splice(k,1); saveDB(); renderStage(); });
    row2.appendChild(x);
    card.appendChild(row2);
    grid.appendChild(card);
  });
  wrap.appendChild(grid);

  if(total > 1) wrap.appendChild(pagerFor(total, galPage, p=>{ galPage = p; renderStage(); }));
  return wrap;
}
function repaintGallery(){ renderStage(); }

function pagerFor(total, cur, go){
  const pg = el("div","pager");
  const pv = el("button", null, "◀"); pv.disabled = cur <= 0;
  pv.onclick = ()=> go(cur - 1);
  pg.appendChild(pv);
  if(total > 5) pg.appendChild(sel(String(cur), Array.from({length:total},(_,i)=>({v:String(i), t:"第 " + (i+1) + " / " + total + " 頁"})), v=> go(+v)));
  else pg.appendChild(el("span","of num", (cur+1) + " / " + total));
  const nx = el("button", null, "▶"); nx.disabled = cur >= total - 1;
  nx.onclick = ()=> go(cur + 1);
  pg.appendChild(nx);
  return pg;
}

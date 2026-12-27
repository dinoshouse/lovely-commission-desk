/* ============================================================
   角色櫥窗
   角色頁的三欄：左邊索引、中間立繪、右邊資料表。
   按工具列或角色卡上的「編輯」，所有欄位會變成輸入框，
   打字就會存，不用另外按儲存。
   ============================================================ */

let ci = 0, cpage = 0, leaf = "look", editing = false;
const PER = 7;
const LEAVES = [
  {id:"look", zh:"總覽"},
  {id:"fit",  zh:"服裝"},
  {id:"bi",   zh:"設定對照"},
  {id:"note", zh:"性格・備註"},
  {id:"ref",  zh:"參考圖"}
];

/* ── 圖片來源 ───────────────────────────────────────
   兩個地方：圖片/角色/<folder>/縮圖/ 和自己在網頁上傳的。 */
function charArt(c){
  const group = (c.folder && typeof CHAR_FILES !== "undefined") ? CHAR_FILES[c.folder] : null;
  const fromFolder = (group || []).map(f=>({ name:f.name, src:f.src, fromFolder:true }));
  const uploaded = (c.refs || []).map((r,i)=>({
    name: r.name || ("上傳 " + (i+1)), src: r.src, ref: r
  }));
  return fromFolder.concat(uploaded);
}
/* 立繪＝自己指定的，或檔名以「立繪」開頭的那張，再不然第一張 */
function charPortrait(c){
  const art = charArt(c);
  if(c.portrait){
    const hit = art.find(a=> a.src === c.portrait);
    if(hit) return hit;
    return { name:"立繪", src:c.portrait };
  }
  return art.find(a=> a.name.indexOf("立繪") === 0) || art[0] || null;
}

/* ── 可編輯欄位 ─────────────────────────────────────
   編輯模式下回傳輸入框，平常回傳純文字。
   輸入時只存檔、不重畫，不然游標會跳掉。 */
function field(value, onSave, opts){
  opts = opts || {};
  if(!editing){
    const d = el("div", opts.cls || null, value || (opts.placeholder || "尚未填寫"));
    if(!value) d.classList.add("blank");
    return d;
  }
  const n = el(opts.multi ? "textarea" : "input");
  if(!opts.multi) n.type = "text";
  n.value = value || "";
  if(opts.placeholder) n.placeholder = opts.placeholder;
  if(opts.multi) n.rows = opts.rows || 4;
  n.className = "fin" + (opts.cls ? " " + opts.cls : "");
  n.oninput = ()=>{ onSave(n.value); saveDB(); };
  return n;
}

function charsBody(){
  const w = el("div","chars-body");
  w.appendChild(buildRail());
  w.appendChild(splitter("rail", { def:innerWidth < 900 ? 56 : 150, min:56, max:260 }));
  w.appendChild(buildPlinth());
  w.appendChild(splitter("art", { def:Math.min(320, Math.round(innerWidth*.28)), min:140, max:640 }));
  w.appendChild(buildFolio());
  return w;
}

/* ── 左欄：角色清單 ─────────────────────────────── */
function buildRail(){
  const r = el("div","rail");
  const h = el("div","rail-head");
  h.appendChild(el("span","eyebrow","角色 " + DB.characters.length));
  r.appendChild(h);

  const total = Math.max(1, Math.ceil(DB.characters.length / PER));
  if(cpage >= total) cpage = total - 1;
  const list = el("div","rail-list scroller");

  DB.characters.slice(cpage*PER, cpage*PER + PER).forEach((c,k)=>{
    const idx = cpage*PER + k;
    const b = el("button","rail-row");
    b.setAttribute("aria-current", idx === ci ? "true" : "false");

    /* 頭像用角色自己的圖，沒有圖才退回色塊 */
    const m = el("div","medal");
    const art = charPortrait(c);
    if(art){
      const im = el("img"); im.src = art.src; im.alt = ""; m.appendChild(im);
    }else{
      m.style.background = grad(c.color);
      m.appendChild(el("div","mono",(c.name||"?").slice(0,1)));
    }
    b.appendChild(m);

    const tx = el("div","txt");
    tx.appendChild(el("div","nm", c.name));
    tx.appendChild(el("div","sub", [c.sex, c.age ? c.age+" 歲" : ""].filter(Boolean).join(" · ") || "—"));
    b.appendChild(tx);
    b.title = c.name;
    b.onclick = ()=>{ ci = idx; renderStage(); };

    if(editing){
      /* 刪除本來只藏在右上角的編輯列裡，很難找到。
         編輯模式下每一列右邊直接給一個 ✕。 */
      const x = el("button","tiny row-del","✕");
      x.title = "刪除「" + c.name + "」";
      x.onclick = ev=>{ ev.stopPropagation(); ci = idx; removeCharacter(); };
      b.appendChild(x);
    }
    list.appendChild(b);
  });
  r.appendChild(list);

  if(total > 1){
    const pg = el("div","pager");
    const pv = el("button", null, "◀"); pv.disabled = cpage <= 0;
    pv.onclick = ()=>{ cpage--; renderStage(); };
    const of = el("span","of num", (cpage+1) + " / " + total);
    const nx = el("button", null, "▶"); nx.disabled = cpage >= total-1;
    nx.onclick = ()=>{ cpage++; renderStage(); };
    pg.appendChild(pv); pg.appendChild(of); pg.appendChild(nx);
    r.appendChild(pg);
  }

  const f = el("div","rail-foot");
  const add = el("button", null, "＋ 新增角色");
  add.onclick = addCharacter;
  f.appendChild(add);
  r.appendChild(f);
  return r;
}

function addCharacter(){
  const c = {
    id: "c_" + Date.now().toString(36),
    folder: "", name: "新角色", sex: "", age: "", color: "#3F7FD0", emoji: "",
    tagline: "", hair: "", eyes: "", face: "", body: "", personality: "",
    palette: [], outfits: [], notes: [], refs: [],
    koreanDesc: "", chineseDesc: "", koVerified: false
  };
  DB.characters.push(c);
  ci = DB.characters.length - 1;
  cpage = Math.floor(ci / PER);
  editing = true;
  saveDB(); renderStage();
  toast("新角色建好了，欄位可以直接打字");
}

function removeCharacter(){
  const c = DB.characters[ci];
  ask("刪除角色", "要刪掉「" + c.name + "」嗎？",
    "這個角色的所有設定都會消失。\n按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。",
    ()=>{
      /* 配偶是雙向的，刪掉一邊就要把另一邊指回來的紀錄也清掉，
         不然資料裡會留下指向不存在角色的 id。 */
      DB.characters.forEach(o=>{
        if(!o.partners) return;
        const k = o.partners.indexOf(c.id);
        if(k >= 0) o.partners.splice(k, 1);
      });
      DB.characters.splice(ci, 1);
      if(!DB.characters.length) DB.characters = seedCharacters();
      ci = Math.min(ci, DB.characters.length - 1);
      cpage = Math.floor(ci / PER);
      saveDB(); renderStage(); toast("已刪除");
    });
}

/* ── 中欄：立繪 ─────────────────────────────────── */
function buildPlinth(){
  const c = DB.characters[ci];
  const p = el("div","plinth");
  const g = el("div","glass");
  const hero = charPortrait(c);
  const art = charArt(c);

  if(hero){
    const im = el("img","full"); im.src = hero.src; im.alt = c.name + " 立繪";
    im.style.cursor = "zoom-in";
    im.onclick = ()=> showArt(art, Math.max(0, art.findIndex(a=> a.src === hero.src)), c);
    g.appendChild(im);
  }else{
    const wash = el("div","wash"); wash.style.background = grad(c.color); g.appendChild(wash);
    g.appendChild(el("div","halo wide"));
    g.appendChild(el("div","halo"));
    g.appendChild(el("div","shadow"));
    const bust = el("div","bust"); bust.style.background = grad(c.color);
    bust.appendChild(el("div","mono",(c.name||"?").slice(0,1)));
    g.appendChild(bust);
  }
  const cs = el("div","case");
  for(let i=0;i<4;i++) cs.appendChild(el("i"));
  g.appendChild(cs);
  p.appendChild(g);

  const cap = el("div","caption");
  cap.appendChild(el("div","name", c.name));
  cap.appendChild(el("div","role", hero ? (hero.name + " · 共 " + art.length + " 張") : "尚無圖片"));
  p.appendChild(cap);
  return p;
}

/* ── 右欄：資料表 ───────────────────────────────── */
function buildFolio(){
  const c = DB.characters[ci];
  const f = el("div","folio");

  const hd = el("div","folio-head");
  const who = el("div","who");
  if(editing){
    const rows = el("div","head-edit");
    rows.appendChild(field(c.name, v=>{ c.name = v; }, {cls:"big", placeholder:"角色名"}));
    const line = el("div","head-row");
    line.appendChild(field(c.sex, v=>{ c.sex = v; }, {cls:"xs", placeholder:"性別"}));
    line.appendChild(field(c.age, v=>{ c.age = v; }, {cls:"xs", placeholder:"年齡"}));
    line.appendChild(field(c.tagline, v=>{ c.tagline = v; }, {placeholder:"一句話形容"}));
    rows.appendChild(line);
    const line2 = el("div","head-row");
    line2.appendChild(el("span","lbl","圖片資料夾"));
    line2.appendChild(field(c.folder, v=>{ c.folder = v; }, {placeholder:"圖片/角色/ 底下的資料夾名"}));
    rows.appendChild(line2);
    who.appendChild(rows);
  }else{
    who.appendChild(el("h2", null, c.name));
    const meta = el("div","meta");
    [c.sex, c.age ? c.age+" 歲" : "", c.tagline].filter(Boolean).forEach((b,i)=>{
      if(i) meta.appendChild(el("span","dot"));
      meta.appendChild(el("span", null, b));
    });
    who.appendChild(meta);
  }
  hd.appendChild(who);

  const btns = el("div","btns");
  const cp = el("button", null, "複製" + lang().t + "設定"); cp.className = "solid";
  cp.onclick = ()=> copyText(descOf(c, lang().v), "已複製「" + c.name + "」的" + lang().t + "設定");
  btns.appendChild(cp);
  const sh = el("button", null, "↓ 角色卡"); sh.title = "做成一張圖，可以傳給畫師"; sh.onclick = ()=> openSheet("card", c); btns.appendChild(sh);
  const ed = el("button", null, editing ? "✓ 完成編輯" : "✎ 編輯");
  if(editing) ed.className = "solid";
  ed.onclick = ()=>{ editing = !editing; renderStage(); toast(editing ? "編輯中，欄位可以直接打字" : "已存檔"); };
  btns.appendChild(ed);
  if(editing){
    const del = el("button", null, "刪除角色");
    del.onclick = removeCharacter;
    btns.appendChild(del);
    const w = LEAF_WIPE[leaf];
    if(w && w.has(c)) btns.appendChild(wipeBtn("清空" + w.t, ()=> w.do(c)));
  }
  hd.appendChild(btns);
  f.appendChild(hd);

  const lv = el("div","leaves"); lv.setAttribute("role","tablist");
  LEAVES.forEach(L=>{
    const b = el("button", null, L.zh);
    b.setAttribute("role","tab");
    b.setAttribute("aria-selected", L.id === leaf ? "true" : "false");
    b.onclick = ()=>{ leaf = L.id; renderStage(); };
    lv.appendChild(b);
  });
  f.appendChild(lv);

  const body = el("div","leaf-body");
  body.appendChild(buildLeaf(c));
  f.appendChild(body);
  return f;
}

/* 編輯時每一頁的「清空」清掉什麼 */
const LOOKS = ["hair","eyes","face","body","personality"];
const LEAF_WIPE = {
  look:{ t:"外型和色票", has:c=> LOOKS.some(k=> c[k]) || (c.palette||[]).length, do:c=>{ LOOKS.forEach(k=>{ c[k] = ""; }); c.palette = []; } },
  fit:{ t:"服裝", has:c=> (c.outfits||[]).length, do:c=>{ c.outfits = []; } },
  bi:{ t:"這一頁", has:c=> c.chineseDesc || descOf(c, lang().v), do:c=>{ c.chineseDesc = ""; setDesc(c, lang().v, ""); } },
  note:{ t:"備註", has:c=> (c.notes||[]).length, do:c=>{ c.notes = []; } },
  ref:{ t:"上傳的圖", has:c=> (c.refs||[]).length, do:c=>{ if(c.refs.some(r=> r.src === c.portrait)) c.portrait = null; c.refs = []; } }
};

/* ── 小零件 ─────────────────────────────────────── */
function blkHead(eyebrow, count, action){
  const b = el("div","blk");
  b.appendChild(el("span","eyebrow", eyebrow));
  if(count != null) b.appendChild(el("span","ct num", String(count).padStart(2,"0")));
  b.appendChild(el("div","rule"));
  if(action && editing) b.appendChild(action);
  return b;
}
function specRow(label, value, onSave, multi){
  const d = el("div","spec" + (value || editing ? "" : " void"));
  d.appendChild(el("dt", null, label));
  const dd = el("dd");
  dd.appendChild(field(value, onSave, {multi:multi, rows:2}));
  d.appendChild(dd);
  return d;
}

function paletteRow(c){
  const w = el("div","palette"), redo = ()=>{ saveDB(); renderStage(); };
  (c.palette || []).forEach((s,i)=>{
    const b = el("div","swatch"), chip = el("button","chip"), hx = el("button","hx", s.h.toUpperCase());
    chip.style.setProperty("--c", s.h); chip.title = "點這裡選顏色"; chip.setAttribute("aria-label", (s.n || "顏色") + "，選顏色");
    chip.onclick = ()=> openColor(s, { done:redo, del:()=>{ c.palette.splice(i,1); redo(); } });
    hx.title = "複製色碼"; hx.onclick = ()=> copyText(s.h.toUpperCase(), "已複製色碼 " + s.h.toUpperCase());
    b.appendChild(chip); b.appendChild(el("div","lb", s.n)); b.appendChild(hx);
    w.appendChild(b);
  });
  const add = el("div","swatch add"), ac = el("button","chip","＋"); ac.setAttribute("aria-label","加一個顏色");
  ac.onclick = ()=>{ const s = { h:"#E8A0B4", n:"" }; openColor(s, { add:true, done:()=>{ (c.palette = c.palette || []).push(s); redo(); } }); };
  add.appendChild(ac); add.appendChild(el("div","lb","加顏色")); w.appendChild(add);
  return w;
}

function fitList(c){
  const ul = el("ul","fitlist");
  (c.outfits || []).forEach((o,i)=>{
    const li = el("li");
    li.appendChild(el("span","ix", String(i+1).padStart(2,"0")));
    const d = el("div");
    if(editing){
      d.appendChild(field(o.name, v=>{ o.name = v; }, {cls:"fn-in", placeholder:"造型名稱"}));
      d.appendChild(field(o.zh, v=>{ o.zh = v; }, {multi:true, rows:2, placeholder:"中文描述"}));
    }else{
      d.appendChild(el("span","fn", o.name || "服裝"));
      d.appendChild(document.createTextNode(o.zh || ""));
    }
    li.appendChild(d);
    ul.appendChild(li);
  });
  if(!(c.outfits || []).length && !editing){
    const li = el("li");
    li.appendChild(el("span","ix","—"));
    li.appendChild(el("div", null, "尚未填寫服裝"));
    ul.appendChild(li);
  }
  return ul;
}

/* 配偶是雙向的：加在 A 身上就同時加到 B 身上，移除也一起移除。 */
function togglePartner(c, otherId){
  const o = DB.characters.find(x=> x.id === otherId);
  if(!o) return;
  c.partners = c.partners || [];
  o.partners = o.partners || [];
  const i = c.partners.indexOf(otherId);
  if(i >= 0){
    c.partners.splice(i, 1);
    const j = o.partners.indexOf(c.id);
    if(j >= 0) o.partners.splice(j, 1);
  }else{
    c.partners.push(otherId);
    if(o.partners.indexOf(c.id) < 0) o.partners.push(c.id);
  }
  saveDB(); renderStage();
}

function gotoChar(id){
  const k = DB.characters.findIndex(x=> x.id === id);
  if(k < 0) return;
  ci = k; cpage = Math.floor(k / PER);
  renderStage();
 
}

/* 只接受 https 連結，別的不做成可點的 */
function linksBlock(c){
  const box = el("div","links");

  const ph = blkHead("配偶"); box.appendChild(ph);
  if(editing){
    const pick = el("div","rel-pick");
    DB.characters.forEach(o=>{
      if(o.id === c.id) return;
      const on = (c.partners || []).indexOf(o.id) >= 0;
      const b = el("button","chtag" + (on ? " on" : ""), o.name);
      b.onclick = ()=> togglePartner(c, o.id);
      pick.appendChild(b);
    });
    box.appendChild(pick);
    box.appendChild(el("div","hint","點一下加上或移除。兩邊會同時更新。"));
  }else{
    const list = el("div","rel-pick");
    const ps = (c.partners || [])
      .map(id=> DB.characters.find(x=> x.id === id)).filter(Boolean);
    if(ps.length){
      ps.forEach(o=>{
        const b = el("button","rel-chip");
        const m = el("div","medal");
        const art = charPortrait(o);
        if(art){ const im = el("img"); im.src = art.src; im.alt = ""; m.appendChild(im); }
        else { m.style.background = grad(o.color); m.appendChild(el("div","mono",(o.name||"?").slice(0,1))); }
        b.appendChild(m);
        b.appendChild(el("span", null, o.name));
        b.title = "跳到「" + o.name + "」";
        b.onclick = ()=> gotoChar(o.id);
        list.appendChild(b);
      });
    }else{
      ph.remove();                       /* 沒填的平常不佔位置 */
    }
    box.appendChild(list);
  }

  return box;
}

function addBtn(text, fn){
  const b = el("button","tiny-add", text);
  b.onclick = fn;
  return b;
}

/* ── 內容分頁 ───────────────────────────────────── */
function buildLeaf(c){
  const L = el("div","leaf scroller");

  if(leaf === "look"){
    const duo = el("div","duo");

    const a = el("section","col");
    a.appendChild(blkHead("外型"));
    const dl = el("dl","specs");
    dl.appendChild(specRow("髮型", c.hair, v=>{ c.hair = v; }, true));
    dl.appendChild(specRow("眼睛", c.eyes, v=>{ c.eyes = v; }));
    dl.appendChild(specRow("五官", c.face, v=>{ c.face = v; }));
    dl.appendChild(specRow("體態", c.body, v=>{ c.body = v; }, true));
    dl.appendChild(specRow("性格", c.personality, v=>{ c.personality = v; }, true));
    if(!editing && !(c.hair || c.eyes || c.face || c.body || c.personality))
      dl.appendChild(el("div","blank","還沒填，按右上角「編輯」就能打字。"));
    a.appendChild(dl);
    duo.appendChild(a);

    const b = el("section","col");
    b.appendChild(blkHead("色票", (c.palette||[]).length));
    b.appendChild(paletteRow(c));

    b.appendChild(blkHead("服裝", (c.outfits||[]).length,
      addBtn("＋ 服裝", ()=>{
        (c.outfits = c.outfits || []).push({ id:"o"+Date.now().toString(36), name:"新造型", zh:"", ko:"" });
        saveDB(); leaf = "fit"; renderStage();
      })));
    b.appendChild(fitList(c));

    b.appendChild(linksBlock(c));

    const flags = (c.notes || []).filter(n=> /雷|提醒|不要|誤解/.test(n.t || ""));
    if(flags.length && !editing){
      b.appendChild(blkHead("要小心"));
      flags.forEach(n=>{
        const d = el("div","marginal flag");
        d.appendChild(el("div","mh", n.t || "備註"));
        d.appendChild(el("div","mb", n.c || ""));
        b.appendChild(d);
      });
    }
    duo.appendChild(b);
    L.appendChild(duo);
    L.appendChild(hangulPanel(c, lang().t + "設定（預覽）"));
  }

  else if(leaf === "fit"){
    const w = el("div","wardrobe");
    (c.outfits || []).forEach((o,i)=>{
      const g = el("div","garment");
      const gh = el("div","gh");
      if(editing){
        gh.appendChild(field(o.name, v=>{ o.name = v; }, {cls:"gn-in", placeholder:"造型名稱"}));
      }else{
        gh.appendChild(el("span","gn", o.name || "服裝"));
      }
      gh.appendChild(el("div","gap"));
      if(editing){
        const x = el("button","tiny","✕");
        x.onclick = ()=>{ c.outfits.splice(i,1); saveDB(); renderStage(); };
        gh.appendChild(x);
      }else if(fitOf(o, lang().v)){
        const cb = el("button", null, "複製" + lang().t); cb.className = "mini";
        cb.onclick = ()=> copyText(fitOf(o, lang().v), "已複製「" + (o.name||"服裝") + "」");
        gh.appendChild(cb);
      }
      g.appendChild(gh);
      const zh = el("div","zh");
      zh.appendChild(field(o.zh, v=>{ o.zh = v; }, {multi:true, rows:3, placeholder:"中文描述"}));
      g.appendChild(zh);
      if(lang().v !== "tw"){
        const ko = el("div","ko");
        ko.appendChild(field(fitOf(o, lang().v), v=> setFit(o, lang().v, v), {multi:true, rows:3, placeholder:lang().t + "描述"}));
        g.appendChild(ko);
      }
      w.appendChild(g);
    });
    if(editing){
      const plus = el("button","garment-add","＋ 新增一套服裝");
      plus.onclick = ()=>{
        (c.outfits = c.outfits || []).push({ id:"o"+Date.now().toString(36), name:"新造型", zh:"", ko:"" });
        saveDB(); renderStage();
      };
      w.appendChild(plus);
    }else if(!(c.outfits||[]).length){
      const dl = el("dl","specs"); dl.appendChild(specRow("服裝","",()=>{})); w.appendChild(dl);
    }
    L.appendChild(w);
  }

  else if(leaf === "bi"){
    langPicker(L);
    const g = el("div","bi");
    if(lang().v !== "tw") g.appendChild(hangulPanel(c, "整段複製貼給畫師"));

    const h = el("div","hangul");
    const bar = el("div","bar");
    bar.appendChild(el("span","ko","中文"));
    bar.appendChild(el("span","zh","中文描述"));
    bar.appendChild(el("div","gap"));
    const b = el("button", null, "複製"); b.className = "mini";
    b.onclick = ()=> copyText(c.chineseDesc || "", "已複製中文描述");
    bar.appendChild(b);
    h.appendChild(bar);
    const t = el("div","text scroller");
    t.style.fontFamily = "var(--body)";
    t.appendChild(field(c.chineseDesc, v=>{ c.chineseDesc = v; }, {multi:true, rows:12, cls:"tall"}));
    h.appendChild(t);
    g.appendChild(h);
    L.appendChild(g);
  }

  else if(leaf === "note"){
    const m = el("div","margins scroller");
    const dl = el("dl","specs");
    dl.appendChild(specRow("性格", c.personality, v=>{ c.personality = v; }, true));
    m.appendChild(dl);

    m.appendChild(blkHead("備註", (c.notes||[]).length,
      addBtn("＋ 備註", ()=>{
        (c.notes = c.notes || []).push({ t:"⚠️ 踩雷紀錄", c:"" });
        saveDB(); renderStage();
      })));

    const notes = c.notes || [];
    if(notes.length){
      notes.forEach((n,i)=>{
        const flag = /雷|提醒|不要|誤解/.test(n.t || "");
        const d = el("div","marginal" + (flag ? " flag" : ""));
        if(editing){
          const top = el("div","m-top");
          top.appendChild(field(n.t, v=>{ n.t = v; }, {cls:"mh-in", placeholder:"標題"}));
          const x = el("button","tiny","✕");
          x.onclick = ()=>{ c.notes.splice(i,1); saveDB(); renderStage(); };
          top.appendChild(x);
          d.appendChild(top);
          d.appendChild(field(n.c, v=>{ n.c = v; }, {multi:true, rows:3, placeholder:"內容"}));
        }else{
          d.appendChild(el("div","mh", n.t || "備註"));
          d.appendChild(el("div","mb", n.c || ""));
        }
        m.appendChild(d);
      });
    }else{
      const d = el("div","marginal");
      d.appendChild(el("div","mh","備註"));
      d.appendChild(el("div","mb","還沒有踩雷紀錄。按上面的「＋ 備註」新增，例如「不要用 보브／웨이브 這個詞，畫師會誤解成直髮微彎」。"));
      m.appendChild(d);
    }
    L.appendChild(m);
  }

  else if(leaf === "ref"){
    const art = charArt(c);
    const bar = el("div","ref-bar");
    bar.appendChild(el("span","eyebrow","共 " + art.length + " 張"));
    bar.appendChild(el("div","gap"));
    const up = el("button", null, "＋ 上傳圖片"); up.className = "mini";
    up.onclick = ()=>{ pendingRefChar = c.id; document.getElementById("refFile").click(); };
    bar.appendChild(up);
    L.appendChild(bar);

    const g = el("div","plates");
    if(art.length){
      art.forEach((a,i)=>{
        const d = el("div","plate filled");
        d.title = a.name;
        const im = el("img"); im.src = a.src; im.alt = a.name;
        im.onclick = ()=> showArt(art, i, c);
        d.appendChild(im);

        const tools = el("div","plate-tools");
        const star = el("button","tiny", c.portrait === a.src || (!c.portrait && charPortrait(c) && charPortrait(c).src === a.src) ? "★" : "☆");
        star.title = "設為立繪";
        star.onclick = e=>{ e.stopPropagation(); c.portrait = a.src; saveDB(); renderStage(); toast("已設為立繪"); };
        tools.appendChild(star);
        if(a.ref){
          const x = el("button","tiny","✕");
          x.title = "刪除這張上傳的圖";
          x.onclick = e=>{
            e.stopPropagation();
            const k = c.refs.indexOf(a.ref);
            if(k >= 0) c.refs.splice(k,1);
            if(c.portrait === a.src) c.portrait = null;
            saveDB(); renderStage();
          };
          tools.appendChild(x);
        }
        d.appendChild(tools);
        g.appendChild(d);
      });
      for(let i = art.length; i < 8; i++) g.appendChild(el("div","plate"));
    }else{
      for(let i=0;i<8;i++){
        const d = el("div","plate");
        if(i === 0) d.innerHTML = "按右上角上傳<br>或放進<br>圖片/角色/" + esc(c.folder || c.name) + "/";
        g.appendChild(d);
      }
    }
    L.appendChild(g);
  }
  return L;
}

function hangulPanel(c, label){
  const okd = lang().v === "ko" ? c.koVerified : lang().v === "tw" || (c.okLang || {})[lang().v];
  const h = el("div","hangul");
  const bar = el("div","bar");
  bar.appendChild(el("span","ko", lang().own));
  bar.appendChild(el("span","zh", label || lang().t + "設定"));
  if(editing){
    bar.appendChild(chk(okd, "我校對過了",
      v=>{ if(lang().v === "ko") c.koVerified = v; else (c.okLang = c.okLang || {})[lang().v] = v; renderStage(); }));
  }else{
    bar.appendChild(el("span", okd ? "pill ok" : "pill warn",
                       okd ? "你確認過" : "草稿 · 待校對"));
  }
  bar.appendChild(el("div","gap"));
  const b = el("button", null, "複製整段"); b.className = "mini";
  b.onclick = ()=> copyText(descOf(c, lang().v), "已複製" + lang().t + "設定");
  bar.appendChild(b);
  h.appendChild(bar);

  const t = el("div","text scroller");
  t.appendChild(field(descOf(c, lang().v), v=> setDesc(c, lang().v, v), {multi:true, rows:10, cls:"tall kr"}));
  h.appendChild(t);
  return h;
}

/* 上傳參考圖 */
let pendingRefChar = null;
function addRefImage(file){
  const c = DB.characters.find(x=> x.id === pendingRefChar) || DB.characters[ci];
  shrinkImage(file, 1200, src=>{
    const r = { name: file.name.replace(/\.[^.]+$/,""), src: src };
    (c.refs = c.refs || []).push(r);
    saveDB(); if(sheetNow) sheetNow.added(c, r); else renderStage();
    toast("圖片已加入");
  });
}

/* ── 看圖視窗 ───────────────────────────────────── */
let artList = [], artIdx = 0;

function showArt(list, idx, c){
  if(!list || !list.length) return;
  artList = list; artIdx = Math.max(0, idx);
  const old = document.getElementById("artwin"); if(old) old.remove();

  const w = el("div","window"); w.id = "artwin";
  const bar = el("div","title-bar");
  const t = el("div","title-bar-text"); bar.appendChild(t);
  const ctrl = el("div","title-bar-controls");
  const x = el("button"); x.setAttribute("aria-label","Close");
  x.onclick = closeArt;
  ctrl.appendChild(x); bar.appendChild(ctrl);
  w.appendChild(bar);

  const body = el("div","window-body");
  const frame = el("div","art-frame");
  const im = el("img"); frame.appendChild(im);
  body.appendChild(frame);

  const row = el("div","art-nav");
  const prev = el("button", null, "◀"); prev.onclick = ()=> stepArt(-1);
  const info = el("span","of num");
  const next = el("button", null, "▶"); next.onclick = ()=> stepArt(1);
  row.appendChild(prev); row.appendChild(info); row.appendChild(next);
  body.appendChild(row);
  w.appendChild(body);
  document.getElementById("desktop").appendChild(w);

  w._paint = ()=>{
    const a = artList[artIdx];
    im.src = a.src; im.alt = a.name;
    t.textContent = (c ? c.name + " — " : "") + a.name;
    info.textContent = (artIdx+1) + " / " + artList.length;
    prev.disabled = next.disabled = artList.length < 2;
  };
  w._paint();
}
function stepArt(d){
  const w = document.getElementById("artwin"); if(!w) return;
  artIdx = (artIdx + d + artList.length) % artList.length;
  w._paint();
}
function closeArt(){
  const w = document.getElementById("artwin"); if(w) w.remove();
}

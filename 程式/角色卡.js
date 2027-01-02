/* ============================================================
   角色卡
   把一個角色排成一張可以傳給畫師的圖。每一項都能勾要不要放，也能自己拖排版。

   特徵：把「設定對照」那段文字拆成一項一項（髮型、眼睛、刺青…），不用重打。
   在這裡改的字、勾的項目只影響這張卡，存在 c.card，不會動到原本的設定：
     off {項目:true 不放／false 要放}、tx {項目:{語言:改過的字}}、kind {項目:改過的分類}
     order 特徵的順序、own 自己加的特徵、texts 自己加的文字、pics 放哪些圖
     lay 排版（left／right／top／free）、pos 自己拖的位置 {x,y,w}、fs 字的大小
   圖片一律用 委託圖.js 的 photo() 放。任兩塊都不會疊在一起（cardSettle）。
   ============================================================ */
const CARD_KINDS = {
  hair:["髮型", W("머리","髪型","Hair","发型","髮型")], eyes:["眼睛", W("눈","目","Eyes","眼睛","眼睛")], face:["五官", W("얼굴","顔立ち","Face","五官","五官")],
  skin:["膚色", W("피부","肌","Skin","肤色","膚色")], height:["身高", W("키","身長","Height","身高","身高")], body:["體態", W("체형","体型","Build","体型","體態")],
  ears:["耳朵、角、尾巴", W("귀 / 뿔 / 꼬리","耳・角・しっぽ","Ears / horns / tail","耳朵、角、尾巴","耳朵、角、尾巴")], mark:["痣、疤、刺青", W("점 / 흉터 / 타투","ほくろ・傷・タトゥー","Moles / scars / tattoos","痣、疤、纹身","痣、疤、刺青")],
  acc:["飾品", W("액세서리","アクセサリー","Accessories","饰品","飾品")], style:["穿著風格", W("스타일","服装の雰囲気","Style","穿着风格","穿著風格")], item:["隨身物品", W("소지품","持ち物","Belongings","随身物品","隨身物品")],
  personality:["個性、氣質", W("성격 / 분위기","性格・雰囲気","Personality","性格、气质","個性、氣質")], age:["年齡", W("나이","年齢","Age","年龄","年齡")], job:["身分、職業", W("직업","職業","Occupation","身份、职业","身分、職業")],
  like:["喜歡的東西", W("좋아하는 것","好きなもの","Likes","喜欢的东西","喜歡的東西")], avoid:["請不要畫成", W("피해 주세요","避けてほしいこと","Please avoid","请不要画成","請不要畫成")], more:["其他", W("기타","その他","Other","其他","其他")]
};
/* 看關鍵字猜這一段是哪一類。猜錯了使用者可以自己改 */
const CARD_GUESS = {
  ko:[["age",/^나이|^\d+\s*세/],["job",/^직업/],["height",/^키\s*[:：\d]|\d+\s*cm/],["mark",/흉터|문신|타투|눈물점|(볼|입|눈|목)\S*\s*(아래\s*)?점/],["acc",/리본|안경|귀걸이|목걸이|머리띠|핀|피어싱|액세서리|커프|장갑/],["hair",/머리|헤어|단발|보브|포니테일|양갈래|가르마|금발|블론드/],["eyes",/눈(?!썹|물)|오드아이|동공/],["ears",/귀|뿔|꼬리/],["skin",/피부/],["body",/체형|몸|어깨|근육|골격|글래머/],["face",/눈썹|얼굴|입술|콧|볼(?!더|륨)|수염/],["style",/스타일|의상|옷|티셔츠|셔츠|스커트|치마|바지|재킷|군화|니트|코트|교복|원피스|터틀넥|목도리|패션/],["item",/소지|권총/],["personality",/성격|분위기|느낌|무표정|과묵|츤데레/]],
  ja:[["age",/^年齢|^\d+\s*歳/],["job",/^職業/],["height",/身長|\d+\s*cm/],["mark",/傷|タトゥー|ほくろ|刺青/],["acc",/リボン|眼鏡|メガネ|ピアス|髪飾り|ネックレス/],["hair",/髪|ヘア|ボブ|ポニーテール/],["eyes",/目|瞳/],["ears",/耳|角|しっぽ|尻尾/],["skin",/肌/],["face",/顔|眉|唇|鼻/],["style",/服|スタイル|系|シャツ|スカート|制服/],["personality",/性格|雰囲気/],["body",/体型|筋肉|肩/]],
  en:[["age",/^age|years old/i],["job",/^(job|occupation)/i],["height",/height|\d+\s*cm/i],["mark",/scar|tattoo|mole/i],["acc",/ribbon|glasses|earring|necklace|hairpin/i],["hair",/hair|bangs|bob|ponytail/i],["eyes",/\beyes?\b|iris|pupil/i],["ears",/\bears?\b|horn|tail/i],["skin",/skin/i],["face",/face|brow|lips|nose/i],["style",/style|outfit|shirt|skirt|dress|coat|jacket|uniform/i],["personality",/personality|vibe|mood|cheerful|calm/i],["body",/build|body|shoulder|muscle/i]],
  tw:[["height",/身高|\d+\s*(cm|公分)/],["age",/\d+\s*[歲岁]/],["job",/職業|职业|顧問|獵人|身分|身份/],["mark",/疤|刺青|纹身|痣/],["acc",/緞帶|缎带|眼鏡|眼镜|耳環|耳环|耳骨|項鍊|项链|飾|饰/],["hair",/[髮发]|瀏海|刘海|馬尾|马尾|丸子|鮑伯|自然捲/],["eyes",/眼|瞳/],["ears",/[鹿貓猫兔狐狼]耳|[鹿龍龙]角|尾巴/],["skin",/[膚肤]/],["face",/臉|脸|眉|五官|唇|鼻|鬍/],["style",/風格|风格|衣|裙|褲|裤|靴|襯衫|衬衫|制服|圍巾|外套|針織|高領/],["item",/手持|手槍/],["personality",/性格|個性|个性|氣質|气质|氣場/],["body",/身材|身形|體態|骨架|肩|肌肉|手臂/]]
}; CARD_GUESS.cn = CARD_GUESS.tw;
const CARD_HEAD = /^(나이|직업|성격|체형|헤어스타일|분위기|年齢|職業|性格|age|job|occupation|personality|年齡|職業|性格|個性)\s*[:：]\s*/i;
/* 自用版在這裡接上翻譯：(中文陣列, 語言) → 翻好的陣列。公開版沒有 */
let cardTranslate = null;

const cardOf = c=> c.card = c.card || {};
/* 一段設定文字 → 一項一項。id 是「分類＃第幾個」，換語言時勾選才對得上 */
function cardSplit(t, l){
  const zh = l === "tw" || l === "cn", out = [], n = {};
  (t || "").split(zh ? /[。；，\n]+/ : /\s\/\s(?![^(（]*[)）])|\n+/).map(x=> x.replace(/^\s*[-・•▪]\s*/, "").trim()).filter(Boolean).forEach(x=>{
    const hit = CARD_GUESS[l].find(g=> g[1].test(x)), k = hit ? hit[0] : "more", last = out[out.length-1];
    if(zh && last && (!hit || last.k === k)){ last.text += "，" + x; return; }      /* 中文用逗號分，沒頭沒尾的接回前一句 */
    n[k] = n[k] || 0; out.push({ id:k + "#" + n[k]++, k, text:k === "more" ? x : x.replace(CARD_HEAD, "") });
  });
  return out;
}
/* 這個角色的所有特徵，照順序。{id,k,name,zh,text,miss,on,own} */
function cardRows(c, l){
  const d = cardOf(c), tx = d.tx || {}, off = d.off || {}, kd = d.kind || {};
  const tw = cardSplit(c.chineseDesc, "tw"); ["hair","eyes","face","body","personality"].forEach(k=>{ const v = (c[k] || "").trim(); if(v && !tw.some(r=> r.k === k)) tw.push({ id:k + "#0", k, text:v }); });
  const has = l === "tw" ? [] : cardSplit(descOf(c, l), l), rows = [];
  /* 中文對照：同一類的數量一樣才一個對一個，不一樣就全放在第一個，免得對錯 */
  has.forEach(r=>{ const z = tw.filter(x=> x.k === r.k), same = z.length === has.filter(x=> x.k === r.k).length, n = +r.id.split("#")[1]; rows.push({ id:r.id, k:r.k, zh:same ? z[n].text : n ? "" : z.map(x=> x.text).join("；"), text:r.text }); });
  tw.forEach(r=>{ if(l === "tw") rows.push({ id:r.id, k:r.k, zh:r.text, text:r.text }); else if(!has.some(x=> x.k === r.k)) rows.push({ id:r.id, k:r.k, zh:r.text, text:"", later:has.length > 0 }); });
  (d.own || []).forEach(o=> rows.push({ id:o.id, k:o.k, name:o.name, zh:"", text:"", own:o }));
  const list = rows.filter(r=> !(r.k === "age" && c.age)).map(r=>{
    const t = tx[r.id] || {}; if(t.tw != null) r.zh = t.tw; if(l === "tw") r.text = r.zh; else if(t[l] != null) r.text = t[l];
    r.k = kd[r.id] || r.k; r.miss = l !== "tw" && !r.text.trim() && !!r.zh.trim(); r.show = r.text.trim() || r.zh.trim(); r.on = off[r.id] == null ? !r.later : !off[r.id]; return r;
  });
  const o = d.order || []; return list.map((r,i)=>[r, o.includes(r.id) ? o.indexOf(r.id) : o.length + i]).sort((a,b)=> a[1] - b[1]).map(x=> x[0]);
}
const cardLabel = (r, l)=> r.name ? say((r.own && r.own.nt) || {}, l) || r.name : say(CARD_KINDS[r.k][1], l);
const cardFits = c=> (c.outfits || []).filter(o=> (o.zh || "").trim() || fitOf(o, lang().v) || fitPics(o).length);
const cardOn = (c, id)=> !((cardOf(c).off || {})[id]);
const cardFitPic = (c, o)=> { const v = (cardOf(c).off || {})["fp:" + o.id]; return v == null ? !cardOf(c).noFit : !v; };
const cardPal = c=> (c.palette || []).filter((s,i)=> s.h && cardOn(c, "s:" + i));
const cardWords = (t, l)=> ((t.t || {})[l] || "").trim() || ((t.t || {}).tw || "").trim();

/* ── 一塊一塊的內容 ──────────────────────────────
   每塊：{ id, name, draw(筆, x, y, 寬) → 高 } */
async function cardBlocks(c, l){
  const d = cardOf(c), fs = d.fs || 1, out = [], S = n=> Math.round(n*fs), G = "#6a6f79";
  const title = (p, t, x, y, w)=> p.text(t, x, y, w, 24, { b:1, c:G }) + 4;
  const off = d.off || {}, col = /^#[0-9a-f]{6}$/i.test(c.color || "") ? c.color : "#3F7FD0";
  out.push({ id:"head", name:"名字", draw(p, x, y, w){
    let h = d.noTitle ? 0 : p.text(say(SH.card, l), x, y, w, 26, { b:1, c:G }); const y0 = y + h;
    h += p.text(say(whoW(c, [c], true), l), x + 34, y + h, w - 34, 64, { b:1, lh:1.3 });
    const named = DB.settings.showNames || whoSex(c) === "x", who = shWho({ sex:named && !off.sex ? c.sex : "", age:off.age ? "" : c.age }, l); if(who) h += p.text(who, x + 34, y + h, w - 34, 27, { c:"#4a4e57" });
    p.rect(col, x, y0 + 8, 12, y + h - y0 - 14); return h;
  } });
  for(const a of sheetPics("card", c)){
    const im = await shLoad(a.src); if(!im || !im.width) continue; const r = im.width/im.height;
    out.push({ id:"p:" + a.key, name:"圖片", pic:r, draw:(p, x, y, w)=> p.photo(im, x, y, w, w/r, { by:(a.m.by || "").trim(), ai:!!a.m.isAI }) - 10 });
  }
  const rows = cardRows(c, l).filter(r=> r.on && r.show);
  if(rows.length) out.push({ id:"feat", name:"特徵", draw(p, x, y, w){
    let h = title(p, say(SH.desc, l), x, y, w) + 4; const lw = w >= 560 ? Math.min(230, w*.3) : 0;
    rows.forEach(r=>{ const t = cardLabel(r, l); if(lw){ const a = p.text(t, x, y + h, lw - 20, S(24), { b:1, c:G, lh:1.9 }), b = p.text(r.show, x + lw, y + h, w - lw, S(28), { lh:1.65 }); h += Math.max(a, b) + 10; } else { h += p.text(t, x, y + h, w, S(23), { b:1, c:G, lh:1.5 }); h += p.text(r.show, x, y + h, w, S(28), { lh:1.6 }) + 12; } });
    return h - 8;
  } });
  for(const o of cardFits(c)){
    if(!cardOn(c, "fit:" + o.id)) continue;
    const t = (fitOf(o, l) || o.zh || "").trim(), ims = []; if(cardFitPic(c, o)) for(const q of fitPics(o)){ const im = await shLoad(q.src); if(im && im.width) ims.push([q, im]); }
    if(!t && !ims.length) continue;
    out.push({ id:"fit:" + o.id, name:"服裝" + (o.name ? "：" + o.name : ""), draw(p, x, y, w){
      let h = title(p, say(SH.wear, l), x, y, w); if(t) h += p.text(t, x, y + h, w, S(28), { lh:1.65 }) + 8;
      const per = Math.max(1, Math.min(ims.length, Math.floor((w + SH_GAP)/250))), cw = Math.min(420, (w - SH_GAP*(per-1))/per);
      for(let i = 0; i < ims.length; i += per){ h += 8; h += Math.max(...ims.slice(i, i + per).map(([q,im],n)=>{ const X = x + n*(cw + SH_GAP), z = Math.min(cw/im.width, 560/im.height), by = fitSay(q.by); let k = p.photo(im, X, y + h, im.width*z, im.height*z, { ai:!!q.isAI }); if(by) k += p.text(say(FIT_BY, l) + by, X, y + h + k, cw, 24, { c:"#4a4e57", lh:1.45 }); return k; })) + 8; }
      return h;
    } });
  }
  const pal = cardPal(c);
  if(pal.length) out.push({ id:"pal", name:"色票", draw(p, x, y, w){
    let h = title(p, say(SH.color, l), x, y, w) + 6, hh = 0; const per = Math.max(1, Math.floor((w + 18)/148));
    pal.forEach((s,i)=>{ if(i && i % per === 0){ h += hh; hh = 0; } const X = x + (i % per)*148, Y = y + h; p.rect("#c9ccd3", X-2, Y-2, 134, 68); p.rect(s.h, X, Y, 130, 64);
      let k = 72 + p.text(s.h.toUpperCase(), X, Y + 72, 130, 23, { lh:1.35 }); const n = shPart(s.n, l); if(n) k += p.text(n, X, Y + k, 130, 22, { c:"#4a4e57", lh:1.35 }); hh = Math.max(hh, k + 14); });
    return h + hh;
  } });
  (d.texts || []).forEach(t=>{ const v = cardWords(t, l); if(v) out.push({ id:"t:" + t.id, name:"文字", draw:(p, x, y, w)=> p.text(v, x, y, w, S(t.big ? 40 : 28), { b:!!t.big, lh:t.big ? 1.45 : 1.65 }) }); });
  return out;
}

/* ── 排版 ───────────────────────────────────────── */
const CARD_GAP = 30;
function cardAuto(c, B, H){
  const P = SH_P, IN = SH_W - P*2, pos = {}, pics = B.filter(b=> b.pic), rest = B.filter(b=> !b.pic && b.id !== "head"), lay = ["left","right","top"].includes(cardOf(c).lay) ? cardOf(c).lay : pics.length > 2 ? "top" : "left";
  let y = P; const put = (b, x, yy, w)=>{ pos[b.id] = { x, y:yy, w }; return H(b, w); }; const head = B[0]; y += put(head, P, y, IN) + CARD_GAP;
  const duo = top=>{ const w = (IN - 56)/2, ys = [top, top]; rest.forEach((b,i)=>{ const k = i === 0 ? 0 : ys[1] <= ys[0] ? 1 : 0; ys[k] += put(b, P + k*(w + 56), ys[k], w) + CARD_GAP; }); };
  if(!pics.length){ duo(y); return pos; }
  if(lay === "top"){
    const per = pics.length <= 3 ? pics.length : pics.length === 4 ? 2 : 3;
    for(let i = 0; i < pics.length; i += per){ const r = pics.slice(i, i + per), h = Math.min(640, (IN - SH_GAP*(r.length-1))/r.reduce((s,b)=> s + b.pic, 0)); let x = P; const hs = r.map(b=>{ const k = put(b, x, y, h*b.pic); x += h*b.pic + SH_GAP; return k; }); y += Math.max(...hs) + CARD_GAP; }
    duo(y + 8); return pos;
  }
  const two = pics.length > 2, w = two ? 680 : Math.round(Math.min(660, Math.max(...pics.map(b=> 860*b.pic)))), px = lay === "left" ? P : SH_W - P - w, tx = lay === "left" ? P + w + 56 : P, tw = IN - w - 56, ys = [y, y], cw = two ? (w - SH_GAP)/2 : w;
  pics.forEach(b=>{ const k = two && ys[1] < ys[0] ? 1 : 0; ys[k] += put(b, px + k*(cw + SH_GAP), ys[k], cw) + CARD_GAP; });
  rest.forEach(b=>{ y += put(b, tx, y, tw) + CARD_GAP; }); return pos;
}
/* 有疊到的往下推，first 是剛剛拖的那塊，它不動 */
function cardSettle(pos, H, first){
  const ids = Object.keys(pos).sort((a,b)=> a === first ? -1 : b === first ? 1 : pos[a].y - pos[b].y || pos[a].x - pos[b].x), done = [];
  ids.forEach(id=>{ const a = pos[id]; a.h = H(id, a.w); for(let go = true; go;){ go = false; done.forEach(b=>{ if(a.x < b.x + b.w + 8 && b.x < a.x + a.w + 8 && a.y < b.y + b.h + 14 && b.y < a.y + a.h + 14){ a.y = b.y + b.h + 20; go = true; } }); } done.push(a); });
  return pos;
}
async function cardCanvas(c, l, first){
  const d = cardOf(c), B = await cardBlocks(c, l), memo = {}, M = shPen(l), H = (b, w)=>{ const k = b.id + "|" + Math.round(w); return memo[k] = memo[k] || Math.ceil(b.draw(M, 0, 0, w)); }, by = {}; B.forEach(b=>{ by[b.id] = b; });
  let pos = {};
  if(d.lay === "free" && d.pos){
    let end = 0; B.forEach(b=>{ const p = d.pos[b.id]; if(p){ pos[b.id] = { x:p.x, y:p.y, w:p.w }; end = Math.max(end, p.y + H(b, p.w)); } });
    B.forEach(b=>{ if(!pos[b.id]){ const w = b.pic ? Math.min(500, 640*b.pic) : 700; pos[b.id] = { x:SH_P, y:end + CARD_GAP, w }; end += CARD_GAP + H(b, w); } });
  }else pos = cardAuto(c, B, H);
  cardSettle(pos, (id, w)=> H(by[id], w), first);
  const pen = shPen(l); let y = SH_P; B.forEach(b=>{ const p = pos[b.id]; b.draw(pen, p.x, p.y, p.w); y = Math.max(y, p.y + p.h); });
  y += 44; pen.rect("#e3e5ea", SH_P, y, SH_W - SH_P*2, 2); y += 22; y += pen.text(say(SH.made, l), SH_P, y, SH_W - SH_P*2, 23, { c:"#5b606a", lh:1.55 }) + SH_P - 20;
  return { cv:shPaper(pen.ops, y), pos, names:by, h:y };
}

/* ── 視窗 ───────────────────────────────────────── */
function openCard(c){
  const d = cardOf(c), L = ()=> lang().v, max = 9, box = el("div","sheet card-sheet"), side = el("div","sheet-side scroller"), view = el("div","sheet-view scroller"); box.appendChild(view); box.appendChild(side);
  const save = el("button","solid sheet-save","↓ 存成圖片"), back = [], page = el("div","card-page"); let run = 0, now = null, wait = 0, tabAt = "what", openRow = "", busy = false, first = "", pick = "", snap = JSON.stringify(d);
  const keep = ()=>{ const s = JSON.stringify(d); if(s !== snap){ back.push(snap); if(back.length > 40) back.shift(); snap = s; } saveDB(); };
  const redo = all=>{ keep(); if(all !== false) controls(); paint(); };
  const undo = ()=>{ const s = back.pop(); if(!s) return; Object.keys(d).forEach(k=> delete d[k]); Object.assign(d, JSON.parse(s)); snap = s; first = ""; saveDB(); controls(); paint(); };
  const later = ()=>{ clearTimeout(wait); wait = setTimeout(()=>{ keep(); paint(); upd(); warns(); }, 400); };
  const flip = (id, on)=>{ (d.off = d.off || {})[id] = !on; redo(); };
  const tx = (id, l, v)=>{ const t = d.tx = d.tx || {}; (t[id] = t[id] || {})[l] = v; later(); };
  let ub = null; const upd = ()=>{ if(ub) ub.disabled = !back.length; };

  const paint = async()=>{
    const me = ++run; save.disabled = true; let n = null; try{ n = await cardCanvas(c, L(), first); }catch(e){ console.error(e); } if(me !== run) return;
    if(!n){ toast("預覽做不出來，換一張圖試試看", true); return; }
    now = n; n.cv.setAttribute("role","img"); n.cv.setAttribute("aria-label","角色卡預覽"); n.cv.onclick = ()=>{ if(tabAt === "what") view.classList.toggle("big"); };
    page.textContent = ""; page.appendChild(n.cv); page.classList.toggle("lay", tabAt === "lay"); if(!page.isConnected) view.appendChild(page); save.disabled = false; if(tabAt === "lay") handles();
  };
  /* 把現在看到的位置記下來，之後就照自己排的 */
  const free = ()=>{ const keepPos = d.lay === "free" ? d.pos || {} : {}; d.pos = Object.assign({}, keepPos); Object.keys(now.pos).forEach(k=>{ const p = now.pos[k]; d.pos[k] = { x:Math.round(p.x), y:Math.round(p.y), w:Math.round(p.w) }; }); d.lay = "free"; };
  const edges = id=>{ const a = [SH_P, SH_W/2]; Object.keys(now.pos).forEach(k=>{ if(k !== id){ a.push(now.pos[k].x); a.push(now.pos[k].x + now.pos[k].w); } }); return a.concat(SH_W - SH_P); };
  const near = (v, a)=>{ const t = a.find(x=> Math.abs(x - v) < 14); return t == null ? v : t; };
  const move = (id, dx, dy, dw)=>{
    free(); const p = d.pos[id], b = now.names[id], e = edges(id), min = b.pic ? 140 : 260;
    if(dw) p.w = Math.max(min, Math.min(SH_W - 24 - p.x, near(p.x + p.w + dw, e) - p.x));
    else{ let x = p.x + dx; const l = near(x, e), r = near(x + p.w, e); x = l !== x ? l : r !== x + p.w ? r - p.w : x; p.x = Math.round(Math.max(24, Math.min(SH_W - 24 - p.w, x))); p.y = Math.round(Math.max(24, p.y + dy)); }
    first = pick = id; paint().then(()=>{ free(); keep(); upd(); });
  };
  function handles(){
    Object.keys(now.pos).forEach(id=>{
      const p = now.pos[id], b = now.names[id], h = el("div","card-h" + (pick === id ? " on" : "")); h.tabIndex = 0; h.dataset.id = id; h.setAttribute("role","group"); h.setAttribute("aria-label", b.name + "，拖曳或用方向鍵移動");
      h.style.cssText = "left:" + p.x/SH_W*100 + "%;top:" + p.y/now.h*100 + "%;width:" + p.w/SH_W*100 + "%;height:" + p.h/now.h*100 + "%"; h.appendChild(el("span", null, b.name));
      const g = el("i"); g.title = "拖這裡調寬度"; h.appendChild(g);
      const drag = (e, size)=>{ e.preventDefault(); e.stopPropagation(); h.setPointerCapture(e.pointerId); page.querySelectorAll(".card-h.on").forEach(n=> n.classList.remove("on")); h.classList.add("on","go"); pick = id;
        const k = SH_W/page.clientWidth, x0 = e.clientX, y0 = e.clientY, s0 = view.scrollTop; let dx = 0, dy = 0;
        h.onpointermove = v=>{ const r = view.getBoundingClientRect(); if(v.clientY > r.bottom - 30) view.scrollTop += 14; else if(v.clientY < r.top + 30) view.scrollTop -= 14; dx = v.clientX - x0; dy = v.clientY - y0 + view.scrollTop - s0; if(size) h.style.width = Math.max(30, p.w/k + dx) + "px"; else h.style.translate = dx + "px " + dy + "px"; };
        h.onpointerup = h.onpointercancel = ()=>{ h.onpointermove = h.onpointerup = h.onpointercancel = null; h.classList.remove("go"); if(Math.abs(dx) + Math.abs(dy) < 4){ h.style.translate = ""; return; } size ? move(id, 0, 0, dx*k) : move(id, dx*k, dy*k); }; };
      h.onpointerdown = e=> drag(e, false); g.onpointerdown = e=> drag(e, true);
      h.onkeydown = e=>{ const m = { ArrowLeft:[-20,0], ArrowRight:[20,0], ArrowUp:[0,-20], ArrowDown:[0,20] }[e.key]; if(!m) return; e.preventDefault(); move(id, m[0], m[1]); setTimeout(()=>{ const n = [...page.querySelectorAll(".card-h")].find(x=> x.dataset.id === id); if(n) n.focus(); }, 120); };
      page.appendChild(h);
    });
  }
  save.onclick = ()=>{ const name = "角色卡_" + whoW(c, [c]).tw.replace(/[\\\/:*?"<>|]/g, "") + ".png"; try{ now.cv.toBlob(b=>{ if(b) saveFile(b, name); else toast("存檔失敗", true); }, "image/png"); }catch(e){ toast("放在資料夾裡的圖，直接點開網頁時存不了。請改用「＋ 加圖」放進來", true); } };

  const area = (v, ph, fn)=>{ const t = el("textarea"); t.value = v || ""; t.rows = 2; t.placeholder = ph; t.setAttribute("aria-label", ph); t.oninput = ()=> fn(t.value); return t; };
  const head = (t, note)=>{ const h = el("div","sheet-hd"); h.appendChild(el("b", null, t)); if(note) h.appendChild(el("span", null, note)); side.appendChild(h); return h; };
  const shift = (i, n)=>{ const a = cardRows(c, L()).map(r=> r.id), x = a.splice(i, 1)[0]; a.splice(i + n, 0, x); d.order = a; redo(); };
  const line = (on, t, sub, flag, fn)=>{ const r = el("div","card-row" + (on ? "" : " no")), k = el("input"); k.type = "checkbox"; k.checked = on; k.setAttribute("aria-label", "放「" + t + "」"); k.onchange = ()=> fn(k.checked); r.appendChild(k); const m = el("div","card-tx"); m.appendChild(el("b", null, t)); if(sub) m.appendChild(el("span", null, sub)); if(flag) m.appendChild(el("em", null, flag)); r.appendChild(m); side.appendChild(r); return r; };
  const mini = (t, title, fn)=>{ const b = el("button","mini", t); b.title = title; b.setAttribute("aria-label", title); b.onclick = fn; return b; };
  const edit = (r, zh, out, putZh, putOut, more)=>{ const e = el("div","card-ed"); e.appendChild(area(zh, "中文", putZh)); if(L() !== "tw") e.appendChild(area(out, lang().t + "（會印在圖上）", putOut)); if(more) more(e); r.after(e); };

  /* 還沒翻的地方：[中文, 翻好後放哪裡] */
  const todos = ()=>{
    const l = L(), o = []; if(l === "tw") return o;
    cardRows(c, l).forEach(r=>{ if(r.on && r.miss) o.push([r.zh.trim(), v=>{ const t = d.tx = d.tx || {}; (t[r.id] = t[r.id] || {})[l] = v; }]); });
    cardFits(c).forEach(f=>{ if(cardOn(c, "fit:" + f.id) && !fitOf(f, l) && (f.zh || "").trim()) o.push([f.zh.trim(), v=> setFit(f, l, v)]); });
    (d.texts || []).forEach(t=>{ if(((t.t || {}).tw || "").trim() && !(t.t[l] || "").trim()) o.push([t.t.tw.trim(), v=>{ t.t[l] = v; }]); });
    return o;
  };
  /* 上面的提醒。打字時也會更新，所以跟其他欄位分開畫 */
  const warns = ()=>{
    const old = side.querySelector(".card-warn"), bar = side.querySelector(".card-top"); if(old) old.remove(); if(tabAt !== "what" || !bar) return;
    const todo = todos(), miss = []; if(todo.length) miss.push(todo.length + " 個地方還沒有" + lang().t + "，圖上先放中文。按「改」可以自己填。");
    if(sheetPics("card", c).some(a=> a.m.isAI)) miss.push("有 AI 生成的圖。圖下面會標出來，有些畫師不收，先看須知。");
    if(!miss.length) return;
    const w = el("div","form-warn card-warn"); w.appendChild(el("b", null, "傳之前看一下")); miss.forEach(t=> w.appendChild(el("div", null, t)));
    if(todo.length && cardTranslate){ const b = el("button","mini", busy ? "正在翻…" : "✨ 請 Claude 翻成" + lang().t); b.disabled = busy; b.onclick = async()=>{ const l = lang(); busy = true; warns(); let r = null; try{ r = await cardTranslate(todo.map(x=> x[0]), l); }catch(e){ console.error(e); } busy = false; if(r && lang() === l){ todo.forEach((x,i)=> x[1](r[i])); toast("翻好了，可以再自己改"); } if(box.isConnected) redo(); else saveDB(); }; w.appendChild(b); }
    bar.after(w);
  };
  const controls = ()=>{
    const top = side.scrollTop, rows = cardRows(c, L()), fits = cardFits(c);
    side.textContent = ""; const bar = el("div","card-top"); bar.appendChild(save); ub = mini("↶","上一步", undo); upd(); bar.appendChild(ub); side.appendChild(bar);
    const tabs = el("div","card-tabs"); [["what","內容"],["lay","排版"]].forEach(([k,t])=>{ const b = el("button", tabAt === k ? "on" : "", t); b.setAttribute("aria-pressed", tabAt === k ? "true" : "false"); b.onclick = ()=>{ tabAt = k; view.classList.remove("big"); side.scrollTop = 0; controls(); paint(); }; tabs.appendChild(b); }); side.appendChild(tabs);
    if(tabAt === "lay"){ layout(); return; }
    const lg = el("div","tpl-list"); LANGS.forEach(l=>{ const b = el("button","tpl" + (l === lang() ? " on" : ""), l.t); b.setAttribute("aria-pressed", l === lang() ? "true" : "false"); b.onclick = ()=>{ DB.settings.lang = l.v; openRow = ""; saveDB(); controls(); paint(); }; lg.appendChild(b); }); side.appendChild(lg);

    head("特徵", "勾要放的");
    const sx = [["sex","性別",c.sex],["age","年齡",c.age]].filter(x=> x[2]), basic = el("div","card-basic"); basic.appendChild(whoToggle(()=>{ controls(); paint(); })); sx.forEach(([id,t,v])=>{ if(id === "sex" && !DB.settings.showNames && whoSex(c) !== "x") return; basic.appendChild(chk(cardOn(c, id), t + "：" + v, x=> flip(id, x))); }); side.appendChild(basic);
    rows.forEach((r,i)=>{
      const name = r.name || CARD_KINDS[r.k][0], n = line(r.on, name, r.zh || r.text || "還沒填", r.on && r.miss ? "還沒有" + lang().t + "，圖上先放中文" : "", v=> flip(r.id, v)), b = el("div","card-bt");
      if(i) b.appendChild(mini("↑","往上移", ()=> shift(i, -1))); if(i < rows.length - 1) b.appendChild(mini("↓","往下移", ()=> shift(i, 1)));
      b.appendChild(mini(openRow === r.id ? "收" : "改","改這一項", ()=>{ openRow = openRow === r.id ? "" : r.id; controls(); })); n.appendChild(b);
      if(openRow === r.id) edit(n, r.zh, r.text, v=> tx(r.id, "tw", v), v=> tx(r.id, L(), v), e=>{
        if(!r.name) e.appendChild(sel(r.k, Object.keys(CARD_KINDS).map(k=>({ v:k, t:"分類：" + CARD_KINDS[k][0] })), v=>{ (d.kind = d.kind || {})[r.id] = v; redo(); }));
        else if(L() !== "tw") e.appendChild(inp((r.own.nt || {})[L()], v=>{ (r.own.nt = r.own.nt || {})[L()] = v; later(); }, { placeholder:"「" + r.name + "」的" + lang().t }));
        if(r.own) e.appendChild(mini("刪掉這一項","刪掉這一項", ()=>{ d.own = d.own.filter(o=> o !== r.own); openRow = ""; redo(); }));
        else if((d.tx || {})[r.id]) e.appendChild(mini("還原","還原成設定裡的字", ()=>{ delete d.tx[r.id]; redo(); })); });
    });
    const add = (k, name)=>{ const o = { id:"own" + Date.now().toString(36), k, name }; (d.own = d.own || []).push(o); openRow = o.id; redo(); const t = side.querySelector(".card-ed textarea"); if(t) t.focus(); };
    const ch = el("details","card-add"); ch.appendChild(el("summary", null, "＋ 加一項特徵")); const cl = el("div","tpl-list"); Object.keys(CARD_KINDS).forEach(k=>{ const b = el("button","tpl", CARD_KINDS[k][0]); b.onclick = ()=> add(k); cl.appendChild(b); }); const ob = el("button","tpl","自己取名…"); ob.onclick = ()=> askText("這一項叫什麼？", "", v=>{ if(v) add("more", v); }); cl.appendChild(ob); ch.appendChild(cl); side.appendChild(ch);

    if(fits.length) head("服裝", "勾要放的");
    fits.forEach(o=>{
      const id = "fit:" + o.id, on = cardOn(c, id), need = on && L() !== "tw" && !fitOf(o, L()) && (o.zh || "").trim(), n = line(on, o.name || "服裝", o.zh || "", need ? "還沒有" + lang().t + "，圖上先放中文" : "", v=> flip(id, v)), b = el("div","card-bt");
      b.appendChild(mini(openRow === id ? "收" : "改","改這一套的字", ()=>{ openRow = openRow === id ? "" : id; controls(); })); n.appendChild(b);
      if(openRow === id) edit(n, o.zh, fitOf(o, L()), v=>{ o.zh = v; later(); }, v=>{ setFit(o, L(), v); later(); }, e=> e.appendChild(el("div","hint","這裡改的，「服裝」頁也會一起改。")));
      if(on && fitPics(o).length) n.querySelector(".card-tx").appendChild(chk(cardFitPic(c, o), "放圖片（" + fitPics(o).length + "）", v=> flip("fp:" + o.id, v)));
    });

    const pal = (c.palette || []).map((s,i)=>[s,i]).filter(x=> x[0].h); if(pal.length){ head("色票", "點一下拿掉"); const g = el("div","card-pal"); pal.forEach(([s,i])=>{ const on = cardOn(c, "s:" + i), b = el("button", on ? "on" : ""); b.setAttribute("aria-pressed", on ? "true" : "false"); const k = el("i"); k.style.background = s.h; b.appendChild(k); b.appendChild(el("span", null, s.n || s.h)); b.onclick = ()=> flip("s:" + i, !on); g.appendChild(b); }); side.appendChild(g); }

    const all = sheetArts(c), keys = sheetKeys("card", c); head("圖片", "最多 " + max + " 張"); const g = el("div","sheet-pick");
    all.forEach(a=>{ const i = keys.indexOf(a.key), b = el("button", i >= 0 ? "on" : ""), im = el("img"); im.src = a.src; im.alt = a.name; b.title = a.name; b.setAttribute("aria-pressed", i >= 0 ? "true" : "false"); b.appendChild(im); if(i >= 0) b.appendChild(el("i", null, String(i+1)));
      b.onclick = ()=>{ if(i >= 0) keys.splice(i, 1); else if(sheetPics("card", c).length >= max){ toast("最多放 " + max + " 張", true); return; } else (d.pics = d.pics || []).push(a.key); redo(); }; g.appendChild(b); });
    const up = el("button","add","＋ 加圖"); up.onclick = ()=>{ pendingRefChar = c.id; $("#refFile").click(); }; g.appendChild(up); side.appendChild(g);
    sheetPics("card", c).forEach(a=>{ const r = el("div","sheet-by"), im = el("img"); im.src = a.src; im.alt = ""; r.appendChild(im); const q = el("div"); q.appendChild(inp(a.m.by, v=>{ a.m.by = v; later(); }, { placeholder:"誰畫的，例如 @畫師帳號", title:"會寫在這張圖下面" })); q.appendChild(chk(a.m.isAI, "這張是 AI 生成的", v=>{ a.m.isAI = v; redo(); })); r.appendChild(q); side.appendChild(r); });

    head("自己加的文字"); (d.texts || []).forEach(t=>{ const e = el("div","card-ed"); t.t = t.t || {}; e.appendChild(area(t.t.tw, "中文", v=>{ t.t.tw = v; later(); })); if(L() !== "tw"){ e.appendChild(area(t.t[L()], lang().t + "（會印在圖上）", v=>{ t.t[L()] = v; later(); })); } const r = el("div","card-bt"); r.appendChild(chk(t.big, "當標題，字放大", v=>{ t.big = v; redo(); })); r.appendChild(mini("刪掉","刪掉這段文字", ()=>{ d.texts = d.texts.filter(x=> x !== t); redo(); })); e.appendChild(r); side.appendChild(e); });
    const at = el("button","mini card-more","＋ 加一段文字"); at.onclick = ()=>{ (d.texts = d.texts || []).push({ id:Date.now().toString(36), t:{} }); redo(); const a = [...side.querySelectorAll(".card-ed textarea")], t = a[a.length - (L() === "tw" ? 1 : 2)]; if(t) t.focus(); }; side.appendChild(at);

    warns();
    side.appendChild(el("div","hint","在這裡改的只影響這張角色卡，不會動到原本的設定。圖片只調整大小、一張一格，不裁切、不重疊、不改顏色，也沒有 AI。別人畫的圖，先確認可以拿來當參考。"));
    side.scrollTop = top;
  };
  function layout(){
    head("排法"); const g = el("div","card-lays"), at = d.lay || "";
    [["left","圖在左",'<rect x="3" y="7" width="17" height="24"/><path d="M25 10h20M25 16h20M25 22h14"/>'],["right","圖在右",'<rect x="28" y="7" width="17" height="24"/><path d="M3 10h20M3 16h20M3 22h14"/>'],["top","圖在上",'<rect x="3" y="4" width="20" height="14"/><rect x="26" y="4" width="19" height="14"/><path d="M3 23h42M3 29h30"/>']].forEach(([k,t,p])=>{ const b = el("button", at === k ? "on" : ""); b.setAttribute("aria-pressed", at === k ? "true" : "false"); b.innerHTML = '<svg viewBox="0 0 48 35" aria-hidden="true">' + p + "</svg>"; b.appendChild(el("span", null, t)); b.onclick = ()=>{ d.lay = k; delete d.pos; first = pick = ""; redo(); }; g.appendChild(b); }); side.appendChild(g);
    head("自己排"); side.appendChild(el("div","hint","直接在圖上拖每一塊。拖右邊的小把手調寬度，圖片會跟著放大縮小。靠近別塊的邊會自動對齊。疊到的會自動往下讓開。"));
    head("字的大小"); const f = el("div","tpl-list"); [[.85,"小"],[1,"標準"],[1.2,"大"],[1.4,"特大"]].forEach(([v,t])=>{ const on = (d.fs || 1) === v, b = el("button","tpl" + (on ? " on" : ""), t); b.setAttribute("aria-pressed", on ? "true" : "false"); b.onclick = ()=>{ d.fs = v; redo(); }; f.appendChild(b); }); side.appendChild(f);
    side.appendChild(chk(!d.noTitle, "最上面寫「角色卡」", v=>{ d.noTitle = !v; redo(); }));
  }
  sheetNow = { added:(x, ref)=>{ const a = sheetArts(c).find(y=> y.m === ref); if(a && !sheetKeys("card", c).includes(a.key) && sheetPics("card", c).length < max) (d.pics = d.pics || []).push(a.key); redo(); } };
  openPop("角色卡", box, [["關閉", false, null]], ()=>{ run++; clearTimeout(wait); keep(); sheetNow = null; shImgs.clear(); renderStage(); });
  controls(); paint();
}

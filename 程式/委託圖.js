/* ============================================================
   角色卡、委託需求圖
   把設定和參考圖排成一張可以傳給畫師的圖，先預覽再存。

   對待圖片的規矩（檢查圖片保障.py 會檢查這個檔）：
     一張圖一格，整張放進去，只調整大小。
     不裁切、不重疊、不調透明度、不加濾鏡、不讀也不改裡面的顏色，沒有 AI。
     標了 AI 生成的圖，圖下面一定會寫出來，不能藏。
   選了哪些圖：角色卡存在 c.card.pics，這次委託存在 DB.flow.pics[角色]。
   ============================================================ */
const SH_W = 1600, SH_P = 72, SH_GAP = 28;
const SH = {
  card:  W("캐릭터 시트","キャラクターシート","Character Sheet","角色卡","角色卡"),
  req:   W("커미션 신청 내용","ご依頼内容","Commission Request","委托需求","委託需求"),
  desc:  W("설정","設定","Details","设定","設定"),
  wear:  W("의상","衣装","Outfit","服装","服裝"),
  color: W("색상","カラー","Colors","配色","配色"),
  board: W("구도","構図","Layout","构图","構圖"),
  more:  W("추가로 전하고 싶은 말","補足","Notes","补充说明","補充說明"),
  by:    W("그림 : ","イラスト：","Art by ","画师：","畫師："),
  ai:    W("AI 생성 이미지","AI生成画像","AI-generated image","AI 生成图","AI 生成圖"),
  made:  W("이 시트의 편집에는 AI를 사용하지 않았습니다. 이미지는 크기만 조절해 한 장씩 배치했으며, 합성하거나 수정하지 않았습니다.",
           "このシートのレイアウトにAIは使用していません。画像はサイズを調整して一枚ずつ配置しただけで、合成や加工はしていません。",
           "No AI was used to lay out this sheet. Each image was only resized and placed on its own, never blended or altered.",
           "本图的排版没有使用 AI。每张图片只调整了大小并单独放置，没有合成或修改。",
           "這張圖的排版沒有使用 AI。每張圖片只調整大小、單獨放置，沒有合成或修改。")
};
/* 色票常用的名稱。不在這裡的照原樣寫 */
const SH_PART = [
  [/^(頭?髮色?|頭髮)$/, W("머리","髪","Hair","头发","頭髮")], [/^(眼睛?|瞳孔?|瞳色|眼色)$/, W("눈","瞳","Eyes","眼睛","眼睛")],
  [/^(皮?膚色?|皮膚)$/, W("피부","肌","Skin","肤色","膚色")], [/^(衣服|上衣|服裝)$/, W("옷","服","Clothes","衣服","衣服")],
  [/^(裙子?|褲子?|下身)$/, W("하의","ボトムス","Bottoms","下装","下身")], [/^(飾品|配件|髮飾)$/, W("액세서리","アクセサリー","Accessory","饰品","飾品")]
];
const shPart = (n, l)=>{ const h = SH_PART.find(x=> x[0].test((n||"").trim())); return l === "tw" || !h ? n || "" : h[1][l]; };
function shWho(c, l){
  const s = /^女/.test(c.sex||"") ? W("여성","女性","Female","女","女")[l] : /^男/.test(c.sex||"") ? W("남성","男性","Male","男","男")[l] : c.sex || "";
  const a = !c.age ? "" : /^\d+$/.test(c.age) ? (l === "en" ? "Age " + c.age : c.age + W("세","歳",""," 岁"," 歲")[l]) : c.age;
  return [s, a].filter(Boolean).join(" · ");
}

/* ── 可以選的圖 ─────────────────────────────────────
   角色自己的參考圖，加上「參考圖」裡指定給這個角色的。
   m 是記畫師名、AI 標記的地方，跟著那張圖一起存。 */
function sheetArts(c){
  const r = charArt(c).map(a=>{
    if(a.ref){ a.ref.id = a.ref.id || "r" + Date.now().toString(36) + Math.random().toString(36).slice(2,6); return { key:a.ref.id, name:a.name, src:a.src, m:a.ref }; }
    const box = c.picInfo = c.picInfo || {}; return { key:"f:" + a.name, name:a.name, src:a.src, m:box[a.name] = box[a.name] || {} };
  });
  if(c.portrait && !r.some(a=> a.src === c.portrait)){ const box = c.picInfo = c.picInfo || {}; r.unshift({ key:"p", name:"立繪", src:c.portrait, m:box["*p"] = box["*p"] || {} }); }
  (DB.gallery||[]).forEach(g=>{ if(g.charId === c.id) r.push({ key:"g:" + g.id, name:g.name || "參考圖", src:g.src, m:g }); });
  return r;
}
/* 還沒選過就先放立繪 */
function sheetKeys(kind, c){
  const box = kind === "card" ? (c.card = c.card || {}) : (FL().pics = FL().pics || {}), k = kind === "card" ? "pics" : c.id;
  if(!box[k]){ const p = charPortrait(c), a = p && sheetArts(c).find(x=> x.src === p.src); if(!a) return []; box[k] = [a.key]; }
  return box[k];
}
const sheetPics = (kind, c)=>{ const all = sheetArts(c); return sheetKeys(kind, c).map(k=> all.find(a=> a.key === k)).filter(Boolean); };

/* ── 排版 ───────────────────────────────────────── */
const SH_FONT = { ko:'"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic"', ja:'"Noto Sans JP","Hiragino Sans","Yu Gothic"', cn:'"Noto Sans SC","PingFang SC","Microsoft YaHei"', tw:'"Noto Sans TC","PingFang TC","Microsoft JhengHei"', en:'"Segoe UI","Helvetica Neue"' };
const shImgs = new Map();
function shLoad(src){
  if(!shImgs.has(src)) shImgs.set(src, new Promise(ok=>{ const i = new Image(); i.onload = ()=> ok(i); i.onerror = ()=> ok(null); i.src = src; }));
  return shImgs.get(src);
}
/* 照寬度斷行。韓文、英文整個字一起換行，中日文可以逐字換 */
function shWrap(x, text, w){
  const out = [];
  String(text).split("\n").forEach(p=>{
    let line = "";
    (p.match(/[A-Za-z0-9À-ɏ#@&%$.,:;'"!?()\/_+-]+|[가-힣]+[.,!?)]*|\s|[\s\S][、。，．！？：；」』）]*/gu) || [""]).forEach(t=>{
      if(line && x.measureText(line + t).width > w){ out.push(line.trimEnd()); line = t.trimStart(); } else line += t;
      while(x.measureText(line).width > w && line.length > 1){ let n = line.length; while(n > 1 && x.measureText(line.slice(0,n)).width > w) n--; out.push(line.slice(0,n)); line = line.slice(n); }
    });
    out.push(line.trimEnd());
  });
  return out;
}
/* 一組筆：先記下要畫什麼、算出高度，最後才真的畫（shPaper）。角色卡.js 也用這組 */
function shPen(l){
  const probe = document.createElement("canvas").getContext("2d"), ops = [];
  const font = (s, b)=> (b ? "700 " : "400 ") + s + "px " + SH_FONT[l] + ',"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
  const text = (t, X, Y, w, s, o)=>{
    o = o || {}; probe.font = font(s, o.b); const L = shWrap(probe, t, w), lh = Math.round(s*(o.lh || 1.6));
    ops.push(x=>{ x.font = font(s, o.b); x.fillStyle = o.c || "#26282d"; x.textBaseline = "middle"; L.forEach((v,i)=> x.fillText(v, X, Y + lh*(i + .5))); });
    return L.length*lh;
  };
  const rect = (c, X, Y, w, h)=> ops.push(x=>{ x.fillStyle = c; x.fillRect(X, Y, w, h); });
  const label = (t, X, Y)=> text(t, X, Y, 700, 24, { b:1, c:"#6a6f79" }) + 4;
  /* 一張圖一格：外框畫在圖的外面，不會蓋到圖 */
  const photo = (im, X, Y, w, h, cap)=>{
    ops.push(x=>{ x.fillStyle = "#d5d8de"; x.fillRect(X-2, Y-2, w+4, h+4); x.fillStyle = "#fff"; x.fillRect(X, Y, w, h); x.drawImage(im, X, Y, w, h); });
    let y = Y + h + 10;
    if(cap.ai) y += text(say(SH.ai, l), X, y, w, 24, { b:1, c:"#a3341f", lh:1.45 });
    if(cap.by) y += text(say(SH.by, l) + cap.by, X, y, w, 24, { c:"#4a4e57", lh:1.45 });
    return y - Y;
  };
  return { ops, text, rect, label, photo };
}
function shPaper(ops, y){
  const k = Math.min(1, Math.sqrt(16e6/(SH_W*y))), cv = document.createElement("canvas");      /* iPhone 的畫布最大一千六百萬點 */
  cv.width = Math.round(SH_W*k); cv.height = Math.round(y*k);
  const x = cv.getContext("2d"); x.scale(k, k); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, SH_W, y);
  ops.forEach(fn=> fn(x));
  return cv;
}
/* 先把要畫的東西和位置排好，知道總高度後才真的畫 */
async function sheetCanvas(kind, chars, l){
  const { ops, text, rect, label, photo } = shPen(l), IN = SH_W - SH_P*2;
  let y = SH_P;

  /* 標題 */
  const main = chars[0], accent = /^#[0-9a-f]{6}$/i.test(main.color||"") ? main.color : "#3F7FD0";
  if(kind === "req"){
    y += text(say(SH.req, l), SH_P, y, IN, 56, { b:1, lh:1.35 }) + 22;
    const facts = [[TYPE_W, (flowType()||{ w:"" }).w]].concat(flowFacts()), cw = (IN - 48)/2;
    for(let i = 0; i < facts.length; i += 2){
      const hs = facts.slice(i, i+2).map(([a,b],k)=>{ const X = SH_P + k*(cw + 48); return Math.max(text(say(a,l), X, y+14, 250, 26, { c:"#6a6f79" }), text(String(say(b,l)), X + 266, y+14, cw - 266, 28, { b:1 })); });
      const h = Math.max(...hs) + 28; rect("#e3e5ea", SH_P, y + h, IN, 2); y += h + 2;
    }
    y += 56;
  }else y += text(say(SH.card, l), SH_P, y, IN, 26, { b:1, c:"#6a6f79" });

  /* 每個角色 */
  for(const c of chars){
    const col = /^#[0-9a-f]{6}$/i.test(c.color||"") ? c.color : accent, big = kind === "card" ? 68 : 46, y0 = y;
    y += text(say(whoW(c, chars, true), l), SH_P + 34, y, IN - 34, big, { b:1, lh:1.3 });
    const who = shWho(DB.settings.showNames || whoSex(c) === "x" ? c : { age:c.age }, l); if(who) y += text(who, SH_P + 34, y, IN - 34, 27, { c:"#4a4e57" });
    rect(col, SH_P, y0 + 8, 12, y - y0 - 14); y += 26;

    const pics = []; for(const a of sheetPics(kind, c)){ const im = await shLoad(a.src); if(im && im.width) pics.push({ im, r:im.width/im.height, cap:{ by:(a.m.by||"").trim(), ai:!!a.m.isAI } }); }
    const info = (X, Y, w, two)=>{
      const d = shDesc(c, l).text, half = two ? (w - 56)/2 : w; let a = Y, b = Y;
      if(d){ a += label(say(SH.desc,l), X, a); a += text(d, X, a, half, 28, { lh:1.7 }) + 30; }
      const X2 = two ? X + half + 56 : X; if(!two) b = a;
      const wear = kind === "card" ? (c.outfits||[]).map(o=> fitOf(o, l) || o.zh || "").filter(Boolean) : [flowWear(c)].filter(Boolean).map(o=> say(o.w, l));
      if(wear.length){ b += label(say(SH.wear,l), X2, b); wear.forEach(t=>{ b += text(wear.length > 1 ? "・" + t : t, X2, b, half, 28, { lh:1.7 }) + 4; }); b += 26; }
      const pal = (c.palette||[]).filter(s=> s.h);
      if(pal.length){
        b += label(say(SH.color,l), X2, b) + 4; const per = Math.max(1, Math.floor((half + 18)/148)); let hh = 0;
        pal.forEach((s,i)=>{ if(i && i % per === 0){ b += hh; hh = 0; } const px = X2 + (i % per)*148, py = b;
          rect("#c9ccd3", px-2, py-2, 134, 68); rect(s.h, px, py, 130, 64);
          let h = 72; h += text(s.h.toUpperCase(), px, py + h, 130, 23, { lh:1.35 }); const n = shPart(s.n, l); if(n) h += text(n, px, py + h, 130, 22, { c:"#4a4e57", lh:1.35 }); hh = Math.max(hh, h + 16); });
        b += hh + 14;
      }
      return Math.max(a, b);
    };
    if(pics.length === 1){                       /* 一張：左圖右字 */
      const p = pics[0], w = Math.min(680, 860*p.r), h = w/p.r, bh = photo(p.im, SH_P, y, w, h, p.cap);
      y = Math.max(y + bh, info(SH_P + w + 56, y, IN - w - 56, false));
    }else if(pics.length){                       /* 很多張：一排最多三張，同一排一樣高 */
      const per = pics.length % 2 ? 3 : pics.length === 6 ? 3 : 2, top = y; let bw = 0;
      for(let i = 0; i < pics.length; i += per){
        const row = pics.slice(i, i + per), h = Math.min(per === 2 ? 560 : 640, (IN - SH_GAP*(row.length-1))/row.reduce((s,p)=> s + p.r, 0)); let X = SH_P, bh = 0;
        row.forEach(p=>{ bh = Math.max(bh, photo(p.im, X, y, h*p.r, h, p.cap)); X += h*p.r + SH_GAP; }); y += bh + 22; bw = Math.max(bw, X - SH_GAP - SH_P);
      }
      const rest = IN - bw - 56;                 /* 右邊還夠寬，字就放右邊 */
      y = rest >= 460 ? Math.max(y, info(SH_P + bw + 56, top, rest, false)) : info(SH_P, y + 12, IN, true);
    }else y = info(SH_P, y, IN, true);
    y = await fitDraw(kind, c, y + 12, { label, text, photo, IN, l });
    y += 44;
  }

  if(kind === "req"){
    const f = FL(), b = flowBoardNow();
    if(b && !f.skipBoard){                       /* 只畫小人。墊在下面對照的底圖不放，才不會變成兩張圖疊在一起 */
      const cv = await c2Canvas(Object.assign({}, b, { bg:"" })), w = Math.min(IN, 900*cv.width/cv.height), h = w*cv.height/cv.width;
      y += label(say(SH.board,l), SH_P, y) + 8; y += photo(cv, SH_P, y, w, h, {}) + 44;
    }
    if((f.more||"").trim()){ y += label(say(SH.more,l), SH_P, y); y += text(f.more.trim(), SH_P, y, IN, 28, { lh:1.7 }) + 40; }
    y = await othersDraw(y, { label, text, photo, IN, l });
  }
  rect("#e3e5ea", SH_P, y, IN, 2); y += 22;
  y += text(say(SH.made,l), SH_P, y, IN, 23, { c:"#5b606a", lh:1.55 }) + SH_P - 20;

  return shPaper(ops, y);
}
/* 那個語言還沒填設定，就先用中文，並且提醒 */
function shDesc(c, l){
  const t = descOf(c, l).trim(); if(t) return { text:t };
  const zh = (c.chineseDesc||"").trim() || [c.hair,c.eyes,c.face,c.body,c.personality].filter(Boolean).join("，");
  return { text:zh, miss:l !== "tw" };
}

/* ── 預覽視窗 ───────────────────────────────────── */
let sheetNow = null;
function openSheet(kind, c){
  if(kind === "card"){ openCard(c); return; }
  const chars = ()=> kind === "card" ? [c] : flowChars(), max = kind === "card" ? 6 : 4;
  const box = el("div","sheet"), side = el("div","sheet-side scroller"), view = el("div","sheet-view scroller"); box.appendChild(view); box.appendChild(side);
  const save = el("button","solid sheet-save","↓ 存成圖片");
  let run = 0, cv = null, wait = 0;

  const paint = async()=>{
    const me = ++run; save.disabled = true;
    let n = null; try{ n = await sheetCanvas(kind, chars(), lang().v); }catch(e){ console.error(e); }
    if(me !== run) return;
    if(!n){ toast("預覽做不出來，換一張圖試試看", true); return; }
    cv = n; cv.onclick = ()=> view.classList.toggle("big"); cv.title = "點一下放大、縮小"; cv.setAttribute("role","img"); cv.setAttribute("aria-label", (kind === "card" ? "角色卡" : "委託需求") + "預覽"); view.textContent = ""; view.appendChild(cv); save.disabled = false;
  };
  const later = ()=>{ clearTimeout(wait); wait = setTimeout(paint, 350); };
  save.onclick = ()=>{
    const name = (kind === "card" ? "角色卡_" : "委託需求_") + chars().map(x=> whoW(x, chars()).tw).join("、").replace(/[\\\/:*?"<>|]/g, "") + ".png";
    try{ cv.toBlob(async b=>{ if(!b){ toast("存檔失敗", true); return; } if(await saveFile(b, name) && kind === "req"){ FL().sheet = true; saveDB(); } }, "image/png"); }
    catch(e){ toast("放在資料夾裡的圖，直接點開網頁時存不了。請改用「＋ 加圖」放進來", true); }
  };

  const controls = ()=>{
    const top = side.scrollTop; side.textContent = "";
    side.appendChild(save);
    side.appendChild(el("div","eyebrow","畫師用哪種語言"));
    const lg = el("div","tpl-list"); LANGS.forEach(l=>{ const b = el("button","tpl" + (l === lang() ? " on" : ""), l.t); b.setAttribute("aria-pressed", l === lang() ? "true" : "false"); b.onclick = ()=>{ DB.settings.lang = l.v; saveDB(); controls(); paint(); }; lg.appendChild(b); }); side.appendChild(lg);
    side.appendChild(whoToggle(()=>{ controls(); paint(); }));

    const warn = [];
    chars().forEach(c=>{
      const all = sheetArts(c), keys = sheetKeys(kind, c), hd = el("div","sheet-hd");
      hd.appendChild(el("b", null, chars().length > 1 ? c.name + "的圖" : "要放哪些圖")); hd.appendChild(el("span", null, "最多 " + max + " 張")); side.appendChild(hd);
      const g = el("div","sheet-pick");
      all.forEach(a=>{
        const i = keys.indexOf(a.key), b = el("button", i >= 0 ? "on" : ""), im = el("img"); im.src = a.src; im.alt = a.name; b.title = a.name; b.setAttribute("aria-pressed", i >= 0 ? "true" : "false");
        b.appendChild(im); if(i >= 0) b.appendChild(el("i", null, String(i+1)));
        b.onclick = ()=>{ if(i >= 0) keys.splice(i,1); else if(sheetPics(kind, c).length >= max){ toast("最多放 " + max + " 張", true); return; } else setKeys(c, a.key); saveDB(); controls(); paint(); };
        g.appendChild(b);
      });
      const add = el("button","add","＋ 加圖"); add.onclick = ()=>{ pendingRefChar = c.id; $("#refFile").click(); }; g.appendChild(add); side.appendChild(g);
      sheetPics(kind, c).forEach(a=>{
        const r = el("div","sheet-by"), im = el("img"); im.src = a.src; im.alt = ""; r.appendChild(im);
        const d = el("div"); d.appendChild(inp(a.m.by, v=>{ a.m.by = v; later(); }, { placeholder:"誰畫的，例如 @畫師帳號", title:"會寫在這張圖下面" }));
        d.appendChild(chk(a.m.isAI, "這張是 AI 生成的", v=>{ a.m.isAI = v; controls(); paint(); })); r.appendChild(d); side.appendChild(r);
        if(a.m.isAI && !warn.ai){ warn.ai = 1; warn.push("有 AI 生成的圖。圖下面會標出來，有些畫師不收，先看須知。訊息的「固定段落」也有 AI 參考圖致歉可以勾。"); }
      });
      if(fitOn(kind, c).length) side.appendChild(chk(!fitBox(kind, c).noFit, "放服裝的圖和圖源", v=>{ fitBox(kind, c).noFit = !v; saveDB(); controls(); paint(); }));
      if(shDesc(c, lang().v).miss) warn.push(c.name + "還沒有" + lang().t + "設定，先放中文。到「我的角色 → 設定對照」填。");
    });
    if(kind === "req"){ side.appendChild(othersBox(()=>{ controls(); paint(); }, ()=>{ later(); if(!side.contains(document.activeElement)) controls(); })); warn.push(...ownMiss(), ...othersMiss()); const b = flowBoardNow(); if(b && b.bg && !FL().skipBoard) warn.push("構圖板墊的底圖不會放進來，只放小人，避免看起來像把圖疊在一起。"); }
    if(warn.length){ const w = el("div","form-warn"); w.appendChild(el("b", null, "傳之前看一下")); warn.forEach(t=> w.appendChild(el("div", null, t))); side.appendChild(w); }
    side.appendChild(el("div","hint","圖片只調整大小、一張一格，不裁切、不重疊、不改顏色，也沒有 AI。圖上最下面會用畫師的語言寫明。別人畫的圖，先確認可以拿來當參考。"));
    side.scrollTop = top;
  };
  const setKeys = (c, k)=>{ sheetKeys(kind, c); if(kind === "card") (c.card.pics = c.card.pics || []).push(k); else (FL().pics[c.id] = FL().pics[c.id] || []).push(k); };
  /* 在這裡加的圖，直接選起來 */
  sheetNow = { added:(c, ref)=>{ const a = sheetArts(c).find(x=> x.m === ref); if(a && !sheetKeys(kind, c).includes(a.key) && sheetPics(kind, c).length < max){ setKeys(c, a.key); saveDB(); } controls(); paint(); } };
  openPop(kind === "card" ? "角色卡" : "委託需求預覽", box, [["關閉", false, null]], ()=>{ run++; clearTimeout(wait); sheetNow = null; shImgs.clear(); renderStage(); });
  controls(); paint();
}

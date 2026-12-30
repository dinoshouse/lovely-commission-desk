/* ============================================================
   構圖板
   委託要講的是「畫布多大、取到哪一身、人站在哪」，
   不是每個關節幾度。所以順序是：
     ① 先選畫布比例（直式／橫式／方）
     ② 再選景別（大頭／胸上／腰上／膝上／全身／遠景）
     ③ 最後把人放進框裡拖位置、縮大小、翻左右
   小人在 人偶.js（身體是 小人身體.js），這裡用正面的平行投影鏡頭
   把它拍成平面，疊在底圖上面。
   ============================================================ */

/* 畫布比例。w/h 只用來算形狀，不是像素。 */
const RATIOS = [
  { v:"2:3",  w:2,  h:3,  g:"直式", t:"直式 2:3" },
  { v:"3:4",  w:3,  h:4,  g:"直式", t:"直式 3:4" },
  { v:"9:16", w:9,  h:16, g:"直式", t:"直式 9:16" },
  { v:"1:1",  w:1,  h:1,  g:"方",   t:"正方形" },
  { v:"4:3",  w:4,  h:3,  g:"橫式", t:"橫式 4:3" },
  { v:"3:2",  w:3,  h:2,  g:"橫式", t:"橫式 3:2" },
  { v:"16:9", w:16, h:9,  g:"橫式", t:"橫式 16:9" }
];

/* 景別。lo／hi 是畫面上下緣對到身體的高度（公尺，0 是腳底，1.80 是頭頂）。
   外文是給畫師看的，匯出的圖右下角會印。 */
const SHOTS = [
  { v:"face",  lo:1.44, hi:1.86, t:"大頭",  ko:"얼굴 클로즈업", ja:"顔アップ", en:"close-up of the face", cn:"脸部特写", tw:"大頭" },
  { v:"bust",  lo:1.12, hi:1.86, t:"胸上",  ko:"반신 (가슴 위)", ja:"バストアップ", en:"bust up", cn:"胸上", tw:"胸上" },
  { v:"waist", lo:0.86, hi:1.86, t:"腰上",  ko:"허리 위", ja:"腰上", en:"waist up", cn:"腰上", tw:"腰上" },
  { v:"knee",  lo:0.38, hi:1.88, t:"膝上",  ko:"무릎 위", ja:"膝上", en:"knees up", cn:"膝上", tw:"膝上" },
  { v:"full",  lo:-.06, hi:1.94, t:"全身",  ko:"전신", ja:"全身", en:"full body", cn:"全身", tw:"全身" },
  { v:"wide",  lo:-.35, hi:2.45, t:"遠景",  ko:"전신 + 여백", ja:"全身＋余白", en:"full body with space around", cn:"全身＋留白", tw:"遠景" }
];

/* 畫面實際看得到多寬（公尺）。景別越緊看得越窄，
   人的位置要照這個算，不然換個景別兩個人就疊在一起。 */
function c2VisW(b){
  const r = ratioOf(b), sh = shotOf(b);
  return (sh.hi - sh.lo) * r.w / r.h;
}

/* 換畫布或景別時，把每個人的位置照可見寬度等比移動，人才不會跑出框外 */
function c2Reframe(b, fn){
  const was = c2VisW(b);
  fn();
  const now = c2VisW(b);
  if(was > 0 && now > 0 && Math.abs(now - was) > 1e-6){
    (b.figures || []).forEach(f=>{ f.x = (f.x || 0) * (now / was); });
  }
  saveDB(); c2Paint(); c2PaintPanel();
}

function ratioOf(b){ return RATIOS.find(r=> r.v === b.ratio) || RATIOS[0]; }
/* Q 版矮、頭又大，同樣叫「胸上」對到的高度完全不同。
   畫面裡全部都是 Q 版時換成這一組。 */
const SHOTS_Q = { face:[.50,1.21], bust:[.38,1.22], waist:[.26,1.22], knee:[.12,1.23], full:[-.05,1.28], wide:[-.24,1.66] };
function shotOf(b){
  const s = SHOTS.find(x=> x.v === b.shot) || SHOTS[4];
  const fs = b.figures || [];
  if(!fs.length || !fs.every(f=> f.type === "q")) return s;
  return Object.assign({}, s, { lo:SHOTS_Q[s.v][0], hi:SHOTS_Q[s.v][1] });
}

/* 0 完全看不見，1 不透明。以前沒存過的就當不透明。 */
function figAlpha(b){
  const v = b && b.figAlpha;
  return (typeof v === "number") ? Math.max(.25, Math.min(1, v)) : 1;
}

/* 底圖有放、而且眼睛開著 */
function bgOn(b){ return !!(b && b.bg && !b.bgHide); }

/* 眼睛：開＝看得到，關＝先藏起來（東西還在，匯出也不會印） */
function eyeBtn(on, name, set){
  const e = el("button","eye" + (on ? "" : " off"));
  e.innerHTML = svg(on ? "eye" : "eyeOff");
  e.title = (on ? "藏起" : "顯示") + name; e.setAttribute("aria-label", e.title); e.setAttribute("aria-pressed", on ? "true" : "false");
  e.onclick = ev=>{ ev.stopPropagation(); set(!on); };
  return e;
}

/* ── 板子 ───────────────────────────────────────── */
let boardPick = "";
function boardsAll(){ return (DB.boards = DB.boards || []); }
function newBoardSilent(){
  boardsAll().unshift({ id:"b" + Date.now().toString(36), name:"新的構圖 " + (boardsAll().length + 1), bg:null, bgOpacity:.45, figures:[], notes:[] });
  DB.boardId = boardsAll()[0].id;
}
function addBoardBg(file){
  const b = c2Board(); if(!b) return;
  shrinkImage(file, 1400, src=>{ b.bg = src; b.bgHide = false; saveDB(); renderStage(); toast("底圖放好了"); });
}
function linkBoardJob(b){
  const j = (DB.commissions || []).find(x=> x.id === b.jobId);
  if(j){
    if(!b.name || /^新的構圖/.test(b.name) || b.name === "第一塊板子"){
      b.name = (j.artist || "委託") + "｜" + (j.content || "構圖");
    }
    const ch = DB.characters.find(c=> c.id === (j.charIds || [])[0]);
    if(ch && !(b.figures||[]).length)c2PutFigure(b, ch);
  }
  saveDB(); renderStage();
}
function boardBody(){ const w = el("div","board-wrap"); w.appendChild(c2Body()); return w; }

/* ── 畫布本體 ───────────────────────────────────── */
let _c2wrap = null, _c2sel = "", _c2tool = "";
let _c2drag = "move";      /* 拖小人時：move 移動整個人，pose 轉手腳 */
let _c2gl = null;          /* 畫小人用的離屏 WebGL，整個網站只開一個 */

function c2GL(){
  if(!dollReady()) return null;
  if(_c2gl && !_c2gl.ren.getContext().isContextLost()) return _c2gl;
  try{
    const ren = new THREE.WebGLRenderer({ antialias:true, alpha:true });
    ren.setPixelRatio(1); ren.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(); dollLights(scene);
    _c2gl = { ren:ren, scene:scene, store:{}, cam:new THREE.OrthographicCamera(-1,1,1,-1,.1,60) };
  }catch(e){ _c2gl = null; }
  return _c2gl;
}

/* 把小人畫到一張 2D canvas 上。畫面和匯出的 PNG 共用，兩邊才會一樣。 */
function c2DrawDolls(b, x, W, H, selId){
  const g = c2GL(); if(!g) return false;
  const figs = (b.figures || []).filter(f=> !f.hide), sh = shotOf(b), vw = (sh.hi - sh.lo) * W / H, c = g.cam;
  if(selId === null) DOLL_UI.showHover = false;          /* 匯出：什麼提示色都不要 */
  dollSync(g.scene, g.store, figs, selId);
  c.left = -vw/2; c.right = vw/2; c.top = sh.hi; c.bottom = sh.lo;
  c.position.set(0, 0, 30); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  g.ren.setSize(W, H, false);
  const al = figAlpha(b);
  if(al <= .98 && bgOn(b)){
    /* 有底圖：透明是為了對照底圖，前後關係要照真的來，手才看得出在誰前面 */
    g.ren.render(g.scene, c); x.globalAlpha = al; x.drawImage(g.ren.domElement, 0, 0, W, H); x.globalAlpha = 1;
  } else if(al > .98){
    /* 不透明：一次畫完，手臂真的可以繞到別人後面 */
    g.ren.render(g.scene, c); x.drawImage(g.ren.domElement, 0, 0, W, H);
  } else {
    /* 半透明：先一個一個淡淡畫（被擋住的也看得到），
       再照真正的前後整張疊一次，抱在一起時誰的手在前面才會對 */
    x.globalAlpha = 1 - Math.sqrt(1 - al);
    figs.slice().sort((p,q)=> (p.z||0) - (q.z||0)).forEach(f=>{
      figs.forEach(o=>{ g.store[o.id].visible = (o === f); });
      g.ren.render(g.scene, c); x.drawImage(g.ren.domElement, 0, 0, W, H);
    });
    figs.forEach(o=>{ g.store[o.id].visible = true; });
    g.ren.render(g.scene, c); x.drawImage(g.ren.domElement, 0, 0, W, H);
    x.globalAlpha = 1;
  }
  return true;
}

function c2Board(){
  const all = boardsAll();
  const b = all.find(x=> x.id === DB.boardId) || all[0];
  if(b) dollsOf(b);
  return b;
}

/* 公尺 → 畫面 px。畫布上下緣對到景別的 lo/hi。 */
function c2Transform(b, W, H){
  const sh = shotOf(b);
  const k = H / (sh.hi - sh.lo);          /* 一公尺幾個 px */
  const tf = (xm, ym)=> [ W/2 + xm*k, H - (ym - sh.lo)*k ];
  tf.k = k;
  return tf;
}

function c2Paint(){
  const wrap = _c2wrap; if(!wrap) return;
  const b = c2Board(); if(!b) return;
  const stage = wrap.querySelector(".c2-stage");
  const frame = wrap.querySelector(".c2-frame");
  if(!stage || !frame) return;

  /* 畫布按比例塞進可用空間 */
  const r = ratioOf(b);
  const aw = stage.clientWidth - 16, ah = stage.clientHeight - 16;
  let W = aw, H = aw * r.h / r.w;
  if(H > ah){ H = ah; W = ah * r.w / r.h; }
  W = Math.max(60, Math.round(W)); H = Math.max(60, Math.round(H));
  frame.style.width = W + "px"; frame.style.height = H + "px";

  const tf = c2Transform(b, W, H);
  const sh = shotOf(b);

  /* 底圖 */
  const bg = frame.querySelector(".c2-bg");
  bg.style.backgroundImage = bgOn(b) ? ("url(" + b.bg + ")") : "";
  bg.style.opacity = bgOn(b) ? (b.bgOpacity == null ? .45 : b.bgOpacity) : 0;

  /* 小人 */
  const cv = frame.querySelector(".c2-cv"), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
  const x = cv.getContext("2d");
  /* 地平線：全身和遠景才畫，提醒腳踩在哪 */
  if(sh.lo < .02){
    const gy = tf(0, 0)[1] * dpr;
    x.strokeStyle = "#c5d3e5"; x.lineWidth = dpr; x.setLineDash([5*dpr, 5*dpr]);
    x.beginPath(); x.moveTo(0, gy); x.lineTo(cv.width, gy); x.stroke(); x.setLineDash([]);
  }
  if(!c2DrawDolls(b, x, cv.width, cv.height, _c2sel) && (b.figures||[]).length){
    x.fillStyle = "#4b75a8"; x.font = (13*dpr) + "px sans-serif";
    x.fillText("這個瀏覽器畫不出小人（沒有開 WebGL）", 12*dpr, 24*dpr);
  }

  /* 三分線，排構圖用 */
  const gd = frame.querySelector(".c2-guide");
  gd.style.display = b.guides === false ? "none" : "block";

  c2PaintNotes(b, frame, W, H);
  c2Bind(frame, b, tf, W, H);
}

function c2PaintNotes(b, frame, W, H){
  const over = frame.querySelector(".c2-over");
  over.innerHTML = "";
  /* 疊加層一旦吃掉滑鼠事件，畫布本身就收不到「在這裡放東西」的那一下。
     所以放東西模式只改畫布的游標，疊加層維持不吃事件。 */
  frame.classList.toggle("placing", !!_c2tool);

  if(!b.notesHide) (b.notes || []).forEach(nt=>{
    if(nt.type === "arrow"){
      const sv = document.createElementNS("http://www.w3.org/2000/svg","svg");
      sv.setAttribute("class","c2-arrow");
      sv.innerHTML = '<defs><marker id="c2h' + nt.id + '" markerWidth="9" markerHeight="9"'
        + ' refX="7" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 z" fill="#5c8dca"/></marker></defs>'
        + '<line x1="' + (nt.x*W) + '" y1="' + (nt.y*H) + '" x2="' + (nt.x2*W) + '" y2="' + (nt.y2*H)
        + '" stroke="#5c8dca" stroke-width="2.5" marker-end="url(#c2h' + nt.id + ')"/>';
      over.appendChild(sv);
    }
    const lab = el("div","c2-note" + (nt.type === "arrow" ? " mid" : ""));
    const lx = nt.type === "arrow" ? (nt.x + nt.x2)/2 : nt.x;
    const ly = nt.type === "arrow" ? (nt.y + nt.y2)/2 : nt.y;
    lab.style.left = (lx*100) + "%"; lab.style.top = (ly*100) + "%";
    lab.textContent = nt.text || (nt.type === "arrow" ? "＋字" : "點兩下改字");
    lab.ondblclick = ()=>{
      askText("要寫什麼？", nt.text || "", v=>{ nt.text = v; saveDB(); c2Paint(); });
    };
    const x = el("button","tiny","✕");
    x.onclick = ev=>{ ev.stopPropagation();
      b.notes.splice(b.notes.indexOf(nt),1); saveDB(); c2Paint(); };
    lab.appendChild(x);
    c2DragEl(lab, frame, p=>{
      if(nt.type === "arrow"){
        const dx = p.x - lx, dy = p.y - ly;
        nt.x += dx; nt.x2 += dx; nt.y += dy; nt.y2 += dy;
      } else { nt.x = p.x; nt.y = p.y; }
    });
    over.appendChild(lab);
  });
}

/* 拖疊加層上的東西 */
function c2DragEl(node, frame, set){
  node.style.touchAction = "none";
  node.onpointerdown = ev=>{
    if(ev.target !== node) return;
    ev.preventDefault(); ev.stopPropagation();
    const move = e=>{
      const r = frame.getBoundingClientRect();
      set({ x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),
            y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)) });
      c2Paint();
    };
    const up = ()=>{ window.removeEventListener("pointermove", move);
                     window.removeEventListener("pointerup", up); saveDB(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
}

/* 在畫布上直接拖小人 */
function c2Bind(frame, b, tf, W, H){
  frame.style.touchAction = "none";
  /* 滑鼠移過去先亮一下（手指沒有「移過去」，不用做） */
  frame.onpointermove = ev=>{
    if(ev.pointerType !== "mouse" || ev.buttons || _c2tool || !_c2gl) return;
    const r = frame.getBoundingClientRect();
    const h = dollPick(_c2gl.store, _c2gl.cam, (ev.clientX-r.left)/r.width*2 - 1, 1 - (ev.clientY-r.top)/r.height*2);
    frame.style.cursor = h ? "pointer" : "";
    if(dollHover(h)) c2Paint();
  };
  frame.onpointerleave = ()=>{ if(dollHover(null)) c2Paint(); };
  frame.onpointerdown = ev=>{
    const r = frame.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;

    if(_c2tool){
      ev.preventDefault();
      b.notes = b.notes || []; b.notesHide = false;
      const fx = px/r.width, fy = py/r.height;
      if(_c2tool === "text"){
        _c2tool = "";
        askText("要寫什麼？", "", v=>{
          if(v) b.notes.push({ id:"n"+Date.now().toString(36), type:"text", x:fx, y:fy, text:v });
          saveDB(); c2Paint(); c2PaintPanel();
        });
        c2Paint(); c2PaintPanel();
        return;
      }
      const nt = { id:"n"+Date.now().toString(36), type:"arrow",
                   x:fx, y:fy, x2:fx, y2:fy, text:"" };
      b.notes.push(nt);
      const mv = e=>{ nt.x2 = Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
                      nt.y2 = Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)); c2Paint(); };
      const up = ()=>{
        window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up);
        if(Math.abs(nt.x2-nt.x) < .02 && Math.abs(nt.y2-nt.y) < .02){
          nt.x2 = Math.min(1, nt.x + .18); nt.y2 = Math.min(1, nt.y + .12);
        }
        _c2tool = ""; saveDB(); c2Paint(); c2PaintPanel();
      };
      window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
      return;
    }

    const g = c2GL(); if(!g) return;
    const hit = dollPick(g.store, g.cam, px/r.width*2 - 1, 1 - py/r.height*2);
    if(!hit) return;
    const f = (b.figures||[]).find(o=> o.id === hit.figId); if(!f) return;
    ev.preventDefault();
    _c2sel = f.id;
    DOLL_UI.joint = hit.part;
    DOLL_UI.press = true; DOLL_UI.hover = null;
    const pose = _c2drag === "pose";
    DOLL_UI.fineOpen = true;
    c2Paint(); c2PaintPanel();

    let last = { x:ev.clientX, y:ev.clientY };
    const mv = e=>{
      if(e.pointerId !== ev.pointerId) return;
      const now = { x:e.clientX, y:e.clientY };
      if(pose) dollDrag(g.store[f.id], f, hit.part, g.cam, frame.getBoundingClientRect(), last, now);
      else { f.x = (f.x || 0) + (now.x - last.x) / tf.k; f.y = (f.y || 0) - (now.y - last.y) / tf.k; }
      last = now;
      c2Paint();
    };
    const up = e=>{
      if(e.pointerId !== ev.pointerId) return;
      ["pointermove","pointerup","pointercancel"].forEach((t,i)=> window.removeEventListener(t, i ? up : mv));
      DOLL_UI.press = false; c2Paint();
      saveDB(); if(pose) c2PaintPanel();
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
}

/* ── 面板 ─────────────────────────────────────────
   左邊放常用的（畫布、放人、姿勢），右邊放細項（圖層、角度、比例），
   上面一條是工具。左右兩邊都可以收起來。 */
function c2PaintPanel(){
  const wrap = _c2wrap; if(!wrap) return;
  const b = c2Board();
  [[".c2-left",c2BuildPanel],[".c2-fine",c2BuildFine],[".c2-top",c2BuildTop]].forEach(([q,fn])=>{
    const P = wrap.querySelector(q); if(!P) return;
    const top = P.scrollTop;
    P.innerHTML = ""; fn(P, b); P.scrollTop = top;
  });
}

/* 可以收合的一段，開關狀態會記住 */
function c2Fold(P, key, title, def){
  const o = DB.settings.c2Open = DB.settings.c2Open || {};
  const d = el("details","c2-fold"); d.open = key in o ? o[key] : def;
  const sm = el("summary", null, title);
  sm.onclick = ()=>{ o[key] = !d.open; saveDB(); };
  d.appendChild(sm); P.appendChild(d);
  return d;
}

/* 復原／重做。每塊板子各記各的，最多 60 步，只在這次打開網站時有效（不存檔）。
   名字、綁哪筆委託、哪一欄收起來不算一步。 */
const C2_STEPS = 60, c2Hist = new Map();
let _c2busy = false;
function c2State(b){ picSettle(b); return JSON.stringify(Object.assign({}, b, { id:undefined, name:undefined, jobId:undefined })); }
function c2HistOf(b){ return b && c2Hist.get(b.id); }
/* 打開板子時叫一次。在別的地方被改過，舊的步驟就對不上，重新開始記 */
function c2Watch(b){
  const now = c2State(b), h = c2HistOf(b);
  if(!h || h.now !== now) c2Hist.set(b.id, { now, back:[], next:[], at:0 });
}
/* 每次存檔時叫。連著很快的變動（拉滑桿）算同一步 */
function c2Snap(){
  if(_c2busy || !_c2wrap || !_c2wrap.isConnected) return;
  const b = c2Board(), h = c2HistOf(b); if(!h) return;
  const now = c2State(b); if(now === h.now) return;
  if(Date.now() - h.at > 250 || !h.back.length){ h.back.push(h.now); if(h.back.length > C2_STEPS) h.back.shift(); }
  h.at = Date.now(); h.now = now; h.next = []; c2UndoBtns();
}
function c2Undo(redo){
  const b = c2Board(), h = c2HistOf(b); if(!h) return;
  c2Snap();
  const from = redo ? h.next : h.back, to = redo ? h.back : h.next;
  if(!from.length) return;
  to.push(h.now); h.now = from.pop(); h.at = 0;
  const keep = { id:b.id, name:b.name, jobId:b.jobId };
  Object.keys(b).forEach(k=>{ delete b[k]; }); Object.assign(b, JSON.parse(h.now), { id:keep.id, name:keep.name });
  if(keep.jobId !== undefined) b.jobId = keep.jobId;
  if(!(b.figures || []).some(f=> f.id === _c2sel)) _c2sel = "";
  _c2tool = ""; _c2busy = true; saveDB(); _c2busy = false; c2Paint(); c2PaintPanel();
}
function c2UndoBtns(){
  const h = c2HistOf(c2Board()); if(!_c2wrap || !h) return;
  _c2wrap.querySelectorAll(".c2-undo").forEach(n=>{ n.disabled = !(n.dataset.redo ? h.next : h.back).length; });
}
/* 上面那一條 */
function c2BuildTop(T, b){
  const st = DB.settings;
  const side = (key, t, name)=>{
    const x = el("button","mini c2-side" + (st[key] ? "" : " on"), t);
    x.title = (st[key] ? "打開" : "收起") + name; x.setAttribute("aria-pressed", st[key] ? "false" : "true");
    x.onclick = ()=>{ st[key] = !st[key]; saveDB(); c2Sides(); c2PaintPanel(); c2Paint(); };
    T.appendChild(x);
  };
  side("c2HideL", "◧ 常用", "左邊的常用工具");
  [["↶ 復原","回到上一個動作（Ctrl＋Z）",""],["↷ 重做","把剛剛復原的拿回來（Ctrl＋Y）","1"]].forEach(([t,h,redo])=>{
    const x = el("button","mini c2-undo", t); x.title = h; if(redo) x.dataset.redo = "1"; x.onclick = ()=> c2Undo(!!redo); T.appendChild(x);
  });
  [["move","✥ 移動","拖小人＝移動整個人"],["pose","↻ 轉手腳","拖小人＝轉手腳"]].forEach(([k,t,h])=>{
    const bt = el("button","mini" + (_c2drag === k && !_c2tool ? " solid" : ""), t); bt.title = h;
    bt.onclick = ()=>{ _c2drag = k; _c2tool = ""; if(k === "pose") DOLL_UI.fineOpen = true; c2Paint(); c2PaintPanel(); };
    T.appendChild(bt);
  });
  [["text","✚ 文字","點畫布放字…"],["arrow","✚ 箭頭","在畫布上拉…"]].forEach(([k,t,on])=>{
    const bt = el("button","mini" + (_c2tool === k ? " solid" : ""), _c2tool === k ? on : t);
    bt.onclick = ()=>{ _c2tool = _c2tool === k ? "" : k; c2Paint(); c2PaintPanel(); c2ShowCanvas(); };
    T.appendChild(bt);
  });
  T.appendChild(el("div","gap"));
  const cl = el("button","mini wipe","清空"); cl.title = "拿掉畫布上的小人、文字、箭頭和底圖"; cl.disabled = !((b.figures||[]).length || (b.notes||[]).length || b.bg);
  cl.onclick = ()=>{ b.figures = []; b.notes = []; b.bg = null; _c2sel = ""; saveDB(); c2Paint(); c2PaintPanel(); toast("已清空，按錯可以按「↶ 復原」"); }; T.appendChild(cl);
  const ex = el("button","mini c2-ex","↓ 匯出 PNG"); ex.onclick = ()=> c2Export(b); T.appendChild(ex);
  side("c2HideR", "細項 ◨", "右邊的細項");
  c2UndoBtns();
}
function c2Sides(){
  if(!_c2wrap) return;
  _c2wrap.classList.toggle("no-l", !!DB.settings.c2HideL);
  _c2wrap.classList.toggle("no-r", !!DB.settings.c2HideR);
}

/* 左邊：常用 */
function c2BuildPanel(P, b){
  const sec = t=> P.appendChild(el("div","eyebrow", t));
  const chips = (host, list, cur, onPick)=>{
    const g = el("div","c2-chips");
    list.forEach(o=>{
      const bt = el("button","chtag" + (o.v === cur ? " on" : ""), o.t);
      bt.onclick = ()=> onPick(o.v);
      g.appendChild(bt);
    });
    host.appendChild(g);
  };
  const figs = b.figures || [];

  if(tab !== "flow") P.appendChild(el("div","hint","① 選畫布和取景　② 放人　③ 挑姿勢，直接在畫布上拖"));
  if(tab !== "flow"){
    const bd = c2Fold(P, "bd", "板子：" + (b.name || "未命名"), false);
    const r0 = el("div","brow");
    r0.appendChild(sel(b.id, boardsAll().map(x=>({v:x.id,t:x.name||"未命名"})),
      v=>{ DB.boardId = v; _c2sel = ""; renderStage(); }));
    const nb = el("button","tiny-add","＋ 新的");
    nb.onclick = ()=>{ newBoardSilent(); renderStage(); };
    r0.appendChild(nb); bd.appendChild(r0);
    const db = el("button","mini","刪掉這塊板子"); db.onclick = ()=> ask("刪除板子","要刪掉「" + (b.name||"未命名") + "」嗎？","這塊板子刪了就救不回來。", ()=>{
      boardsAll().splice(boardsAll().indexOf(b),1); DB.boardId = ""; _c2sel = ""; saveDB(); renderStage(); });
    bd.appendChild(inp(b.name, v=>{ b.name = v; }, { placeholder:"板子名稱" }));
    bd.appendChild(db);
    const jobs = (DB.commissions || []).filter(j=> j.artist || j.content);
    if(jobs.length){
      bd.appendChild(el("div","hint","這是哪一筆委託"));
      bd.appendChild(sel(b.jobId || "", [{v:"",t:"沒有特別指定"}].concat(
        jobs.map(j=>({ v:j.id, t:(j.artist||"未填畫師") + "｜" + (j.content||"未填內容") }))),
        v=>{ b.jobId = v; linkBoardJob(b); }));
    }
  }

  const cv = c2Fold(P, "cv", "畫布和取景", true);
  chips(cv, RATIOS, b.ratio || "2:3", v=> c2Reframe(b, ()=>{ b.ratio = v; }));
  chips(cv, SHOTS, b.shot || "full", v=> c2Reframe(b, ()=>{ b.shot = v; }));

  sec("人");
  const who = el("div","brow");
  who.appendChild(sel(boardPick, [{v:"",t:"不指定角色"}].concat(
    DB.characters.map(c=>({v:c.id,t:c.name}))), v=>{ boardPick = v; c2PaintPanel(); }));
  const wc = DB.characters.find(c=> c.id === boardPick);
  const ab = el("button","mini solid c2-add", "＋ 放進來");
  ab.onclick = ()=>{ c2AddFigure(b, wc); toast("放進去了，直接在畫布上拖"); };
  who.appendChild(ab); P.appendChild(who);
  if(figs.length > 1) chips(P, figs.map(f=>({ v:f.id, t:f.name || "人" })), _c2sel,
    v=>{ _c2sel = v; DOLL_UI.joint = "body"; c2Paint(); c2PaintPanel(); });

  const f = figs.find(x=> x.id === _c2sel);
  if(f) dollPanel(P, f, c2Paint, ()=>{ c2Paint(); c2PaintPanel(); }, go=> c2Reframe(b, go), "main");
  else P.appendChild(el("div","hint", figs.length ? "點畫布上的人，就會出現姿勢可以選。" : "畫面裡還沒有人。"));
}

/* 右邊：圖層和細項 */
function c2BuildFine(P, b){
  const redo = ()=>{ saveDB(); c2Paint(); c2PaintPanel(); };
  const figs = b.figures || [];

  /* 圖層：像畫圖軟體那樣用眼睛開關 */
  const ly = c2Fold(P, "ly", "圖層", true);
  const row = (on, name, set, o)=>{
    const d = el("div","layer" + (o && o.on ? " on" : "") + (on ? "" : " off"));
    d.appendChild(eyeBtn(on, "「" + name + "」", v=>{ set(v); redo(); }));
    if(o && o.color){ const sw = el("i","bsw"); sw.style.background = o.color; d.appendChild(sw); }
    d.appendChild(el("span","bfig-n", name));
    if(o && o.del){ const x = el("button","tiny","✕"); x.title = "刪掉"; x.onclick = ev=>{ ev.stopPropagation(); o.del(); redo(); }; d.appendChild(x); }
    if(o && o.pick) d.onclick = o.pick;
    ly.appendChild(d);
  };
  if((b.notes||[]).length) row(!b.notesHide, "文字和箭頭", v=>{ b.notesHide = !v; });
  figs.forEach(f=> row(!f.hide, f.name || "人", v=>{ f.hide = !v; }, { color:f.color, on:_c2sel === f.id,
    pick:()=>{ _c2sel = f.id; DOLL_UI.joint = "body"; c2Paint(); c2PaintPanel(); },
    del:()=>{ b.figures.splice(b.figures.indexOf(f),1); if(_c2sel === f.id) _c2sel = ""; } }));
  row(b.guides !== false, "三分線", v=>{ b.guides = v; });
  if(b.bg) row(!b.bgHide, "底圖", v=>{ b.bgHide = !v; }, { del:()=>{ b.bg = null; } });
  const bgb = el("button","mini", b.bg ? "換一張底圖" : "＋ 放底圖");
  bgb.onclick = ()=> $("#boardBg").click();
  ly.appendChild(bgb);
  if(bgOn(b)) ly.appendChild(dollSlider("底圖深淺", Math.round((b.bgOpacity == null ? .45 : b.bgOpacity)*100), 5, 100,
    v=>{ b.bgOpacity = v/100; c2Paint(); }, "%"));
  if(figs.length) ly.appendChild(dollSlider("人的透明", Math.round(figAlpha(b)*100), 25, 100,
    v=>{ b.figAlpha = v/100; c2Paint(); }, "%"));

  const f = figs.find(x=> x.id === _c2sel);
  if(!f) return;
  P.appendChild(el("div","eyebrow", "細調「" + (f.name || "人") + "」"));
  dollPanel(P, f, c2Paint, ()=>{ c2Paint(); c2PaintPanel(); }, null, "fine");

  /* 前後 */
  const n = figs.length;
  if(n > 1 || f.type !== "q"){
    const od = el("details","doll-fold"); od.open = !!DOLL_UI.orderOpen;
    od.appendChild(el("summary", null, "前後（誰擋住誰）"));
    od.ontoggle = ()=>{ DOLL_UI.orderOpen = od.open; if(od.open) P.querySelectorAll(".doll-fold").forEach(o=>{ if(o !== od) o.open = false; }); };
    const pair = (name, list)=>{
      const r = el("div","brow c2-order"); r.appendChild(el("span","hint", name));
      list.forEach(([t,fn])=>{ const q = el("button","mini", t); q.onclick = ()=>{ fn(); redo(); }; r.appendChild(q); });
      od.appendChild(r);
    };
    if(n > 2) pair("全身", [["最前",()=> seeOrder(b,f,"front")],["往前",()=> seeOrder(b,f,1)],["往後",()=> seeOrder(b,f,-1)],["最後",()=> seeOrder(b,f,"back")]]);
    else if(n === 2) pair("全身", [["放到前面",()=> seeOrder(b,f,"front")],["放到後面",()=> seeOrder(b,f,"back")]]);
    if(f.type !== "q") [["l_","左手"],["r_","右手"]].forEach(([s,t])=>
      pair(t, [["放到前面",()=> seeHandSide(b,f,s,"front")],["放到後面",()=> seeHandSide(b,f,s,"behind")]]));
    P.appendChild(od);
  }
}

/* 手機上面板很長，按完最下面的「加文字／箭頭」時畫布已經捲到螢幕外，
   會變成按了卻不知道要點哪裡。把畫布捲回來。 */
function c2ShowCanvas(){
  if(!_c2tool || !_c2wrap) return;
  const st = _c2wrap.querySelector(".c2-stage");
  if(st && st.scrollIntoView) st.scrollIntoView({ block:"center", behavior:"smooth" });
}

/* 只放資料，不重畫。一條龍開新板子時也用這個 */
function c2PutFigure(b, c){
  const figs = dollsOf(b), gap = c2VisW(b) * .2;
  /* 第二個人進來時，把站正中間的第一個往旁邊讓，才不會疊在一起 */
  if(figs.length === 1 && !figs[0].x) figs[0].x = -gap;
  const f = dollNew(b, c, gap);
  /* 第三個人放中間後面，不然會跟讓開的第一個人疊在一起 */
  if(figs.some(o=> Math.abs((o.x||0) - f.x) < .05)){ f.x = 0; f.z = -.4; }
  b.figures.push(f);
  return f;
}
function c2AddFigure(b, c){
  const f = c2PutFigure(b, c);
  _c2sel = f.id; DOLL_UI.joint = "body";
  saveDB(); c2Paint(); c2PaintPanel();
}

/* ── 匯出 ───────────────────────────────────────── */
async function c2Canvas(b){
  const r = ratioOf(b);
  const W = 1500, H = Math.round(1500 * r.h / r.w);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  x.fillStyle = "#ffffff"; x.fillRect(0,0,W,H);

  if(bgOn(b)){
    await new Promise(ok=>{
      const im = new Image();
      im.onload = ()=>{
        const s = Math.max(W/im.width, H/im.height);
        x.globalAlpha = b.bgOpacity == null ? .45 : b.bgOpacity;
        x.drawImage(im, (W - im.width*s)/2, (H - im.height*s)/2, im.width*s, im.height*s);
        x.globalAlpha = 1; ok();
      };
      im.onerror = ok; im.src = b.bg;
    });
  }

  const tf = c2Transform(b, W, H);
  const sh = shotOf(b);
  if(sh.lo < .02){
    const gy = tf(0,0)[1];
    x.strokeStyle = "#c5d3e5"; x.lineWidth = 2; x.setLineDash([9,9]);
    x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); x.setLineDash([]);
  }

  c2DrawDolls(b, x, W, H, null);

  if(!b.notesHide) (b.notes||[]).forEach(nt=>{
    if(nt.type === "arrow"){
      const x1 = nt.x*W, y1 = nt.y*H, x2 = nt.x2*W, y2 = nt.y2*H;
      x.strokeStyle = "#5c8dca"; x.fillStyle = "#5c8dca"; x.lineWidth = 5; x.lineCap = "round";
      x.beginPath(); x.moveTo(x1,y1); x.lineTo(x2,y2); x.stroke();
      const an = Math.atan2(y2-y1, x2-x1), hl = 20;
      x.beginPath(); x.moveTo(x2,y2);
      x.lineTo(x2 - hl*Math.cos(an - .42), y2 - hl*Math.sin(an - .42));
      x.lineTo(x2 - hl*Math.cos(an + .42), y2 - hl*Math.sin(an + .42));
      x.closePath(); x.fill();
    }
    if(nt.text){
      const lx = nt.type === "arrow" ? (nt.x + nt.x2)/2*W : nt.x*W;
      const ly = nt.type === "arrow" ? (nt.y + nt.y2)/2*H : nt.y*H;
      x.font = "700 26px 'Noto Sans TC',sans-serif";
      const tw = x.measureText(nt.text).width + 20;
      x.fillStyle = "rgba(255,255,255,.95)"; x.fillRect(lx - tw/2, ly - 21, tw, 42);
      x.strokeStyle = "#5c8dca"; x.lineWidth = 2; x.strokeRect(lx - tw/2, ly - 21, tw, 42);
      x.fillStyle = "#1b1b1f"; x.fillText(nt.text, lx - tw/2 + 10, ly + 9);
    }
  });

  /* 右下角標景別，畫師一眼知道這張要取到哪 */
  x.font = "700 24px 'Noto Sans TC',sans-serif";
  const tag = say(sh, lang().v) + "　" + ratioOf(b).v;
  const tw = x.measureText(tag).width + 22;
  x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(W - tw - 14, H - 52, tw, 38);
  x.fillStyle = "#5c8dca"; x.fillText(tag, W - tw - 3, H - 26);
  return cv;
}

async function c2Export(b){
  const cv = await c2Canvas(b);
  cv.toBlob(blob=>{ if(blob) saveFile(blob, whoFile(b.name || "畫布") + ".png"); else toast("匯出失敗", true); }, "image/png");
}

/* ── 掛到分頁上 ─────────────────────────────────── */
function c2Body(){
  if(!boardsAll().length) newBoardSilent();
  c2Watch(c2Board());
  const wrap = el("div","board-body c2");
  _c2wrap = wrap;

  const W = Math.max(170, Math.min(232, Math.round(innerWidth*.23)));
  const P = el("div","bpanel c2-panel c2-left scroller");
  wrap.appendChild(P);
  wrap.appendChild(splitter("board", { def:W, min:160, max:460 }));

  const right = el("div","bright");
  right.appendChild(el("div","c2-top"));
  const stage = el("div","c2-stage");
  const frame = el("div","c2-frame");
  frame.appendChild(el("div","c2-bg"));
  frame.appendChild(el("canvas","c2-cv"));
  frame.appendChild(el("div","c2-guide"));
  frame.appendChild(el("div","c2-over"));
  stage.appendChild(frame);
  right.appendChild(stage);
  wrap.appendChild(right);

  wrap.appendChild(splitter("fine", { def:W, min:160, max:420, rev:true }));
  wrap.appendChild(el("div","bpanel c2-panel c2-fine scroller"));
  c2Sides(); c2PaintPanel();
  return wrap;
}

function c2AfterRender(){
  if(!_c2wrap || !_c2wrap.isConnected) return;
  c2Paint();
  if(window.ResizeObserver && !_c2wrap._ro){
    _c2wrap._ro = new ResizeObserver(()=> c2Paint());
    _c2wrap._ro.observe(_c2wrap.querySelector(".c2-stage"));
  }
}

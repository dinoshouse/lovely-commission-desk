/* ============================================================
   小人的表情
   每個表情都是用程式畫的簡單線條：眼睛、眉毛、嘴巴、腮紅各選一種拼起來。
   同一份圖形拿來做兩件事：貼在小人頭上（faceApply）、畫成按鈕上的小圖（faceIcon）。
   座標：x 往畫面右邊、y 往上，單位和 小人身體.js 一樣。
   存檔只存代號（figure.face），沒選就是原本的樣子。
   ============================================================ */
const FACES = [
  { v:"smile",  w:W("미소","微笑み","Gentle smile","微笑","微笑"),                e:"dot",   m:"smile", c:1 },
  { v:"laugh",  w:W("활짝 웃는 얼굴","満面の笑み","Big laugh","大笑","大笑"),        e:"happy", m:"open",  c:1 },
  { v:"soft",   w:W("눈을 감고 편안하게","目を閉じて穏やかに","Eyes closed, peaceful","闭眼安心","閉眼安心"), e:"shut", m:"smile", c:1 },
  { v:"shy",    w:W("수줍은 표정","照れ顔","Shy","害羞","害羞"),                    e:"dot",   b:"sad",   m:"wave",  c:2 },
  { v:"panic",  w:W("당황한 표정","慌てた顔","Flustered","慌张","慌張"),             e:"tight", b:"sad",   m:"wave",  c:2, x:"sweat" },
  { v:"love",   w:W("하트 눈","目がハート","Heart eyes","爱心眼","愛心眼"),           e:"heart", m:"open",  c:1 },
  { v:"kiss",   w:W("뽀뽀하는 입","キス顔","Kissy face","亲亲","親親"),              e:"shut",  m:"kiss",  c:2 },
  { v:"wink",   w:W("윙크","ウインク","Wink","眨眼","眨眼"),                       e:"wink",  m:"smile", c:1 },
  { v:"tongue", w:W("메롱","あっかんべー","Tongue out","吐舌头","吐舌頭"),            e:"wink",  m:"tongue", c:1 },
  { v:"smug",   w:W("의기양양한 미소","得意げな笑み","Smug grin","得意","得意"),      e:"half",  b:"up",    m:"smirk" },
  { v:"blank",  w:W("무표정","無表情","Expressionless","面无表情","面無表情"),        e:"half",  m:"flat" },
  { v:"pout",   w:W("삐진 표정","すねた顔","Pouting","闹别扭","鬧彆扭"),             e:"half",  b:"mad",   m:"frown", c:2 },
  { v:"angry",  w:W("화난 표정","怒った顔","Angry","生气","生氣"),                  e:"dot",   b:"mad",   m:"frown", x:"vein" },
  { v:"wow",    w:W("놀란 표정","驚いた顔","Surprised","惊讶","驚訝"),              e:"wide",  b:"up",    m:"o" },
  { v:"sad",    w:W("슬픈 표정","悲しい顔","Sad","难过","難過"),                    e:"dot",   b:"sad",   m:"frown", x:"drop" },
  { v:"cry",    w:W("엉엉 우는 표정","大泣き","Crying hard","大哭","大哭"),          e:"tight", b:"sad",   m:"wail",  x:"stream" },
  { v:"sleep",  w:W("졸린 표정","眠そうな顔","Sleepy","想睡","想睡"),               e:"shut",  m:"o",     c:1 }
];
const faceOf = v=> FACES.find(x=> x.v === v);
/* 五官的位置。一般身材的臉窄一點，Q 版的眼睛大 */
const FACE_AT = {
  a:{ ex:1.4, ey:2.95, er:.44, eh:.72, by:4.35, my:.5,  m:.95, cx:2.15, cy:1.6, w:.11, top:5.6 },
  q:{ ex:2.7, ey:5,    er:.8,  eh:1.2, by:7,    my:3.3, m:1.6, cx:4.1,  cy:3.3, w:.17, top:8.6 }
};
const FACE_C = { ink:"#4f3040", blush:"#f0809c", mouth:"#b8405e", tongue:"#f58ba2", white:"#ffffff", heart:"#e8386d", tear:"#5fb2ec" };

/* 拼成一串圖形：{p:點, c:顏色, w:線寬} 是線，沒有 w 的是塗滿 */
function faceParts(F, L){
  const o = [], N = 18, C = FACE_C, line = (p, c, w)=> o.push({ p:p, c:c || C.ink, w:w || L.w });
  const fill = (p, c)=> o.push({ p:p, c:c }), oval = (x,y,a,b)=> Array.from({ length:28 }, (_,i)=> [x + Math.cos(i/14*Math.PI)*a, y + Math.sin(i/14*Math.PI)*b]);
  const curve = (x,y,a,h)=> Array.from({ length:N+1 }, (_,i)=>{ const t = i/N*2-1; return [x + t*a, y + h*(1-t*t)]; });   /* h 正的往上拱 */
  const seg = (a,b)=> Array.from({ length:9 }, (_,i)=> [a[0]+(b[0]-a[0])*i/8, a[1]+(b[1]-a[1])*i/8]);
  [-1,1].forEach(s=>{
    const x = s*L.ex, y = L.ey, a = L.er, b = L.eh, e = F.e === "wink" ? (s < 0 ? "dot" : "happy") : F.e;
    if(F.c){ fill(oval(s*L.cx, L.cy, a*1.15, a*.62), C.blush); if(F.c > 1) [-.45,0,.45].forEach(d=> line(seg([s*L.cx+(d-.14)*a, L.cy-a*.42], [s*L.cx+(d+.14)*a, L.cy+a*.42]), "#c9486b", L.w*.6)); }
    if(e === "dot"){ fill(oval(x,y,a,b), C.ink); fill(oval(x+a*.25, y+b*.4, a*.34, b*.28), C.white); }
    if(e === "wide"){ fill(oval(x,y,a*1.3,b*1.12), C.ink); fill(oval(x,y,a*1.3-L.w,b*1.12-L.w), C.white); fill(oval(x,y,a*.45,b*.42), C.ink); }
    if(e === "happy") line(curve(x, y-b*.35, a*1.35, b*.85), 0, L.w*1.35);
    if(e === "shut")  line(curve(x, y+b*.1, a*1.35, -b*.6), 0, L.w*1.35);
    if(e === "tight"){ line(seg([x+s*a*1.1, y+b*.65], [x-s*a*.9, y]), 0, L.w*1.25); line(seg([x-s*a*.9, y], [x+s*a*1.1, y-b*.65]), 0, L.w*1.25); }
    if(e === "half"){ fill(oval(x,y,a,b).filter(p=> p[1] <= y+b*.12), C.ink); line(seg([x-a*1.3, y+b*.15], [x+a*1.3, y+b*.15]), 0, L.w*1.3); }
    if(e === "heart") fill(Array.from({ length:36 }, (_,i)=>{ const t = i/18*Math.PI; return [x + 16*Math.pow(Math.sin(t),3)/16*a*1.45, y + (13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16*a*1.45]; }), C.heart);
    const k = { mad:[-.42,.3], sad:[.35,-.32], up:[.35,.2] }[F.b];
    if(k) line(F.b === "up" ? curve(x, L.by, a*1.25, b*.4) : seg([x-s*a*1.25, L.by+k[0]*b], [x+s*a*1.3, L.by+k[1]*b]), 0, L.w*1.15);
    if(F.x === "stream") fill([[x-a*.5,y-b*.45],[x+a*.5,y-b*.45],[x+a*.62,L.my-.1*L.m],[x-a*.62,L.my-.1*L.m]].flatMap((p,i,l)=> seg(p, l[(i+1)%4]).slice(0,8)), C.tear);
  });
  const y = L.my, m = L.m;
  const bowl = (y0, a, h)=>[...seg([-a,y0],[a,y0]), ...curve(0, y0, a, -h).reverse().slice(1,-1)];
  if(F.m === "smile") line(curve(0, y+.12*m, .62*m, -.36*m));
  if(F.m === "flat")  line(seg([-.5*m,y],[.5*m,y]));
  if(F.m === "frown") line(curve(0, y-.2*m, .55*m, .36*m));
  if(F.m === "smirk") line(Array.from({ length:N+1 }, (_,i)=>{ const t = i/N; return [(-.6+1.3*t)*m, y - .12*m - Math.sin(t*Math.PI*.8)*.14*m + t*t*.5*m]; }));
  if(F.m === "wave")  line(Array.from({ length:N*2+1 }, (_,i)=>{ const t = i/N/2; return [(-.7+1.4*t)*m, y + Math.sin(t*Math.PI*4)*.13*m]; }));
  if(F.m === "o"){ fill(oval(0, y-.05*m, .26*m, .36*m), C.ink); fill(oval(0, y-.05*m, .26*m-L.w*.7, .36*m-L.w*.7), C.mouth); }
  if(F.m === "kiss"){ line(curve(0,0,.2*m,.24*m).map(([u,v])=> [v, y+.2*m+u])); line(curve(0,0,.2*m,.24*m).map(([u,v])=> [v, y-.2*m+u])); }
  if(F.m === "open"){ fill(bowl(y+.3*m, .78*m, .95*m), C.ink); fill(bowl(y+.3*m-L.w*.7, .78*m-L.w*1.1, .95*m-L.w*1.5), C.mouth); fill(oval(0, y-.3*m, .32*m, .17*m), C.tongue); }
  if(F.m === "wail"){ const f = p=> p.map(q=> [q[0], 2*y-.1*m-q[1]]); fill(f(bowl(y+.35*m, .72*m, .95*m)), C.ink); fill(f(bowl(y+.35*m-L.w*.7, .72*m-L.w*1.1, .95*m-L.w*1.5)), C.mouth); }
  if(F.m === "tongue"){ fill(bowl(y, .3*m, .72*m), C.ink); fill(bowl(y, .3*m-L.w*.7, .72*m-L.w*.8), C.tongue); line(curve(0, y+.12*m, .62*m, -.16*m)); }
  const tear = (x,y,r)=> Array.from({ length:28 }, (_,i)=>{ const t = i/14*Math.PI; return [x + Math.sin(t)*r*Math.pow(Math.sin(t/2),1.3), y + Math.cos(t)*r*1.35]; });
  if(F.x === "drop")  fill(tear(L.ex*1.15, L.ey-L.eh*1.75, L.er*.62), C.tear);
  if(F.x === "sweat") fill(tear(L.ex*1.62, L.by+L.eh*.1, L.er*.75), C.tear);
  if(F.x === "vein"){ const vx = L.ex*1.35, vy = L.by+L.eh*.95, r = L.er*.75; [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([a,b])=> line([[a*1,b*.25],[a*.42,b*.42],[a*.25,b*1]].map(p=> [vx+p[0]*r, vy+p[1]*r]), "#d83a4e", L.w*1.1)); }
  return o;
}

/* 按鈕上的小圖 */
function faceIcon(F){
  const L = FACE_AT.a, k = 10, pt = p=> (p[0]*k).toFixed(1) + "," + (-p[1]*k).toFixed(1);
  return '<svg viewBox="-34 -62 68 74" aria-hidden="true"><ellipse cx="0" cy="-26" rx="32" ry="34" fill="#fff" stroke="#cbb3be" stroke-width="1.5"/>' + faceParts(F, L).map(g=> g.w
    ? '<polyline points="' + g.p.map(pt).join(" ") + '" fill="none" stroke="' + g.c + '" stroke-width="' + (g.w*k*2).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<polygon points="' + g.p.map(pt).join(" ") + '" fill="' + g.c + '"/>').join("") + "</svg>";
}

/* 貼到小人頭上。at(y,z) 是那一點的臉有多凸，圖形順著弧面走，側面看才不會浮起來 */
const _faceMat = {};
function faceMat(c){ return _faceMat[c] || (_faceMat[c] = new THREE.MeshStandardMaterial({ color:c, roughness:.95, side:2 })); }
function faceMesh(g, at, lift){
  const pos = [], idx = [], put = (x,y)=>{ pos.push(at(y, -x) + lift, y, -x); return pos.length/3 - 1; };
  if(g.w){
    const p = g.p, n = p.length, h = g.w;
    p.forEach((q,i)=>{ const a = p[Math.max(0,i-1)], b = p[Math.min(n-1,i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, nx = -(b[1]-a[1])/l*h, ny = (b[0]-a[0])/l*h;
      const k = put(q[0]+nx, q[1]+ny); put(q[0]-nx, q[1]-ny); if(i) idx.push(k-2,k-1,k, k-1,k+1,k); });
    [p[0], p[n-1]].concat(n < 5 ? p.slice(1,-1) : []).forEach(q=>{ const c = put(q[0], q[1]); for(let i=0;i<=12;i++){ const k = put(q[0]+Math.cos(i/6*Math.PI)*h, q[1]+Math.sin(i/6*Math.PI)*h); if(i) idx.push(c,k-1,k); } });
  } else {
    /* 一圈一圈往外補滿，才會貼著弧面 */
    const n = g.p.length, cx = g.p.reduce((s,q)=> s+q[0], 0)/n, cy = g.p.reduce((s,q)=> s+q[1], 0)/n, R = 6;
    for(let r=0;r<=R;r++) g.p.forEach(q=> put(cx+(q[0]-cx)*r/R, cy+(q[1]-cy)*r/R));
    for(let r=0;r<R;r++) for(let i=0;i<n;i++){ const a = r*n+i, b = r*n+(i+1)%n; idx.push(a,b,a+n, b,b+n,a+n); }
  }
  /* 每個三角形都朝外，不然會打不到光、顏色變暗 */
  for(let i=0;i<idx.length;i+=3){ const [a,b,c] = [idx[i]*3, idx[i+1]*3, idx[i+2]*3];
    if((pos[b+1]-pos[a+1])*(pos[c+2]-pos[a+2]) - (pos[b+2]-pos[a+2])*(pos[c+1]-pos[a+1]) < 0){ const t = idx[i+1]; idx[i+1] = idx[i+2]; idx[i+2] = t; } }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); o.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); o.computeVertexNormals();
  const m = new THREE.Mesh(o, faceMat(g.c)); m.userData.face = true; m.userData.part = "head"; return m;
}
function faceApply(root, f){
  const u = root.userData, F = faceOf(f.face), key = F ? F.v : "", img = u.m.head.image;
  if((u.faceKey || "") === key) return; u.faceKey = key;
  if(!u.face0) u.face0 = img.children.filter(o=> o.userData.face);      /* 原本的十字線、Q 版原本的臉 */
  (u.faceNow || []).forEach(o=>{ img.remove(o); o.geometry.dispose(); });
  u.face0.forEach(o=>{ o.visible = !F; });
  const at = u.q ? (y,z)=> .2 + 6.5*Math.sqrt(Math.max(0, 1 - Math.pow((y-5.7)/6.3,2) - Math.pow(z/7.1,2))) : MQ.faceAt;
  u.faceNow = F ? faceParts(F, u.q ? FACE_AT.q : FACE_AT.a).map((g,i)=> faceMesh(g, at, .05 + i*.012)) : [];
  u.faceNow.forEach(o=> img.add(o));
}

/* 面板上那一排 */
function facePick(f, redo){
  const g = el("div","faces"), add = (v, t, html)=>{ const b = el("button", (f.face || "") === v ? "on" : ""); if(html) b.innerHTML = html; else b.textContent = "無"; b.title = t; b.setAttribute("aria-label", "表情：" + t);
    b.onclick = ()=>{ if(v) f.face = v; else delete f.face; saveDB(); redo(); }; g.appendChild(b); };
  add("", "不指定"); FACES.forEach(F=> add(F.v, F.w.tw, faceIcon(F))); return g;
}
/* 訊息裡那一行：誰是什麼表情。只寫這次有選的角色 */
function faceFact(b, cs){
  const l = cs.map(c=>{ const f = (b.figures || []).find(x=> x.charId === c.id && !x.hide), F = f && faceOf(f.face); if(!F) return null;
    if(cs.length < 2) return F.w; const n = whoW(c, cs), w = {}; LANGS.forEach(x=>{ w[x.v] = n[x.v] + (x.v === "ko" || x.v === "en" ? " - " : "－") + F.w[x.v]; }); return w; }).filter(Boolean);
  return l.length ? [W("표정","表情","Expression","表情","表情"), listW(l)] : null;
}

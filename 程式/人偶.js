/* ============================================================
   人偶
   構圖板用的小人：姿勢、比例、拖手腳。
   身體在 小人身體.js。
   三種體型：f 女生、m 男生、q Q 版（借同一副骨架，換成圓胖外形）。

   單位是公尺，腳底在 y=0，rotY=0 面向鏡頭（+Z）。
   左右一律是「角色自己的」左右。

   一個小人存這些：
     type      f / m / q
     pose      { "l_arm.raise": 45, … } 角度，沒寫的就是 0
     body      { leg: 110, … } 百分比，沒寫的就是 100
     scale rotY flip x y z color
   ============================================================ */
const THREE = (typeof MQ !== "undefined") ? MQ.THREE : undefined;
function dollReady(){ return !!THREE; }

const DOLL_TYPES = [{v:"f",t:"女生"},{v:"m",t:"男生"},{v:"q",t:"Q 版"}];
const DOLL_H = { f:1.66, m:1.76, q:1.15 };     /* 100% 的時候多高 */

/* 可以微調的關節。每一項：[參數, 名稱, 最小, 最大] */
const DOLL_JOINTS = [
  { k:"body",  t:"整個人", a:[["tilt","左右傾",-90,90],["bend","前後倒",-90,90]] },
  { k:"head",  t:"頭",     a:[["turn","轉頭",-90,90],["nod","抬頭低頭",-60,60],["tilt","歪頭",-50,50]] },
  { k:"torso", t:"上半身", a:[["bend","前彎後仰",-40,80],["turn","扭轉",-60,60],["tilt","側彎",-40,40]] },
  { k:"l_arm",   t:"左手臂", a:[["raise","前後抬",-180,180],["straddle","往外張",-60,180],["turn","轉動",-180,180]] },
  { k:"l_elbow", t:"左手肘", a:[["bend","彎曲",0,150]] },
  { k:"l_wrist", t:"左手掌", a:[["bend","往內外彎",-90,90],["tilt","前後彎",-60,60],["turn","翻掌",-120,120],["grip","握拳",0,90]] },
  { k:"r_arm",   t:"右手臂", a:[["raise","前後抬",-180,180],["straddle","往外張",-60,180],["turn","轉動",-180,180]] },
  { k:"r_elbow", t:"右手肘", a:[["bend","彎曲",0,150]] },
  { k:"r_wrist", t:"右手掌", a:[["bend","往內外彎",-90,90],["tilt","前後彎",-60,60],["turn","翻掌",-120,120],["grip","握拳",0,90]] },
  { k:"l_leg",   t:"左大腿", a:[["raise","前後抬",-90,150],["straddle","往外張",-40,110],["turn","轉動",-90,90]] },
  { k:"l_knee",  t:"左膝蓋", a:[["bend","彎曲",0,150]] },
  { k:"l_ankle", t:"左腳掌", a:[["bend","踮腳勾腳",-60,70],["turn","腳尖內外",-60,60]] },
  { k:"r_leg",   t:"右大腿", a:[["raise","前後抬",-90,150],["straddle","往外張",-40,110],["turn","轉動",-90,90]] },
  { k:"r_knee",  t:"右膝蓋", a:[["bend","彎曲",0,150]] },
  { k:"r_ankle", t:"右腳掌", a:[["bend","踮腳勾腳",-60,70],["turn","腳尖內外",-60,60]] }
];

/* 身材比例，百分比 */
const DOLL_BODY = [
  ["head","頭大小",60,170], ["neck","脖子長",40,200], ["shoulder","肩寬",70,140],
  ["chest","胸圍",70,150],  ["waist","腰圍",60,170],  ["hip","臀寬",70,150],
  ["torso","上身長",70,140],["arm","手長",70,140],    ["leg","腿長",60,150],
  ["limb","手腳粗細",60,170]
];
/* Q 版本來就圓，範圍太大會變形 */
const DOLL_BODY_Q = { head:[70,130], shoulder:[80,130], chest:[75,135], waist:[75,140], hip:[80,130], limb:[70,140], neck:[40,150] };
function dollRange(f, k, lo, hi){ return (f.type === "q" && DOLL_BODY_Q[k]) || [lo, hi]; }

/* 姿勢。Q 版手短碰不到臉，noQ 的不給選；q 是 Q 版另外要改的地方。 */
const both = (part, o)=>{ const r = {};
  Object.keys(o).forEach(k=>{ r["l_" + part + "." + k] = o[k]; r["r_" + part + "." + k] = o[k]; }); return r; };
const DOLL_POSES = [
  { n:"站直", p:Object.assign(both("arm",{straddle:7}), both("elbow",{bend:8})), q:both("arm",{straddle:20}) },
  { n:"放鬆站", p:{ "l_arm.straddle":9,"l_arm.raise":-6,"l_elbow.bend":18,"r_arm.straddle":8,"r_arm.raise":5,"r_elbow.bend":24,
      "torso.tilt":-3,"head.tilt":7,"head.turn":8,"l_leg.straddle":7,"l_leg.raise":6,"l_knee.bend":10,"l_leg.turn":15 },
      q:{ "l_arm.straddle":24,"r_arm.straddle":20 } },
  { n:"叉腰", p:Object.assign(both("arm",{straddle:46,raise:-12,turn:75}), both("elbow",{bend:98}), both("leg",{straddle:5}), both("wrist",{grip:35})),
      q:Object.assign(both("arm",{straddle:62,raise:0,turn:80}), both("elbow",{bend:75})) },
  { n:"抱胸", noQ:1, p:{ "l_arm.raise":32,"l_arm.straddle":10,"l_arm.turn":66,"l_elbow.bend":100,"r_arm.raise":44,"r_arm.straddle":10,"r_arm.turn":64,"r_elbow.bend":104,"l_wrist.grip":20,"r_wrist.grip":20 } },
  { n:"手插口袋", noQ:1, p:Object.assign(both("arm",{straddle:16,raise:-16,turn:30}), both("elbow",{bend:42}), both("wrist",{grip:50}), {"l_leg.straddle":4,"r_leg.straddle":4}) },
  { n:"伸一隻手", p:{ "l_arm.raise":82,"l_arm.straddle":4,"l_elbow.bend":10,"r_arm.straddle":8,"r_elbow.bend":12 }, q:{"r_arm.straddle":22} },
  { n:"揮手", p:{ "r_arm.straddle":112,"r_arm.turn":-90,"r_elbow.bend":62,"l_arm.straddle":8,"l_elbow.bend":12,"head.tilt":8 }, q:{"r_arm.straddle":125,"r_elbow.bend":25,"l_arm.straddle":22} },
  { n:"托下巴", noQ:1, p:{ "r_arm.raise":46,"r_arm.straddle":-4,"r_arm.turn":22,"r_elbow.bend":136,"r_wrist.grip":50,"l_arm.raise":28,"l_arm.straddle":8,"l_arm.turn":68,"l_elbow.bend":92,"head.tilt":-6,"head.nod":6 } },
  { n:"雙手張開", p:Object.assign(both("arm",{straddle:88}), both("elbow",{bend:6})) },
  { n:"歡呼", p:Object.assign(both("arm",{straddle:148}), both("elbow",{bend:12}), {"head.nod":-14}), q:both("arm",{straddle:128}) },
  { n:"伸手要抱", p:Object.assign(both("arm",{raise:58,straddle:18}), both("elbow",{bend:30})), q:both("arm",{raise:74}) },
  { n:"背手", noQ:1, p:Object.assign(both("arm",{raise:-28,straddle:12,turn:62}), both("elbow",{bend:62}), {"head.tilt":8}) },
  { n:"走路", p:{ "l_leg.raise":26,"l_knee.bend":8,"r_leg.raise":-18,"r_knee.bend":24,"r_ankle.bend":10,"l_arm.raise":-24,"l_arm.straddle":7,"l_elbow.bend":18,"r_arm.raise":26,"r_arm.straddle":7,"r_elbow.bend":28 }, q:both("arm",{straddle:18}) },
  { n:"坐椅子", p:Object.assign(both("leg",{raise:88,straddle:5}), both("knee",{bend:88}), both("arm",{raise:26,straddle:7}), both("elbow",{bend:46})) },
  { n:"坐地上", p:Object.assign(both("leg",{raise:88,straddle:12}), both("knee",{bend:6}), both("arm",{raise:-22,straddle:18}), both("elbow",{bend:4})) },
  { n:"抱膝坐", noQ:1, p:Object.assign(both("leg",{raise:125,straddle:3}), both("knee",{bend:128}), both("arm",{raise:58,straddle:2,turn:24}), both("elbow",{bend:38}), {"torso.bend":20,"head.nod":10}) },
  { n:"半跪", p:Object.assign({"l_leg.raise":90,"l_knee.bend":90,"r_leg.raise":0,"r_knee.bend":90,"r_ankle.bend":-60,"l_arm.raise":48,"l_elbow.bend":30,"r_arm.straddle":10,"r_elbow.bend":18}) },
  { n:"跪坐", p:Object.assign(both("leg",{raise:62,straddle:6}), both("knee",{bend:148}), both("ankle",{bend:-60}), both("arm",{raise:28,straddle:4,turn:18}), both("elbow",{bend:28})) },
  { n:"躺下", rot:-60, p:Object.assign({"body.bend":-90}, both("arm",{straddle:22}), both("leg",{straddle:5})) }
];
function dollPoses(f){ return DOLL_POSES.filter(p=> f.type !== "q" || !p.noQ); }
function dollPose(name, type){
  const s = DOLL_POSES.find(p=> p.n === name) || DOLL_POSES[0];
  return Object.assign({}, s.p, type === "q" ? s.q : null);
}

function dollNew(b, c, gap){
  const n = b.figures.length;
  const type = c && /男/.test(c.sex || "") ? "m" : "f";
  return { id:"f" + Date.now().toString(36) + n, pv:2, type:type,
    charId: c ? c.id : "", name: c ? c.name : ("人 " + (n+1)),
    color:"", ownColor:false, sex:type,
    x: n ? gap * Math.ceil(n/2) * (n % 2 ? 1 : -1) : 0, y:0, z:0,
    rotY:0, scale:1, flip:false, body:{}, pose:dollPose("站直", type) };
}

/* 以前的小人是另一套骨架，角度的意思不一樣，要換算一次。
   認得出是哪個現成姿勢就直接換成新的那個，認不出來才逐一換算。 */
function dollUpgrade(f){
  if(f.pv === 2) return f;
  const o = f.pose || {}, g = k=> o[k] || [0,0,0];
  f.type = f.chibi ? "q" : "f";
  const c = DB.characters.find(x=> x.id === f.charId);
  if(!f.chibi && c && /男/.test(c.sex || "")) f.type = "m";
  const near = (k,i,v)=> Math.abs(g(k)[i] - v) < 1;
  let nm = "";
  if(!Object.keys(o).length) nm = "站直";
  else if(near("elL",2,-98) && near("elR",2,98)) nm = "叉腰";
  else if(near("elL",2,-112) && near("elR",2,112)) nm = "抱胸";
  else if(near("elL",0,-42) && near("elR",0,-42)) nm = "手插口袋";
  else if(near("shL",0,-86)) nm = "伸一隻手";
  else if(near("shL",2,152)) nm = "揮手";
  else if(near("elL",0,-128)) nm = "托下巴";
  else if(near("shL",2,92) && near("shR",2,-92)) nm = "雙手張開";
  else if(near("knL",0,86) && near("knR",0,86)) nm = "坐椅子";
  else if(near("knR",0,96)) nm = "半跪";
  else if(near("elL",0,-18) && near("elR",0,-18)) nm = "放鬆站";
  if(nm) f.pose = dollPose(nm, f.type);
  else {
    const p = {};
    [["l_","L",1],["r_","R",-1]].forEach(([a,s,d])=>{
      p[a+"arm.raise"] = -g("sh"+s)[0];  p[a+"arm.straddle"] = d*g("sh"+s)[2];
      p[a+"elbow.bend"] = Math.min(150, Math.hypot(g("el"+s)[0], g("el"+s)[2]));
      p[a+"leg.raise"] = -g("hp"+s)[0];  p[a+"leg.straddle"] = d*g("hp"+s)[2];
      p[a+"knee.bend"] = Math.max(0, g("kn"+s)[0]);
    });
    p["head.turn"] = g("head")[1]; p["head.nod"] = g("head")[0];
    f.pose = p;
  }
  f.body = f.body || {};
  delete f.chibi; f.pv = 2;
  return f;
}
function dollsOf(b){
  const l = (b.figures = b.figures || []).map(dollUpgrade);
  dollPaintSex(l);
  return l;
}

/* 男生藍色、女生粉色。同一張有兩個同性別的，第二個起換深淺才分得出來。
   自己挑過顏色的（ownColor）不動。Q 版看角色性別，沒有就看 sex，再沒有當女生。 */
const DOLL_SEX_COLORS = { f:["#D4528A","#C04FC0","#EE7468","#A3285F"], m:["#5B8BD4","#2FA9BE","#6F5FD6","#2B5596"] };
function dollSex(f){
  if(f.type !== "q") return f.type === "m" ? "m" : "f";
  const c = f.charId && DB.characters.find(x=> x.id === f.charId);
  if(c && c.sex) return /男/.test(c.sex) ? "m" : "f";
  return f.sex === "m" ? "m" : "f";
}
function dollPaintSex(l){
  const n = { f:0, m:0 };
  l.forEach(f=>{
    if(f.ownColor === undefined){
      /* 以前的板子：不是自動給的顏色，就是使用者自己挑的，留著 */
      const c = DB.characters.find(x=> x.id === f.charId), now = (f.color||"").toLowerCase();
      f.ownColor = !!now && !["#d4528a","#5b8bd4","#5ba878","#c98a3c", ((c && c.color)||"").toLowerCase()].includes(now);
    }
    if(!f.ownColor){ const s = dollSex(f); f.color = DOLL_SEX_COLORS[s][n[s]++ % 4]; }
  });
}

/* ── 做一個人偶 ─────────────────────────────────── */
const D2R = Math.PI/180;

/* 角色色常常很深，整隻塗滿會變成一團黑，看不出立體感。
   身體用調淡的顏色，關節和鞋子用原色。 */
function dollColors(hex){
  const j = new THREE.Color(hex || "#d4528a"), hsl = {};
  j.getHSL(hsl);
  const body = new THREE.Color().setHSL(hsl.h, Math.min(.75, hsl.s), Math.max(.74, hsl.l));
  const joint = new THREE.Color().setHSL(hsl.h, Math.min(.7, hsl.s), Math.min(.62, Math.max(.36, hsl.l)));
  return { body:body, joint:joint };
}

function dollMake(f){
  const q = f.type === "q";
  const m = q ? new MQ.Child(1) : f.type === "m" ? new MQ.Male(1.8) : new MQ.Female(1.65);
  const c = dollColors(f.color);
  const mats = { body:new THREE.MeshStandardMaterial({ color:c.body, roughness:.85, side:2 }),
                 joint:new THREE.MeshStandardMaterial({ color:c.joint, roughness:.85, side:2 }) };
  if(q) dollChibi(m, mats);
  else {
    m.traverse(o=>{
      if(!o.isMesh || o.userData.face) return;
      const shoe = o.name === "ShoeShape";
      /* 套件的鞋子左右兩端沒有算出朝向，會打不到光變成黑點，補成朝外 */
      const nm = o.geometry.attributes.normal, ps = o.geometry.attributes.position;
      if(shoe) for(let i=0; i<nm.count; i++)
        if(Math.hypot(nm.getX(i), nm.getY(i), nm.getZ(i)) < .5) nm.setXYZ(i, 0, 0, ps.getZ(i) < 0 ? -1 : 1);
      o.material = Array.isArray(o.material) ? [mats.body, mats.joint] : (shoe ? mats.joint : mats.body);
    });
  }
  /* 記下每一塊的原始頂點和每個關節的原始位置，改比例時從這裡重算，不會越改越歪 */
  DOLL_JOINTS.forEach(j=>{
    const jt = m[j.k];
    jt.traverse(o=>{ if(o.isMesh && !o.userData.part) o.userData.part = j.k; });
  });
  /* 越裡層的關節要蓋掉外層的標記 */
  ["body","pelvis","torso","neck","head"].concat(DOLL_JOINTS.map(j=> j.k).filter(k=> /_/.test(k))).forEach(k=>{
    m[k].traverse(o=>{ if(o.isMesh) o.userData.part = k; });
  });
  const base = {};
  ["pelvis","torso","neck","head","l_leg","l_knee","l_ankle","l_arm","l_elbow","l_wrist",
   "r_leg","r_knee","r_ankle","r_arm","r_elbow","r_wrist"].forEach(k=>{
    const j = m[k], im = j.image, g = im.geometry;
    base[k] = { pos:j.position.clone(), scale:j.scale.clone(),
                v: g ? g.attributes.position.array.slice() : null,
                /* 關節球接在後面那一組，拉長手腳時不可以跟著變成蛋 */
                ball: g && g.groups.length > 1 && g.index
                      ? g.index.array[g.groups[1].start] : 1e9 };
    if(g && base[k].ball < 1e9){
      let lo = 1e9;
      for(let i = g.groups[1].start; i < g.index.count; i++) lo = Math.min(lo, g.index.array[i]);
      base[k].ball = lo;
    }
  });
  m.scale.setScalar(1); m.position.set(0,0,0);
  const root = new THREE.Group();
  root.add(m);
  root.userData = { figId:f.id, sig:dollSig(f), m:m, base:base, mats:mats, q:q };
  dollShape(root, {});
  dollJoints(root, dollPose("站直", f.type));
  const bx = new THREE.Box3().setFromObject(m, true);
  root.userData.unit = DOLL_H[f.type] / (bx.max.y - bx.min.y);
  root.userData.bodyKey = "{}";
  return root;
}
function dollSig(f){ return f.type + "|" + f.color; }
function dollFree(o){
  o.traverse(x=>{ if(x.isMesh) x.geometry.dispose(); });
  Object.keys(o.userData.mats).forEach(k=> o.userData.mats[k].dispose());
}

/* Q 版：留骨架，每一節換成圓的 */
function dollChibi(m, mats){
  const ink  = new THREE.MeshStandardMaterial({ color:"#5a3a4a", roughness:.6 });
  const wht  = new THREE.MeshStandardMaterial({ color:"#ffffff", roughness:.6 });
  const pink = new THREE.MeshStandardMaterial({ color:"#f08fa8", roughness:.9 });
  const ball = (x,y,z,dx,dy,dz)=> new THREE.SphereGeometry(1,36,26).scale(x,y,z).translate(dx||0,dy||0,dz||0);
  const lathe = p=> new THREE.LatheGeometry(p.map(v=> new THREE.Vector2(Math.max(0,v[0]), v[1])), 32);
  const taper = (r0,r1,L)=>{
    const p = [];
    for(let i=0;i<=10;i++){ const a = (i/10-1)*Math.PI/2; p.push([Math.cos(a)*r0, Math.sin(a)*r0]); }
    for(let i=1;i<=10;i++){ const a = i/10*Math.PI/2; p.push([Math.cos(a)*r1, L+Math.sin(a)*r1]); }
    return lathe(p);
  };
  const put = (j, g, mt)=>{ const o = j.image; o.clear(); o.geometry = g; o.material = mt || mats.body;
    o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.set(1,1,1); };

  /* 身體從胸到臀是同一塊，腿從裡面長出來，交界才不會有一圈像內褲的線 */
  put(m.pelvis, ball(2.9,2.6,3.5,0,.2,0));
  m.torso.position.set(0,.6,0);
  const cv = new THREE.SplineCurve([[0,-3.5],[2.3,-3.2],[3.65,-1.9],[4.05,.2],[3.8,2.6],[3.2,4.7],[2.5,6.3],[1.6,7.2],[0,7.6]]
    .map(a=> new THREE.Vector2(a[0],a[1]))).getPoints(40);
  put(m.torso, lathe(cv.map(v=> [v.x,v.y])).scale(.86,1,1));
  m.neck.position.set(0,6.6,0); put(m.neck, ball(1.6,1.6,1.6));
  m.head.scale.setScalar(1); m.head.position.set(0,.4,0);
  put(m.head, ball(6.5,6.3,7.1,.2,5.7,0));

  /* 五官貼著頭的弧面，側面看才不會凸出來 */
  const onFace = (y,z,w,h,mt,lift)=>{
    const g = new THREE.SphereGeometry(1,20,14), p = g.attributes.position;
    for(let i=0;i<p.count;i++){
      const yy = y + p.getY(i)*h, zz = z + p.getZ(i)*w;
      const u = (yy-5.7)/6.3, v = zz/7.1;
      p.setXYZ(i, .2 + 6.5*Math.sqrt(Math.max(0,1-u*u-v*v)) + .03 + lift + Math.max(0,p.getX(i))*.04, yy, zz);
    }
    g.computeVertexNormals();
    const fm = new THREE.Mesh(g, mt);
    fm.userData.face = true;                 /* 五官不跟著變色 */
    m.head.image.add(fm);
  };
  [-1,1].forEach(s=>{
    onFace(5, s*2.7, .75, 1.15, ink, 0);
    onFace(5.5, s*2.7+.2, .25, .34, wht, .06);
    onFace(3.3, s*4.1, .95, .5, pink, 0);
  });
  for(let i=-6;i<=6;i++) onFace(3.6 + Math.pow(i/6,2)*.38, i*.1, .13, .13, ink, 0);

  ["l_","r_"].forEach((k,i)=>{
    const s = i ? 1 : -1;
    const leg = m[k+"leg"], knee = m[k+"knee"], ank = m[k+"ankle"], arm = m[k+"arm"], el = m[k+"elbow"], w = m[k+"wrist"];
    leg.position.set(0,-1.2,s*1.95); put(leg, taper(2.05,1.85,2.9));
    knee.position.set(0,2.9,0);      put(knee, taper(1.85,1.55,2.6));
    ank.position.set(0,2.9,0);       put(ank, ball(2.5,1.3,1.75,.7,.9,0), mats.joint);
    arm.position.set(0,5.3,s*2.5);   put(arm, taper(1.35,1.2,2.9));
    el.position.set(0,2.9,0);        put(el, taper(1.2,1.05,2.5));
    w.position.set(0,3,0);
    w.imageWrapper.children.filter(x=> x !== w.image).forEach(x=> w.imageWrapper.remove(x));
    put(w, ball(1.35,1.35,1.2,0,.5,0));
  });
}

/* 套用身材比例 */
function dollShape(root, body){
  const u = root.userData, m = u.m, base = u.base;
  const P = k=>{
    let v = body[k] == null ? 100 : body[k];
    if(u.q && DOLL_BODY_Q[k]) v = Math.max(DOLL_BODY_Q[k][0], Math.min(DOLL_BODY_Q[k][1], v));
    return v / 100;
  };
  const limb = P("limb"), arm = P("arm"), leg = P("leg"), tor = P("torso"),
        sho = P("shoulder"), che = P("chest"), wai = P("waist"), hip = P("hip");
  const each = (k, fn)=>{
    const b = base[k], a = m[k].image.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const r = fn(b.v[i*3], b.v[i*3+1], b.v[i*3+2], i >= b.ball);
      a.setXYZ(i, r[0], r[1], r[2]);
    }
    a.needsUpdate = true;
    m[k].image.geometry.computeBoundingSphere();
    m[k].image.geometry.computeBoundingBox();
  };
  const at = (k, x, y, z)=>{ const p = base[k].pos; m[k].position.set(p.x*x, p.y*y, p.z*z); };

  /* 手腳：只拉長中段，兩頭的圓端和關節球維持圓的 */
  const seg = (k, next, len)=>{
    const L = base[next].pos.y;
    each(k, (x,y,z,isBall)=> [ x*limb,
      isBall || y < 0 ? y*limb : (y > L ? L*len + (y-L)*limb : y*len), z*limb ]);
    m[next].position.y = L*len;
  };
  ["l_","r_"].forEach(s=>{
    seg(s+"leg", s+"knee", leg); seg(s+"knee", s+"ankle", leg);
    seg(s+"arm", s+"elbow", arm); seg(s+"elbow", s+"wrist", arm);
    at(s+"leg", 1, 1, hip); at(s+"arm", 1, tor, sho);
  });

  /* 軀幹：下面跟腰圍、上面跟胸圍和肩寬，中間平滑過去 */
  const top = u.q ? 6.5 : 15, lo = u.q ? 0 : 3, hi = u.q ? 5 : 11;
  each("torso", (x,y,z)=>{
    let t = Math.max(0, Math.min(1, (y-lo)/(hi-lo))); t = t*t*(3-2*t);
    let s = Math.max(0, Math.min(1, (y-hi)/(top-hi)));
    let h = wai + (che-wai)*t;
    if(u.q && y < .5){
      /* Q 版的屁股和肚子是同一塊，慢慢過渡，不然會像穿裙子 */
      let b = Math.min(1, (.5-y)/3.5); b = b*b*(3-2*b);
      h += (hip*(.4+wai*.6) - h)*b;
    }
    return [x*h, y*tor, z*(h + (sho-h)*(t*.35 + s*.65)*t)];
  });
  const pv = Math.min(hip, wai)*.92;
  each("pelvis", (x,y,z)=> u.q ? [x*pv, y, z*pv] : [x*(.5+hip*.5), y, z*hip]);
  at("neck", 1, tor, 1);
  const nk = P("neck");
  each("neck", (x,y,z,b)=> [x, b ? y : y*nk, z]);
  /* 頭放大時從脖子往上長，不要往下吃到肩膀 */
  const hd = P("head"), hp = base.head.pos;
  m.head.scale.copy(base.head.scale).multiplyScalar(hd);
  m.head.position.set(hp.x, u.q ? hp.y + (nk-1)*2 : hp.y*nk + (hd-1)*2.4, hp.z);
  ["l_ankle","r_ankle","l_wrist","r_wrist"].forEach(k=>{
    m[k].scale.copy(base[k].scale).multiplyScalar(.5 + limb*.5);
  });
}

/* 套用姿勢。一律用固定順序直接寫角度：先抬、再張、最後繞自己轉。
   用身體自己的 setter 會因為先後順序不同得到不同結果，滑桿就對不起來。 */
function dollJoints(root, p){
  const m = root.userData.m, g = k=> (p[k] || 0) * D2R;
  const set = (j,x,y,z)=> j.rotation.set(x, y, z, "ZXY");
  set(m.body, -g("body.tilt"), -Math.PI/2, -g("body.bend"));
  m.body.rotation.order = "YZX";
  set(m.pelvis,0,0,0);
  set(m.torso, -g("torso.tilt"), g("torso.turn"), -g("torso.bend"));
  ["head","neck"].forEach(k=> set(m[k], -g("head.tilt")/2, g("head.turn")/2, -g("head.nod")/2));
  [["l_",-1],["r_",1]].forEach(([s,d])=>{
    /* 手臂的「轉動」正值是往身體內側轉，腿是往外側轉 */
    set(m[s+"arm"], -d*g(s+"arm.straddle"),  d*g(s+"arm.turn"), g(s+"arm.raise"));
    set(m[s+"leg"], -d*g(s+"leg.straddle"), -d*g(s+"leg.turn"), g(s+"leg.raise"));
    ["elbow","knee"].forEach(k=> set(m[s+k], 0, 0, g(s+k+".bend")));
    set(m[s+"wrist"], -d*g(s+"wrist.bend"), d*g(s+"wrist.turn"), d*g(s+"wrist.tilt"));
    set(m[s+"ankle"], 0, d*g(s+"ankle.turn"), -g(s+"ankle.bend"));
    if(!root.userData.q) m[s+"fingers"].bend = 10 + (p[s+"wrist.grip"] || 0) * .85;
  });
}

function dollApply(root, f, on){
  const u = root.userData, key = JSON.stringify(f.body || {});
  if(key !== u.bodyKey){ dollShape(root, f.body || {}); u.bodyKey = key; }
  const pk = key + JSON.stringify(f.pose || {});
  if(pk !== u.poseKey){
    dollJoints(root, f.pose || {});
    /* 最低的那一點貼地，坐下、跪著、躺下都不用另外算高度 */
    const par = root.parent; if(par) par.remove(root);
    root.position.set(0,0,0); root.rotation.set(0,0,0); root.scale.setScalar(1);
    u.m.position.y = 0;
    root.updateMatrixWorld(true);
    u.m.position.y = -new THREE.Box3().setFromObject(u.m, true).min.y;
    if(par) par.add(root);
    u.poseKey = pk;
  }
  faceApply(root, f);
  const s = u.unit * (f.scale || 1);
  root.scale.set(f.flip ? -s : s, s, s);
  root.position.set(f.x || 0, f.y || 0, f.z || 0);
  root.rotation.set(0, (f.rotY || 0) * D2R, 0);
  dollGlow(root, f, on);
  root.updateMatrixWorld(true);
}

/* 選到的那一節變色，像按下去的按鈕：
     滑鼠移過去 → 淡淡亮；按住 → 最亮；放開 → 維持亮粉色，知道現在在調哪裡。
   選的是「整個人」就整隻淡淡亮。匯出時 on 是 false，不會印出來。 */
function dollGlow(root, f, on){
  const u = root.userData, ui = DOLL_UI;
  const pick = on ? ui.joint : "";
  const hov = ui.hover && ui.hover.figId === f.id && ui.showHover ? ui.hover.part : "";
  const e = (pick === "body" ? (ui.press ? .3 : .16) : 0) + (hov === "body" && pick !== "body" ? .08 : 0);
  u.mats.body.emissive.setRGB(e, e*.35, e*.6);
  u.mats.joint.emissive.setRGB(e, e*.35, e*.6);
  if(!u.mats.hot){
    u.mats.hot   = new THREE.MeshStandardMaterial({ color:"#ff3d94", roughness:.6, side:2 });
    u.mats.hover = new THREE.MeshStandardMaterial({ color:"#ff9ac8", roughness:.8, side:2 });
  }
  const p = ui.press ? .45 : .12;
  u.mats.hot.emissive.setRGB(p, p*.35, p*.6);
  u.m.traverse(o=>{
    if(!o.isMesh || o.userData.face) return;
    if(!o.userData.mat0) o.userData.mat0 = o.material;
    const part = o.userData.part === "neck" ? "head" : o.userData.part;
    const to = part && part === pick && pick !== "body" ? u.mats.hot
             : part && part === hov  && hov  !== "body" ? u.mats.hover : null;
    o.material = to ? (Array.isArray(o.userData.mat0) ? [to, to] : to) : o.userData.mat0;
  });
}
/* 滑鼠移過哪一節。有變才回傳 true，不用每動一下就重畫 */
function dollHover(hit){
  const a = DOLL_UI.hover, same = (!a && !hit) || (a && hit && a.figId === hit.figId && a.part === hit.part);
  DOLL_UI.hover = hit; DOLL_UI.showHover = true;
  return !same;
}

/* 讓場景裡的人偶跟資料一致。store 是 { id: root } */
function dollSync(scene, store, figs, selId){
  const want = {};
  figs.forEach(f=>{
    want[f.id] = 1;
    let o = store[f.id];
    if(o && o.userData.sig !== dollSig(f)){ scene.remove(o); dollFree(o); o = null; }
    if(!o){ o = store[f.id] = dollMake(f); scene.add(o); }
    dollApply(o, f, selId === f.id);
  });
  Object.keys(store).forEach(id=>{
    if(!want[id]){ scene.remove(store[id]); dollFree(store[id]); delete store[id]; }
  });
}
function dollLights(scene){
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf0ccd8, 2.0));
  const k = new THREE.DirectionalLight(0xffffff, 1.7);
  k.position.set(2.5, 4, 5); scene.add(k);
}

/* 點到誰的哪個部位。x、y 是 -1～1 */
function dollPick(store, cam, x, y){
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(x, y), cam);
  const hit = rc.intersectObjects(Object.keys(store).map(k=> store[k]), true)[0];
  if(!hit) return null;
  let o = hit.object, part = o.userData.part;
  while(o && !(o.userData && o.userData.figId)) o = o.parent;
  if(!o) return null;
  if(part === "neck") part = "head";
  if(part === "pelvis") part = "body";
  return { figId:o.userData.figId, part:part };
}

/* ── 拖手腳 ───────────────────────────────────────
   像撥時鐘指針：以關節為圓心，手指轉幾度，那一節就在畫面上轉幾度。 */
function dollDrag(root, f, part, cam, rect, from, to){
  const m = root.userData.m, p = f.pose = f.pose || {};
  const R = v=> Math.round(v);
  const clamp = (v,a,b)=> Math.max(a, Math.min(b, v));
  if(part === "head" || part === "torso" || part === "body"){
    const dx = (to.x-from.x)*.5, dy = (to.y-from.y)*.5, s = f.flip ? -1 : 1;
    const add = (k, v, a, b)=>{ p[k] = clamp((p[k]||0) + v, a, b); };
    if(part === "head"){ add("head.turn", dx*s, -90, 90); add("head.nod", dy, -60, 60); }
    else if(part === "torso"){ add("torso.tilt", dx*s, -40, 40); add("torso.bend", dy, -40, 80); }
    else add("body.tilt", dx*s, -90, 90);
    return;
  }
  const j = m[part]; if(!j) return;
  const c = j.getWorldPosition(new THREE.Vector3()).project(cam);
  const cx = rect.left + (c.x+1)/2*rect.width, cy = rect.top + (1-c.y)/2*rect.height;
  let d = Math.atan2(to.y-cy, to.x-cx) - Math.atan2(from.y-cy, from.x-cx);
  if(d > Math.PI) d -= 2*Math.PI; if(d < -Math.PI) d += 2*Math.PI;
  if(!d) return;

  const [side, kind] = part.split("_"), dir = side === "l" ? -1 : 1;
  const limit = (k,v)=>{ const jt = DOLL_JOINTS.find(x=> x.k === part).a.find(a=> a[0] === k); return jt ? clamp(R(v), jt[2], jt[3]) : R(v); };
  /* 畫面朝鏡頭的軸，換到上一節的座標裡。左右翻是鏡射，用矩陣反推才不會轉反 */
  const par = j.parent, mw = par.matrixWorld;
  const inv = new THREE.Matrix4().copy(mw).invert();
  const axis = cam.getWorldDirection(new THREE.Vector3());   /* 指進畫面＝畫面上順時針 */
  const o0 = new THREE.Vector3().setFromMatrixPosition(mw);
  const la = o0.clone().add(axis).applyMatrix4(inv).sub(o0.clone().applyMatrix4(inv)).normalize();
  if(mw.determinant() < 0) d = -d;
  const q = new THREE.Quaternion().setFromAxisAngle(la, d);

  if(kind === "elbow" || kind === "knee"){
    /* 只有「彎」一個方向，左右的部分交給上一節繞自己轉 */
    const b = (p[part+".bend"]||0) * D2R;
    const v = new THREE.Vector3(-Math.sin(b), Math.cos(b), 0).applyQuaternion(q);
    const nb = Math.acos(clamp(v.y,-1,1));
    p[part+".bend"] = limit("bend", nb/D2R);
    const up = side + "_" + (kind === "elbow" ? "arm" : "leg");
    if(nb > .12){
      const phi = Math.atan2(v.z, -v.x);
      let t = (p[up+".turn"]||0) + (kind === "elbow" ? -1 : 1)*dir*phi/D2R;
      t = ((t+180)%360+360)%360-180;
      p[up+".turn"] = kind === "knee" ? clamp(R(t),-90,90) : R(t);
    }
    return;
  }
  const e = new THREE.Euler().setFromQuaternion(q.multiply(j.quaternion.clone()), "ZXY");
  let x = e.x/D2R, y = e.y/D2R, z = e.z/D2R;
  /* 手舉過肩時同一個姿勢有兩種寫法，挑「往外張超過 90 度」那種，滑桿才看得懂 */
  if((kind === "arm" || kind === "leg") && Math.abs(z) > 90 && Math.abs(y) > 90){
    x = 180 - x; if(x > 180) x -= 360;
    y -= Math.sign(y)*180; z -= Math.sign(z)*180;
  }
  if(kind === "arm" || kind === "leg"){
    p[part+".raise"] = limit("raise", z); p[part+".straddle"] = limit("straddle", -dir*x);
    p[part+".turn"] = limit("turn", (kind === "arm" ? 1 : -1)*dir*y);
  } else if(kind === "wrist"){
    p[part+".bend"] = limit("bend", -dir*x); p[part+".turn"] = limit("turn", dir*y); p[part+".tilt"] = limit("tilt", dir*z);
  } else if(kind === "ankle"){
    p[part+".bend"] = limit("bend", -z); p[part+".turn"] = limit("turn", dir*y);
  }
}

/* ── 面板：體型、方向、比例、姿勢、微調。兩個模式共用 ───── */
const DOLL_UI = { joint:"body", press:false, hover:null, showHover:false, bodyOpen:false, fineOpen:false };

function dollSlider(label, val, min, max, set, unit){
  const w = el("div","bslide doll");
  w.appendChild(el("span","bslide-l", label));
  const n = el("input"); n.type = "range"; n.min = min; n.max = max; n.step = 1; n.value = val;
  const out = el("span","bslide-v", Math.round(val) + (unit||""));
  n.oninput = ()=>{ set(+n.value); out.textContent = Math.round(n.value) + (unit||""); };
  n.onchange = ()=> saveDB();
  w.appendChild(n); w.appendChild(out);
  return w;
}

/* draw：只重畫小人；redo：小人和面板都重畫；wrapType：換體型時外面要多做的事 */
function dollPanel(P, f, draw, redo, wrapType, part){
  const main = part !== "fine", fine = part !== "main";     /* 畫布板分兩邊放：main 常用、fine 細項；立體模式全部放一起 */
  const sec = t=> P.appendChild(el("div","eyebrow", t));
  const chips = ()=>{ const d = el("div","c2-chips"); P.appendChild(d); return d; };
  const chip = (box, t, on, fn)=>{ const b = el("button","chtag" + (on ? " on" : ""), t); b.onclick = fn; box.appendChild(b); };
  const fold = (title, key)=>{
    const d = el("details","doll-fold"); d.open = DOLL_UI[key];
    d.appendChild(el("summary", null, title));
    d.ontoggle = ()=>{
      DOLL_UI[key] = d.open;
      /* 右欄一次開一個，才不用往下捲 */
      if(d.open && part) P.querySelectorAll(".doll-fold").forEach(o=>{ if(o !== d) o.open = false; });
    };
    P.appendChild(d); return d;
  };
  f.body = f.body || {}; f.pose = f.pose || {};

  if(fine){
  const nm = el("div","brow");
  nm.appendChild(inp(f.name, v=>{ f.name = v; }, { placeholder:"這個人叫什麼" }));
  const col = el("input"); col.type = "color"; col.className = "bcol"; col.title = "顏色";
  col.value = /^#[0-9a-f]{6}$/i.test(f.color||"") ? f.color : "#d4528a";
  col.onchange = ()=>{ f.color = col.value; f.ownColor = true; saveDB(); redo(); };
  nm.appendChild(col); P.appendChild(nm);
  }

  if(main){
  const ty = chips();
  DOLL_TYPES.forEach(o=> chip(ty, o.t, f.type === o.v, ()=>{
    if(f.type === o.v) return;
    const go = ()=>{
      /* 還是現成姿勢就換成新體型的版本；自己調過的保留 */
      const cur = JSON.stringify(f.pose);
      const s = DOLL_POSES.find(p=> JSON.stringify(dollPose(p.n, f.type)) === cur);
      if(f.type !== "q") f.sex = f.type;          /* 換成 Q 版還記得是男是女 */
      f.type = o.v;
      if(s) f.pose = dollPose(o.v === "q" && s.noQ ? "站直" : s.n, o.v);
    };
    if(wrapType) wrapType(go); else go();
    saveDB(); redo();
  }));

  sec("面向");
  const fc = chips();
  [["正面",0],["斜左",-40],["斜右",40],["左側",-90],["右側",90],["背面",180]].forEach(([t,v])=>
    chip(fc, t, Math.round(f.rotY||0) === v, ()=>{ f.rotY = v; saveDB(); redo(); }));
  chip(fc, "⇄ 左右翻", f.flip, ()=>{ f.flip = !f.flip; saveDB(); redo(); });
  }
  if(fine){
  P.appendChild(dollSlider("轉身", f.rotY||0, -180, 180, v=>{ f.rotY = v; draw(); }, "°"));
  P.appendChild(dollSlider("大小", Math.round((f.scale||1)*100), 40, 200, v=>{ f.scale = v/100; draw(); }, "%"));

  }
  if(main){
  sec("表情" + (faceOf(f.face) ? "：" + faceOf(f.face).w.tw : ""));
  P.appendChild(facePick(f, redo));
  sec("姿勢");
  const pg = chips(), cur = JSON.stringify(f.pose);
  dollPoses(f).forEach(s=> chip(pg, s.n, JSON.stringify(dollPose(s.n, f.type)) === cur,
    ()=>{ f.pose = dollPose(s.n, f.type); if(s.rot && !f.rotY) f.rotY = s.rot; saveDB(); redo(); }));

  }
  if(!fine) return;
  /* 微調姿勢 */
  const fd = fold("微調姿勢（角度）", "fineOpen");
  fd.appendChild(el("div","hint","選一個部位拉滑桿，或在畫面上直接點那個部位。左右是角色自己的左右。"));
  const jb = el("div","c2-chips"); fd.appendChild(jb);
  const noQ = f.type === "q";
  DOLL_JOINTS.forEach(j=> chip(jb, j.t, DOLL_UI.joint === j.k, ()=>{ DOLL_UI.joint = j.k; redo(); }));
  const jt = DOLL_JOINTS.find(j=> j.k === DOLL_UI.joint) || DOLL_JOINTS[0];
  jt.a.forEach(([k,t,lo,hi])=>{
    if(noQ && k === "grip") return;          /* Q 版沒有手指 */
    const id = jt.k + "." + k;
    fd.appendChild(dollSlider(t, f.pose[id]||0, lo, hi, v=>{ f.pose[id] = v; draw(); }, "°"));
  });
  const jr = el("div","brow");
  const z = el("button","mini", "「" + jt.t + "」歸零");
  z.onclick = ()=>{ jt.a.forEach(a=>{ delete f.pose[jt.k + "." + a[0]]; }); saveDB(); redo(); };
  jr.appendChild(z);
  const pr = /^([lr])_(.+)$/.exec(jt.k);
  if(pr){
    const other = (pr[1] === "l" ? "r_" : "l_") + pr[2];
    const mm = el("button","mini", "另一邊也一樣");
    mm.onclick = ()=>{ jt.a.forEach(a=>{ const v = f.pose[jt.k+"."+a[0]]; const o = other+"."+a[0];
      if(v == null) delete f.pose[o]; else f.pose[o] = v; }); saveDB(); redo(); };
    jr.appendChild(mm);
  }
  fd.appendChild(jr);

  /* 身材比例 */
  const bd = fold("身材比例", "bodyOpen");
  DOLL_BODY.forEach(([k,t,lo,hi])=>{
    const r = dollRange(f, k, lo, hi);
    bd.appendChild(dollSlider(t, f.body[k] == null ? 100 : f.body[k], r[0], r[1], v=>{ f.body[k] = v; draw(); }, "%"));
  });
  const br = el("button","mini","比例全部恢復");
  br.onclick = ()=>{ f.body = {}; saveDB(); redo(); };
  bd.appendChild(br);
}

/* ── 前後：誰擋住誰、手放在前面還是後面 ───────────── */
function seeOrder(b, f, how){
  const l = dollsOf(b).slice().sort((p,q)=> (p.z||0) - (q.z||0)), i = l.indexOf(f);
  const j = how === "front" ? l.length-1 : how === "back" ? 0 : Math.max(0, Math.min(l.length-1, i + how));
  if(i === j) return;
  const zs = l.map(x=> x.z||0);
  for(let k=1; k<zs.length; k++) if(zs[k] < zs[k-1] + .18) zs[k] = zs[k-1] + .18;
  const m = (zs[0]+zs[zs.length-1])/2;
  l.splice(j, 0, l.splice(i, 1)[0]);
  l.forEach((x,k)=>{ x.z = Math.round((zs[k]-m)*100)/100; });
}

function seeLimb(o, f, s, A, B){
  const m = o.userData.m, pose = f.pose, d = s === "l_" ? -1 : 1, R = Math.round;
  const wrap = a=> ((a+180)%360+360)%360-180, cl = (v,a,b)=> Math.max(a, Math.min(b, v));
  const local = (j, dir)=> dir.clone().applyQuaternion(j.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  const put = ()=> dollApply(o, f, false);
  return {
    upper(w){
      const l = local(m[s+A], w);
      let st = Math.asin(cl(d*l.z,-1,1))/D2R, ra = Math.atan2(l.x, -l.y)/D2R;
      if(Math.abs(ra) > 100 && st > 0){ st = 180 - st; ra = wrap(ra + 180); }
      pose[s+A+".raise"] = R(ra); pose[s+A+".straddle"] = R(st); pose[s+A+".turn"] = 0;
      pose[s+B+".bend"] = 0;
      put();
    },
    lower(w){
      const l = local(m[s+B], w), be = Math.acos(cl(l.y,-1,1));
      pose[s+B+".bend"] = R(cl(be/D2R, 0, 150));
      if(be > .12) pose[s+A+".turn"] = R(wrap((A === "arm" ? -1 : 1)*d*Math.atan2(l.z, -l.x)/D2R));
      put();
    }
  };
}

function seeReach(o, f, s, T, hint){
  const m = o.userData.m, pos = j=> j.getWorldPosition(new THREE.Vector3()), limb = seeLimb(o, f, s, "arm", "elbow");
  const S = pos(m[s+"arm"]), L1 = S.distanceTo(pos(m[s+"elbow"])), L2 = pos(m[s+"elbow"]).distanceTo(pos(m[s+"wrist"]));
  const near = Math.sqrt(L1*L1 + L2*L2 - 2*L1*L2*Math.cos(35*D2R));   /* 手折到最緊時的距離 */
  const ax = T.clone().sub(S), D = Math.max(near, Math.min(ax.length(), (L1+L2)*.999)); ax.normalize();
  const al = (L1*L1 + D*D - L2*L2)/(2*D), hi = Math.sqrt(Math.max(0, L1*L1 - al*al));
  const h = hint.clone().addScaledVector(ax, -hint.dot(ax));
  if(h.length() < .02) h.set(0,-1,0).addScaledVector(ax, ax.y);
  h.normalize();
  limb.upper(ax.clone().multiplyScalar(al).addScaledVector(h, hi).normalize());
  limb.lower(S.clone().addScaledVector(ax, D).sub(pos(m[s+"elbow"])).normalize());
}

function seeHand(figs, dolls, i, s, h){
  const V = (x,y,z)=> new THREE.Vector3(x,y,z), f = figs[i], o = dolls[i], m = o.userData.m;
  const pos = j=> j.getWorldPosition(V(0,0,0));
  const S = pos(m[s+"arm"]), T = h.at.clone(); T.z = pos(m[s+"wrist"]).z;
  const L1 = S.distanceTo(pos(m[s+"elbow"])), L2 = pos(m[s+"elbow"]).distanceTo(pos(m[s+"wrist"]));
  const far = (L1+L2)*.995, near = Math.sqrt(L1*L1 + L2*L2 - 2*L1*L2*Math.cos(35*D2R));
  let face = null;
  if(h.side){
    /* 從鏡頭射線過去，量那個人在手掌位置的表面在哪 */
    const sign = h.side === "front" ? 1 : -1, tip = h.tip || h.at;
    const list = h.who >= 0 ? [h.who] : figs.map((x,j)=> j), hits = [];
    [0,.35,.7,1].forEach(t=>{
      const p = h.at.clone().lerp(tip, t), rc = new THREE.Raycaster(V(p.x,p.y,30), V(0,0,-1));
      list.forEach(j=> rc.intersectObject(dolls[j], true).forEach(q=>{
        if(j === i && /arm|elbow|wrist/.test(q.object.userData.part || "")) return;      /* 自己的手不算 */
        hits.push(q.point.z);
      }));
    });
    const mid = list.reduce((a,j)=> a + figs[j].z, 0)/list.length;
    T.z = hits.length ? (sign > 0 ? Math.max(...hits) + .035 : Math.min(...hits) - .05) : mid + sign*.06;
    if(h.who >= 0 && hits.length) face = V(0,0,-sign);
  }
  /* 畫面上的位置優先：太近就再往前後推，太遠就收回來 */
  const flat = Math.hypot(T.x-S.x, T.y-S.y), way = h.side === "behind" ? -1 : 1;
  const need = Math.sqrt(Math.max(0, near*near - flat*flat)), most = Math.sqrt(Math.max(0, far*far - flat*flat));
  let dz = T.z - S.z;
  if(Math.abs(dz) < need) dz = (h.side ? way : Math.sign(dz) || 1)*need;
  T.z = S.z + Math.max(-most, Math.min(most, dz));
  const hint = (h.elbow || pos(m[s+"elbow"])).clone().sub(S); 
  /* 手在前面，前臂也要從前面過去，不然會插進別人胸口 */
  hint.z = (h.elbowZ || way*.5)*.3;
  seeReach(o, f, s, T, hint);

}

function seeHandSide(b, f, s, side){
  const figs = dollsOf(b), i = figs.indexOf(f), dolls = figs.map(x=>{ const d = dollMake(x); dollApply(d, x, false); return d; });
  const pos = k=> dolls[i].userData.m[s+k].getWorldPosition(new THREE.Vector3());
  const at = pos("wrist"), el = pos("elbow"), a = f.rotY*D2R, ax = new THREE.Vector3(Math.cos(a),0,-Math.sin(a)), c = new THREE.Vector3(f.x,0,f.z);
  /* 左右翻過的人：先在沒翻的樣子上算，目標也跟著鏡射 */
  if(f.flip){
    const zs = [], rc = new THREE.Raycaster(new THREE.Vector3(at.x,at.y,30), new THREE.Vector3(0,0,-1));
    dolls.forEach((d,j)=> rc.intersectObject(d, true).forEach(q=>{ if(j !== i || !/arm|elbow|wrist/.test(q.object.userData.part||"")) zs.push(q.point.z); }));
    at.z = zs.length ? (side === "front" ? Math.max(...zs) + .035 : Math.min(...zs) - .05) : f.z + (side === "front" ? .25 : -.25);
    f.flip = false; dollApply(dolls[i], f, false);
    const T = mir2(at), H = mir2(el).sub(dolls[i].userData.m[s+"arm"].getWorldPosition(new THREE.Vector3()));
    seeReach(dolls[i], f, s, T, H); f.flip = true;
  } else seeHand(figs, dolls, i, s, { at:at, elbow:el, who:-1, side:side });
  dolls.forEach(dollFree);
  function mir2(v){ return v.clone().addScaledVector(ax, -2*v.clone().sub(c).dot(ax)); }
}

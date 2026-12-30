/* ============================================================
   小人身體
   構圖板用的木偶。身形是這個專案自己設計的，全部用程式算出來，
   只用到 three.js（MIT）。

   每個關節是一個 Group，長這樣：
     j.image         看得到的那一塊
     j.imageWrapper  下一節接在這裡面
   關節自己的座標：X 是身體前方、Y 沿著骨頭往外、Z 是左右。
   長度單位大約 1/38 公尺，最後由 人偶.js 換成公尺。
   ============================================================ */
const MQ = (function(){
  if(typeof THREE_LIB === "undefined") return { THREE:undefined };
  const T = THREE_LIB, N = 32;

  /* 平滑內插：表格每一列是 [位置, 值, 值, …] */
  function smooth(rows, t){
    let i = 0; while(i < rows.length-2 && rows[i+1][0] < t) i++;
    const a = rows[Math.max(0,i-1)], b = rows[i], c = rows[i+1], d = rows[Math.min(rows.length-1,i+2)];
    const h = c[0]-b[0], u = Math.max(0, Math.min(1, (t-b[0])/h)), u2 = u*u, u3 = u2*u;
    return b.slice(1).map((v,k)=>{
      k++;
      const m0 = (c[k]-a[k])/((c[0]-a[0])||1)*h, m1 = (d[k]-b[k])/((d[0]-b[0])||1)*h;
      return (2*u3-3*u2+1)*b[k] + (u3-2*u2+u)*m0 + (-2*u3+3*u2)*c[k] + (u3-u2)*m1;
    });
  }

  /* 一圈一圈疊出來的曲面。每列 [y, 前, 後, 寬, 中心x]，兩頭自動收圓 */
  function shape(rows, warp){
    const y0 = rows[0][0], y1 = rows[rows.length-1][0], R = 40, pos = [], idx = [];
    const at = (t, a)=>{
      const y = y0 + (y1-y0)*(1-Math.cos(Math.PI*t))/2;
      const [f,b,w,c] = smooth(rows, y);
      /* 兩端 12% 收成圓弧 */
      const e = Math.min(1, Math.min(y-y0, y1-y)/((y1-y0)*.12)), k = Math.sqrt(Math.max(0, 1-(1-e)*(1-e)));
      const ca = Math.cos(a), p = [(c||0) + (ca > 0 ? f : b)*ca*k, y, w*Math.sin(a)*k];
      return warp ? warp(p, ca) : p;
    };
    for(let i=1;i<R;i++) for(let j=0;j<N;j++) pos.push(...at(i/R, j/N*2*Math.PI));
    const lo = pos.length/3; pos.push(...at(0,0)); pos.push(...at(1,0));
    for(let i=0;i<R-2;i++) for(let j=0;j<N;j++){
      const a = i*N+j, b = i*N+(j+1)%N; idx.push(a,b,a+N, b,b+N,a+N);
    }
    for(let j=0;j<N;j++){ const k = (j+1)%N, t = (R-2)*N; idx.push(lo,k,j, lo+1,t+j,t+k); }
    return geo(pos, idx);
  }
  function geo(pos, idx){
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
    g.computeVertexNormals();
    return g;
  }
  const ball = (r, y)=> new T.SphereGeometry(r, 24, 18).translate(0, y||0, 0);

  /* 一節手腳＋它的關節球。球放在第二組，人偶.js 拉長手腳時會讓它維持圓的 */
  function limb(rows, r){
    const a = shape(rows), b = ball(r), n = a.attributes.position.count;
    const g = geo([...a.attributes.position.array, ...b.attributes.position.array],
                  [...a.index.array, ...Array.from(b.index.array, i=> i+n)]);
    g.addGroup(0, a.index.count, 0); g.addGroup(a.index.count, b.index.count, 1);
    return g;
  }

  const plain = new T.MeshStandardMaterial();
  function joint(parent, x, y, z, g, flip, two){
    const j = new T.Group();
    j.position.set(x, y, z);
    j.imageWrapper = new T.Group();
    if(flip) j.imageWrapper.rotation[flip] = Math.PI;
    j.image = new T.Mesh(g || new T.BufferGeometry(), two ? [plain, plain] : plain);
    j.imageWrapper.add(j.image); j.add(j.imageWrapper);
    if(parent) parent.imageWrapper.add(j);
    return j;
  }

  /* ── 各部位的尺寸 ───────────────────────────── */
  const SIZE = {
    f:{ hipZ:3.05, armZ:5.05, thick:1, foot:1.08, headS:1.1,
        torso:[[-1.2,2.7,2.8,4.3],[1.2,2.55,2.45,3.85],[4,2.45,2.3,3.55],[7,2.75,2.65,4.05],[10,2.95,2.95,4.65],[12.4,2.5,2.7,5.0],[14,1.9,2.15,4],[15.2,1.45,1.65,2.35],[16.6,1.2,1.3,1.35]],
        pelvis:[[-5.4,1.5,1.7,2],[-3.8,2.8,3.4,5.1],[-1.6,3.05,3.65,5.55],[.8,2.85,3.15,5.05],[3,2.7,2.7,4.3],[5,2.3,2.3,3.6]] },
    m:{ hipZ:3.0, armZ:6.3, thick:1.14, foot:1.18, headS:1.06,
        torso:[[-1.2,2.8,2.7,4.2],[1.2,2.75,2.55,4.15],[4,2.8,2.6,4.3],[7,3.1,2.9,4.95],[10,3.45,3.2,5.75],[12.6,2.95,3,6.05],[14.2,2.1,2.3,4.3],[15.4,1.6,1.75,2.2],[16.6,1.3,1.45,1.5]],
        pelvis:[[-5.4,1.6,1.7,2],[-3.8,2.8,3.2,4.9],[-1.6,2.95,3.3,5.1],[.8,2.8,2.95,4.6],[3,2.8,2.7,4.3],[5,2.4,2.4,3.7]] }
  };
  const fat = (rows, k)=> rows.map(r=> [r[0], r[1]*k, r[2]*k, r[3]*k, r[4]||0]);

  const HEAD = [[-1.3,1.6,1.3,1.35,1.75],[-.4,2.2,2.2,2.2,1.3],[1,2.95,3.1,3,.65],[2.6,3.4,3.85,3.45,.25],[4.2,3.5,4.15,3.6,.05],[5.8,3.15,3.75,3.3,-.1],[7.1,2.1,2.6,2.3,-.2],[8,.9,1.1,1.1,-.25]];
  function headShape(){
    return shape(HEAD, facial);
  }
  function facial(p){
      if(p[0] > 1){
        /* 小小的鼻子，和眼睛那一帶淡淡的凹陷 */
        p[0] += .62*Math.exp(-Math.pow((p[1]-1.75)/.62,2) - Math.pow(p[2]/.42,2)) + .22*Math.exp(-Math.pow((p[1]-2.7)/.9,2) - Math.pow(p[2]/.4,2));
        p[0] -= .22*Math.exp(-Math.pow((p[1]-3.1)/.6,2) - Math.pow((Math.abs(p[2])-1.35)/.75,2));
      }
      return p;
  }
  /* 臉上某一點有多凸。十字線和表情都靠它貼著臉 */
  function surf(y, z){
    const y0 = HEAD[0][0], y1 = HEAD[HEAD.length-1][0];
    const [f,,wd,c] = smooth(HEAD, y), e = Math.min(1, Math.min(y-y0, y1-y)/((y1-y0)*.12));
    const k = Math.sqrt(Math.max(0, 1-(1-e)*(1-e))), q = Math.max(0, k*k - Math.pow(z/wd,2));
    return facial([c + f*Math.sqrt(q), y, z])[0];
  }
  /* 臉上的十字線：讓人一眼看出頭朝哪邊、有沒有抬頭 */
  function faceLine(head, pts, w, mt){
    const pos = [], idx = [];
    pts.forEach(([y,z],i)=>{
      const n = pts[Math.min(i+1,pts.length-1)], q = pts[Math.max(i-1,0)], L = Math.hypot(n[0]-q[0], n[1]-q[1]);
      const ay = -(n[1]-q[1])/L*w, az = (n[0]-q[0])/L*w, x = surf(y,z) + .05;
      pos.push(x,y+ay,z+az, x,y-ay,z-az);
      if(i) idx.push(i*2-2,i*2-1,i*2, i*2-1,i*2+1,i*2);
    });
    const m = new T.Mesh(geo(pos, idx), mt);
    m.userData.face = true; head.add(m);
  }

  function shoe(k){
    /* 躺著疊一圈圈，再轉成腳尖朝前；鞋底壓平 */
    const g = shape([[-2.3,.9,1.25,1.05,.35],[-1,1.5,1.3,1.3,.15],[.6,1.75,1.3,1.35,.1],[2.4,1.05,1.3,1.6,.15],[4.4,.5,1.2,1.7,.25],[5.9,.25,1,1.25,.4]]);
    const a = g.attributes.position;
    for(let i=0;i<a.count;i++){
      const up = a.getX(i), fw = a.getY(i), z = a.getZ(i);
      a.setXYZ(i, fw*k, Math.min(1.15, -up)*k + .55, z*k);
    }
    g.computeVertexNormals();
    return g;
  }

  /* 左右手各五指。手心朝身體，拇指朝前 */
  function hand(w, s, k){
    const d = s === "l_" ? 1 : -1, list = [];
    const bar = (r,L)=> shape([[-r*.7,r,r,r],[L*.5,r*.95,r*.95,r*.95],[L+r*.6,r*.8,r*.8,r*.8]]);
    [[-.78,2.05,1.75,-7],[-.27,2.2,1.95,-2],[.25,2.15,1.8,3],[.74,1.95,1.45,9]].forEach(([x,y,L,sp])=>{
      const a = joint(w, x*k, y*k, 0, bar(.27*k, L*.5*k)), b = joint(a, 0, L*.5*k, 0, bar(.24*k, L*.5*k));
      a.rotation.z = -sp*Math.PI/180; list.push([a,.9],[b,1.05]);
    });
    const t = joint(w, -.75*k, .55*k, d*.1, bar(.32*k, .95*k)), t2 = joint(t, 0, .95*k, 0, bar(.28*k, .8*k));
    t.rotation.z = .62; list.push([t,.35],[t2,.5]);
    return { set bend(v){ list.forEach(([j,r])=>{ j.rotation.x = d*v*r*Math.PI/180; }); } };
  }

  class Doll extends T.Group {
    constructor(type){
      super();
      const S = SIZE[type] || SIZE.f, k = S.thick;
      const body = this.body = joint(null, 0,0,0), pel = this.pelvis = joint(body, 0,1,0, shape(S.pelvis.map(r=> r.concat(-.6))));
      this.add(body);
      const chest = type === "f" ? (p, c)=>{
        if(c > 0) p[0] += 1.25*Math.exp(-Math.pow((p[1]-9)/1.7,2) - Math.pow((Math.abs(p[2])-2)/1.35,2)); return p; }
        : type === "m" ? (p, c)=>{ if(c > 0) p[0] += .4*Math.exp(-Math.pow((p[1]-10.4)/1.8,2) - Math.pow((Math.abs(p[2])-2.4)/1.7,2)); return p; } : null;
      const tor = this.torso = joint(pel, -.6,4,0, shape(S.torso, chest));
      const neck = this.neck = joint(tor, -.15,15,0, shape(fat([[-1,1.6,1.65,1.8],[1,1.35,1.4,1.45],[3,1.25,1.35,1.35],[5,1.3,1.4,1.4]], k)));
      const head = this.head = joint(neck, .1,3.5,0, headShape());
      head.scale.setScalar(S.headS);
      if(type !== "q"){
        const ink = new T.MeshStandardMaterial({ color:"#8c5a70", roughness:.9, side:2 });
        const seq = (a,b,f)=> Array.from({length:25}, (_,i)=> f(a+(b-a)*i/24));
        faceLine(head.image, seq(-.8,7.3, y=> [y,0]), .05, ink);
        faceLine(head.image, seq(-2.7,2.7, z=> [2.9,z]), .05, ink);
      }
      [["l_",-1],["r_",1]].forEach(([s,d])=>{
        const leg = this[s+"leg"] = joint(pel, -.7,-3,d*S.hipZ,
          limb(fat([[-1.8,2.2,2.5,2.1],[1,2.85,3,2.72],[5,2.75,2.7,2.55],[10,2.1,2.05,1.95],[13.5,1.7,1.6,1.6],[15.6,1.5,1.45,1.45]], k), 1.9*k), "x", true);
        const knee = this[s+"knee"] = joint(leg, 0,15,0,
          limb(fat([[-.9,1.5,1.45,1.45],[1.5,1.55,1.65,1.55],[4.5,1.45,2.15,1.75],[8.5,1.2,1.6,1.35],[12.5,.95,1.05,.95],[14.6,.95,1.05,.95]], k), 1.62*k), "", true);
        this[s+"ankle"] = joint(knee, 0,14,0, shoe(S.foot));
        this[s+"ankle"].image.name = "ShoeShape";
        const arm = this[s+"arm"] = joint(tor, -.1,13.1,d*S.armZ,
          limb(fat([[-1.1,1.25,1.25,1.15],[1.2,1.5,1.5,1.42],[4.5,1.35,1.3,1.25],[8.5,1.12,1.1,1.05],[11.3,1.02,1.02,.98]], k), 1.42*k), "z", true);
        const el = this[s+"elbow"] = joint(arm, 0,11,0,
          limb(fat([[-.8,.95,.95,.9],[1.4,1.1,1.05,1.05],[4.2,1,.98,.98],[8,.78,.74,.72],[10.6,.68,.62,.62]], k), 1.05*k), "", true);
        const w = this[s+"wrist"] = joint(el, 0,10.5,0,
          shape([[-.55,.5,.5,.42],[.6,.85,.85,.48],[1.6,1.05,1.02,.46],[2.7,.95,.92,.34]].map(r=> r.map(v=> v*k*1.05))));
        this[s+"fingers"] = hand(w, s, k*1.05);
      });
    }
  }
  return { THREE:T, faceAt:surf, Male:class extends Doll{ constructor(){ super("m"); } },
           Female:class extends Doll{ constructor(){ super("f"); } },
           Child:class extends Doll{ constructor(){ super("q"); } } };
})();

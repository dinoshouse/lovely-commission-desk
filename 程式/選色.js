/* ============================================================
   選色
   點色塊會打開這個面板：色塊拖拉、色相滑桿、RGB、色碼，改哪一個其他都會跟著變。
   另外放了一個小小的打字視窗 askText，構圖板寫字用。
   ============================================================ */
const COLOR_SETS = [
  ["頭髮", ["#2B2326","#5A3B2E","#8A5A3C","#C98F55","#EBCB8B","#F4EDE4","#B8BCC8","#E58FA8","#7C6BB5","#4F7FBF"]],
  ["眼睛", ["#5B3A26","#A86F2D","#D9A441","#5E9C4A","#3E8F8A","#4E9BD6","#2F4F9E","#7A5BB0","#C04A63","#6E7480"]],
  ["膚色", ["#FFF1E6","#FCE0CC","#F5CBAE","#E6B08C","#C98D66","#A06B48","#75492F","#4C2F20"]]
];
const hexRgb = h=> [1,3,5].map(i=> parseInt(h.slice(i, i+2), 16));
const rgbHex = c=> "#" + c.map(v=> Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2,"0")).join("").toUpperCase();
function rgbHsv([r,g,b]){
  const M = Math.max(r,g,b), m = Math.min(r,g,b), d = M - m;
  let h = !d ? 0 : M === r ? ((g-b)/d + 6) % 6 : M === g ? (b-r)/d + 2 : (r-g)/d + 4;
  return [h*60, M ? d/M : 0, M/255];
}
function hsvRgb([h,s,v]){
  const f = n=>{ const k = (n + h/60) % 6; return 255*(v - v*s*Math.max(0, Math.min(k, 4-k, 1))); };
  return [f(5), f(3), f(1)];
}
/* 打什麼都盡量看得懂：#abc、AABBCC、rgb(1,2,3)、1 2 3。看不懂回 null */
function readColor(t){
  t = String(t).trim();
  let m = t.match(/^#?([0-9a-f]{6})$/i); if(m) return hexRgb("#" + m[1]);
  m = t.match(/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i); if(m && !/^\d{1,3}$/.test(t)) return m.slice(1).map(x=> parseInt(x+x, 16));
  m = t.match(/^(?:rgb\()?\s*(\d{1,3})[\s,，]+(\d{1,3})[\s,，]+(\d{1,3})\s*\)?$/i);
  return m && m.slice(1).every(x=> +x < 256) ? m.slice(1).map(Number) : null;
}

/* 蓋在最上面的小視窗。btns：[字, 主要嗎, 做什麼] */
function openPop(title, body, btns, onClose){
  const s = el("div","scrim pop"), w = el("div","window dialog"), bar = el("div","title-bar"), b = el("div","window-body"), row = el("div","row");
  s.dataset.on = "1"; w.setAttribute("role","dialog"); w.setAttribute("aria-modal","true"); w.setAttribute("aria-label", title);
  const back = document.activeElement;
  const close = ()=>{ s.remove(); document.removeEventListener("keydown", key, true); if(onClose) onClose(); if(back && back.isConnected) back.focus(); };
  const key = e=>{ if(e.key === "Escape"){ e.stopPropagation(); close(); } };
  document.addEventListener("keydown", key, true);
  bar.appendChild(el("div","title-bar-text", title)); b.appendChild(body);
  btns.forEach(([t, main, fn])=>{ const x = el("button", main ? "solid" : "", t); x.onclick = ()=>{ if(fn) fn(); close(); }; row.appendChild(x); });
  b.appendChild(row); w.appendChild(bar); w.appendChild(b); s.appendChild(w);
  s.onpointerdown = e=>{ if(e.target === s) close(); };
  $("#desktop").appendChild(s);
  return close;
}
function askText(title, value, done){
  const n = el("input"); n.type = "text"; n.value = value; n.className = "pop-text"; n.setAttribute("aria-label", title);
  const close = openPop(title, n, [["取消", false, null], ["確定", true, ()=> done(n.value.trim())]]);
  n.onkeydown = e=>{ if(e.key === "Enter" && !e.isComposing){ done(n.value.trim()); close(); } };
  n.focus();
}

/* s＝{h:色碼, n:名稱}。opts.add 是新增，opts.del 是刪除 */
function openColor(s, opts){
  opts = opts || {};
  let rgb = readColor(s.h) || [125,180,236], hsv = rgbHsv(rgb);
  const box = el("div","cp");
  const nameRow = el("label","cp-name"); nameRow.appendChild(el("span", null, "名稱"));
  const nm = el("input"); nm.type = "text"; nm.value = s.n || ""; nm.placeholder = "例如：頭髮"; nameRow.appendChild(nm); box.appendChild(nameRow);

  const sv = el("div","cp-sv"), dot = el("i"); sv.appendChild(dot); box.appendChild(sv);
  const mk = (t, max, cls)=>{
    const r = el("div","cp-row"), g = el("input", cls), v = el("input"); r.appendChild(el("span", null, t));
    g.type = "range"; g.min = 0; g.max = max; g.setAttribute("aria-label", t); r.appendChild(g);
    v.type = "number"; v.min = 0; v.max = max; v.setAttribute("aria-label", t + "數字"); r.appendChild(v);
    box.appendChild(r); return { g:g, v:v };
  };
  const H = mk("色相", 360, "cp-hue"), C = ["R 紅","G 綠","B 藍"].map(t=> mk(t, 255, "cp-c"));
  const hr = el("div","cp-row hex"); hr.appendChild(el("span", null, "色碼"));
  const hx = el("input"); hx.type = "text"; hx.setAttribute("aria-label","色碼"); hx.spellcheck = false; hr.appendChild(hx);
  const now = el("i","cp-now"); hr.appendChild(now);
  const cb = el("button","mini","複製"); cb.onclick = ()=> copyText(rgbHex(rgb), "已複製色碼 " + rgbHex(rgb)); hr.appendChild(cb);
  box.appendChild(hr);

  const paint = from=>{
    const h = rgbHex(rgb), pure = rgbHex(hsvRgb([hsv[0],1,1]));
    sv.style.background = "linear-gradient(transparent,#000),linear-gradient(90deg,#fff," + pure + ")";
    dot.style.left = hsv[1]*100 + "%"; dot.style.top = (1-hsv[2])*100 + "%"; dot.style.background = h;
    const put = (n, v)=>{ if(n !== from) n.value = v; };
    put(H.g, Math.round(hsv[0])); put(H.v, Math.round(hsv[0]));
    C.forEach((c,i)=>{
      put(c.g, Math.round(rgb[i])); put(c.v, Math.round(rgb[i]));
      const a = rgb.slice(), z = rgb.slice(); a[i] = 0; z[i] = 255;
      c.g.style.background = "linear-gradient(90deg," + rgbHex(a) + "," + rgbHex(z) + ")";
    });
    if(from !== hx){ hx.value = h; hx.classList.remove("bad"); }
    now.style.background = h;
  };
  const byRgb = (c, from)=>{ rgb = c; const n = rgbHsv(c); if(!n[1]) n[0] = hsv[0]; hsv = n; paint(from); };
  const byHsv = from=>{ rgb = hsvRgb(hsv); paint(from); };
  const num = (n, max)=> Math.max(0, Math.min(max, Number(n.value) || 0));
  [H.g, H.v].forEach(n=> n.oninput = ()=>{ hsv[0] = num(n, 360); byHsv(n); });
  C.forEach((c,i)=> [c.g, c.v].forEach(n=> n.oninput = ()=>{ const q = rgb.slice(); q[i] = num(n, 255); byRgb(q, n); }));
  hx.oninput = ()=>{ const q = readColor(hx.value); hx.classList.toggle("bad", !q); if(q) byRgb(q, hx); };
  sv.onpointerdown = e=>{
    e.preventDefault(); sv.setPointerCapture(e.pointerId);
    const go = ev=>{ const r = sv.getBoundingClientRect(), k = v=> Math.max(0, Math.min(1, v));
      hsv[1] = k((ev.clientX-r.left)/r.width); hsv[2] = 1 - k((ev.clientY-r.top)/r.height); byHsv(); };
    go(e); sv.onpointermove = go; sv.onpointerup = sv.onpointercancel = ()=>{ sv.onpointermove = null; };
  };
  COLOR_SETS.forEach(([t, list])=>{
    const r = el("div","cp-set"); r.appendChild(el("span", null, t));
    list.forEach(h=>{ const b = el("button"); b.style.setProperty("--c", h); b.title = h; b.setAttribute("aria-label", t + " " + h); b.onclick = ()=> byRgb(hexRgb(h)); r.appendChild(b); });
    box.appendChild(r);
  });
  paint();
  const btns = [["取消", false, null], [opts.add ? "加進去" : "用這個顏色", true, ()=>{ s.h = rgbHex(rgb); s.n = nm.value.trim() || s.n || "顏色"; opts.done(); }]];
  if(opts.del) btns.unshift(["刪掉", false, opts.del]);
  openPop(opts.add ? "加一個顏色" : "選顏色", box, btns);
}

/* ============================================================
   開場動畫
   一隻小貓沿著委託的流程走過去，走到哪裡，那裡的圖示就跳起來。
   顏色和圖示跟著目前的風格。點一下或按任何鍵可以跳過。
   ============================================================ */
const INTRO_STEPS = [["card","放角色"],["plane","寄委託"],["paint","等畫師"],["gift","收到圖"]];
const INTRO_CAT = '<svg viewBox="0 0 96 78" aria-hidden="true"><g class="ic-tail"><path d="M20 46C4 44 4 24 12 18" fill="none" stroke="var(--cat)" stroke-width="7" stroke-linecap="round"/></g>'
  + '<g fill="var(--cat2)"><rect class="ic-l b" x="25" y="52" width="9" height="20" rx="4.500"/><rect class="ic-l a" x="51" y="52" width="9" height="20" rx="4.500"/></g>'
  + '<rect x="16" y="32" width="50" height="29" rx="14.500" fill="var(--cat)"/>'
  + '<g fill="var(--cat)"><rect class="ic-l a" x="18" y="52" width="9" height="21" rx="4.500"/><rect class="ic-l b" x="44" y="52" width="9" height="21" rx="4.500"/></g>'
  + '<g class="ic-head"><path d="M47 24V6l12 8h12l12-8v18c0 14-8 20-18 20S47 38 47 24Z" fill="var(--cat)"/><path d="M51 14v7l5-4ZM79 14v7l-5-4Z" fill="var(--blush)"/><g class="ic-eye" fill="var(--eye)"><circle cx="59" cy="26" r="2.700"/><circle cx="73" cy="26" r="2.700"/></g><path d="M62 31q2 3 4 0q2 3 4 0" fill="none" stroke="var(--eye)" stroke-width="1.800" stroke-linecap="round"/><circle cx="54" cy="31" r="3" fill="var(--blush)"/><circle cx="78" cy="31" r="3" fill="var(--blush)"/></g>'
  + '<g class="ic-mail"><rect x="22" y="17" width="25" height="17" rx="2.500" fill="var(--mail)" stroke="var(--eye)" stroke-width="1.800"/><path d="m23 19 11.500 8L46 19" fill="none" stroke="var(--eye)" stroke-width="1.800"/></g></svg>';

function playIntro(done, first){
  const n = $("#intro"); if(!n){ if(done) done(); return; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ms = calm ? 1600 : first ? 5200 : 3600;            /* 第一次慢一點，讓人讀得完 */
  n.className = "in-" + styleNow() + (calm ? " calm" : ""); n.style.setProperty("--t", ms*.78 + "ms"); n.innerHTML = ""; n.hidden = false;
  const c = el("div","in-box");
  const h = el("div","in-title"); h.appendChild(el("small", null, "即將進入")); h.appendChild(el("b", null, "委託小桌面")); c.appendChild(h);
  const r = el("div","in-road"), k = el("div","in-steps");
  INTRO_STEPS.forEach((s,i)=>{ const d = el("div","in-step"), im = el("img"); im.src = artSrc(s[0]); im.alt = ""; d.style.setProperty("--i", i); d.appendChild(im); d.appendChild(el("span", null, s[1])); k.appendChild(d); });
  const cat = el("div","in-cat"); cat.innerHTML = INTRO_CAT;
  const bar = el("div","in-bar"); bar.appendChild(el("i"));
  r.appendChild(k); r.appendChild(cat); r.appendChild(bar); c.appendChild(r);
  const idea = el("p","in-idea"); idea.appendChild(el("small", null, "冷知識")); idea.appendChild(el("span", null, nextTrivia())); c.appendChild(idea);
  c.appendChild(el("div","in-credit","credit @d1iii.no")); n.appendChild(c); n.appendChild(el("div","in-skip","點一下跳過"));
  let over = false;
  const end = e=>{
    if(over) return; over = true; if(e && e.preventDefault) e.preventDefault();
    clearTimeout(timer); removeEventListener("keydown", end, true); n.onclick = null; n.classList.add("bye");
    setTimeout(()=>{ n.hidden = true; n.innerHTML = ""; if(done) done(); }, calm ? 0 : 320);
  };
  const timer = setTimeout(end, ms);
  n.onclick = end; addEventListener("keydown", end, true);
}
/* 萬一啟動時出錯，也不要讓開場一直蓋住畫面 */
setTimeout(()=>{ const n = document.getElementById("intro"); if(n && !n.firstChild) n.hidden = true; }, 6000);

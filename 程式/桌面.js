/* ============================================================
   桌面
   打開網站第一眼看到的地方：每個功能一個圖示。
   ============================================================ */
function renderHome(){
  const h = $("#home"); h.innerHTML = "";
  const g = el("div","home-icons");
  TABS.forEach(t=>{
    const b = el("button","home-icon"), i = el("span","pic");
    i.innerHTML = iconArt(t.id);
    b.appendChild(i); b.appendChild(el("span","nm", t.zh));
    b.onclick = ()=> goTab(t.id);
    g.appendChild(b);
  });
  h.appendChild(g);
  const ad = proCard(); if(ad) h.appendChild(ad);
}

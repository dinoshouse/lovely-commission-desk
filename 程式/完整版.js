/* ============================================================
   完整版教學的廣告
   桌面右下角一張小卡（可以關掉），點進來是介紹頁。
   開賣後把網址填進 PRO_URL，按鈕就會變成可以按。
   ============================================================ */
const PRO_URL = "";
const PRO_ROWS = [
  ["角色、委託紀錄、記帳、參考圖", "有", "有"],
  ["我要委託、構圖板、五種語言範本", "有", "有"],
  ["四種風格、換桌布、換圖示", "有", "有"],
  ["AI 幫你寫訊息，自己打的中文也一起翻譯", "", "有"],
  ["跟 AI 說一句話，小人自動擺好姿勢", "", "有"],
  ["貼上委託單截圖，自動讀出每一題", "", "有"],
  ["衣櫃：收集衣服和配件的照片", "", "有"],
  ["角色簡報、桌面貼紙、平台備忘", "", "有"]
];
function proBody(){
  const w = el("div","pro scroller"), h = el("div","pro-top");
  const p = el("span","pro-gift"); p.innerHTML = pixArt("gift"); h.appendChild(p);
  const t = el("div"); t.appendChild(el("span","ad-tag","廣告")); t.appendChild(el("h2", null, "完整版教學：做一個自己的委託工具"));
  t.appendChild(el("p", null, "你現在用的是基本版。完整版教學會帶你從零開始，把更多功能的版本做出來，外觀和功能都能照你的喜好改。"));
  h.appendChild(t); w.appendChild(h);

  w.appendChild(el("h3", null, "教學長這樣"));
  const g = el("div","pro-pts");
  [["不用會寫程式","你說中文，Claude 幫你寫"],["每一步都有圖","按哪裡、貼哪一句，都標出來"],["從產品開始講","先看成果，再一步一步做出來"]]
    .forEach(([a,b])=>{ const d = el("div"); d.appendChild(el("b", null, a)); d.appendChild(el("span", null, b)); g.appendChild(d); });
  w.appendChild(g);

  w.appendChild(el("h3", null, "基本版和完整版差在哪"));
  const tb = el("table","pro-tb"), tr0 = el("tr"); ["功能","基本版","完整版"].forEach(x=> tr0.appendChild(el("th", null, x))); tb.appendChild(tr0);
  PRO_ROWS.forEach(r=>{ const tr = el("tr"); r.forEach((x,i)=> tr.appendChild(el("td", i && x ? "yes" : "", i ? (x ? "✓" : "－") : x))); tb.appendChild(tr); });
  w.appendChild(tb);
  w.appendChild(el("div","hint","標 AI 的功能要有自己的 Claude 帳號，而且會把你選的內容交給 Claude 處理。基本版完全沒有這些功能。"));
  if(PRO_URL){ const a = el("a","pro-go","看完整版教學 →"); a.href = PRO_URL; a.target = "_blank"; a.rel = "noopener"; w.appendChild(a); }
  else { const b = el("button","solid pro-go","教學準備中"); b.disabled = true; w.appendChild(b); }
  return w;
}
function proCard(){
  if(DB.settings.adOff) return null;
  const d = el("div","ad-card"), b = el("button","ad-go"), x = el("button","ad-x","✕");
  b.innerHTML = pixArt("gift"); const s = el("span"); s.appendChild(el("small", null, "廣告")); s.appendChild(el("b", null, "想要更多功能？")); s.appendChild(el("span", null, "看完整版教學介紹")); b.appendChild(s);
  b.onclick = ()=> goTab("pro");
  x.title = "不要再顯示"; x.setAttribute("aria-label","關掉廣告"); x.onclick = ()=>{ DB.settings.adOff = true; saveDB(); renderHome(); };
  d.appendChild(b); d.appendChild(x); return d;
}

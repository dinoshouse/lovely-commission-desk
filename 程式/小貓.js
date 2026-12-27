/* ============================================================
   小貓彩蛋
   ① 偷偷把月預算調高　② 這個月超過預算（或超過之後又加一筆）
   小貓會跑出來說一句話。只是說說，不會擋住任何動作，也不會改資料。
   saveDB() 之後等使用者停手才看，才不會打字打到一半就跳出來。
   ============================================================ */
const CAT_RAISE = [
  "喔？上限變高了。這次會遵守的，對吧。",
  "我看到了喔。你把上限調高了。",
  "預算沒有超標，是上限自己長高了。我懂。",
  "上次你也說這是最後一次調。",
  "好，新的上限。這次會遵守的。（盯）"
];
const CAT_OVER = [
  "你真的要委嗎？今天的飼料還有著落嗎？",
  "這個月超標了。罐罐的錢還在吧？",
  "等一下，這筆是從我的零食裡扣的嗎？",
  "真的要委嗎？我可以少吃一點……才怪。",
  "超過了喔。你要跟我一起吃飼料嗎？"
];
const CAT_YES = ["好吧，圖要給我看。","那飼料要記得買喔。","懂，這張不委會後悔。"];
const CAT_NO = ["乖。想要的話明天還是會想要。","好，先放著。罐罐安全了。","我就知道你很理智。"];
let catWas = null, catT = null, catOff = null;
const catLast = {};
/* 每次換一句，不要連續兩次一樣 */
function catPick(list){ let i; do i = Math.floor(Math.random()*list.length); while(list.length > 1 && list[i] === catLast[list[0]]); return catLast[list[0]] = list[i]; }
function catState(){ return { max:Number(DB.settings.monthlyBudget) || 3000, spent:Math.round(monthTotal(thisMonth())), n:(DB.commissions || []).length, month:thisMonth() }; }
/* 換了一整份資料（匯入、教程）就重新記，不要跳出來 */
function catReset(){ clearTimeout(catT); catWas = DB ? catState() : null; }
function catWatch(){
  clearTimeout(catT);
  if(!catWas || tourOff || undoBusy){ if(catWas) catT = setTimeout(catReset, 300); return; }
  catT = setTimeout(()=>{
    if(tourOff) return;
    const a = catWas, b = catState();
    /* 還在打預算或金額，等離開那一格再說 */
    const f = document.activeElement; if(f && f.matches("#stage input[type=number]") && f !== catWatch.seen){ catWatch.seen = f; f.addEventListener("blur", ()=>{ catWatch.seen = null; catWatch(); }, { once:true }); return; }
    if(f && f === catWatch.seen) return;
    if(document.querySelector(".pop,#artwin,#scrim[data-on='1']")){ catT = setTimeout(catWatch, 1500); return; }      /* 有別的視窗開著，晚點再出來 */
    catWas = b;
    if(b.max > a.max) catSay(catPick(CAT_RAISE));
    else if(b.month === a.month && b.spent > b.max && b.spent > a.spent) catSay(catPick(CAT_OVER), true);
  }, 700);
}
function catSay(text, askIt){
  if(catOff) catOff();
  const n = el("div","cat-pop in-" + styleNow()), cat = el("button","cat-face"), box = el("div","cat-box"), p = el("p", null, text);
  cat.innerHTML = INTRO_CAT; cat.setAttribute("aria-label","請小貓回去"); n.setAttribute("role","status");
  const x = el("button","cat-x","✕"); x.setAttribute("aria-label","關掉"); box.appendChild(x);
  box.appendChild(p); let t = 0;
  const close = ()=>{ clearTimeout(t); n.remove(); if(catOff === close) catOff = null; };
  const later = ms=>{ clearTimeout(t); t = setTimeout(close, ms); };
  cat.onclick = x.onclick = close; catOff = close;
  if(askIt){
    const row = el("div","cat-row");
    [["要，我會省飯錢", CAT_YES], ["再想想", CAT_NO]].forEach(([w, list])=>{ const b = el("button","mini", w); b.onclick = ()=>{ p.textContent = catPick(list); row.remove(); later(3500); }; row.appendChild(b); });
    box.appendChild(row);
  }
  n.appendChild(box); n.appendChild(cat); document.body.appendChild(n); later(askIt ? 8000 : 6000);
}

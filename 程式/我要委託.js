/* ============================================================
   我要委託
   類型 → 角色 → 服裝 → 感覺 → 構圖 → 訊息，一步一步選完就有給畫師的訊息。
   選項都先翻好五種語言，不用連網也不用 AI。自己打的字會原樣放進去。
   資料放在 DB.flow，做到一半關掉，下次會從同一步繼續。
   ============================================================ */

/* 想加類型就在這裡加一行：ratio 畫布、shot 取景、max 最多幾個人 */
const FLOW_TYPES = [
  { v:"icon",  d:"大頭或胸上，方形", ratio:"1:1", shot:"bust",  max:2, w:W("프로필 아이콘","アイコン","icon / avatar","头像","頭像") },
  { v:"half",  d:"腰以上",           ratio:"3:4", shot:"waist", max:4, w:W("반신","上半身","half body","半身","半身") },
  { v:"full",  d:"從頭到腳",         ratio:"2:3", shot:"full",  max:4, w:W("전신","全身立ち絵","full body","全身立绘","全身立繪") },
  { v:"duo",   d:"兩個人一起",       ratio:"3:4", shot:"knee",  max:4, min:2, w:W("2인 일러스트","2人のイラスト","two characters together","双人互动","雙人互動") },
  { v:"scene", d:"有背景、有故事",   ratio:"4:3", shot:"full",  max:4, bg:"scene", w:W("배경 포함 일러스트","背景ありの一枚絵","full illustration with background","完整插画","完整插畫") },
  { v:"chibi", d:"小小胖胖的",       ratio:"1:1", shot:"full",  max:4, q:true, w:W("SD 캐릭터","デフォルメ（ちびキャラ）","chibi","Q 版","Q 版") },
  { v:"other", d:"後面自己寫",       ratio:"2:3", shot:"full",  max:4, w:W("기타","その他","other","其他","其他") }
];
const FLOW_MOOD = [
  W("다정한","優しい","gentle","温柔","溫柔"), W("달콤한","甘い","sweet","甜蜜","甜蜜"), W("귀여운","可愛い","cute","可爱","可愛"),
  W("멋있는","かっこいい","cool","帅气","帥氣"), W("차가운","クール","cold","冷淡","冷淡"), W("나른한","気だるい","languid","慵懒","慵懶"),
  W("신비로운","神秘的","mysterious","神秘","神秘"), W("우울한","憂いのある","melancholic","忧郁","憂鬱"),
  W("활기찬","にぎやか","lively","热闹","熱鬧"), W("위험한","危険な","dangerous","危险","危險")
];
const FLOW_BG = [
  { v:"artist", w:W("작가님께 맡길게요","お任せします","up to you","交给老师决定","交給畫師") },
  { v:"none",   w:W("흰색 / 투명","白／透過","white or transparent","白底／透明","白底／透明") },
  { v:"solid",  w:W("단색","単色","solid color","单色","單色") },
  { v:"simple", w:W("간단한 배경","簡単な背景","simple background","简单背景","簡單背景") },
  { v:"scene",  w:W("전체 배경","しっかりした背景","detailed background","完整场景","完整場景") }
];
/* 氣氛分類。內建的用中文當編號，已經有的不要改中文，不然存過的會對不到 */
const MOOD_GROUPS = [
  ["常用", FLOW_MOOD.slice()],
  ["溫暖可愛", [
    W("따뜻한","暖かい","warm","温暖","溫暖"),
    W("포근한","ほっこりした","cozy","温馨","溫馨"),
    W("행복한","幸せそうな","happy","幸福","幸福"),
    W("설레는","ときめく","heart-fluttering","心动","心動"),
    W("수줍은","恥ずかしそうな","shy","害羞","害羞"),
    W("순수한","純真な","innocent","纯真","純真"),
    W("청순한","清楚な","pure and delicate","清纯","清純"),
    W("상큼한","爽やかな","fresh","清爽","清爽"),
    W("애교 있는","甘えた","playfully affectionate","撒娇","撒嬌"),
    W("몽글몽글한","ふわふわした","soft and fluffy","软绵绵","軟綿綿")]],
  ["安靜情緒", [
    W("고요한","静かな","quiet","安静","安靜"),
    W("차분한","落ち着いた","calm","沉稳","沉穩"),
    W("평화로운","穏やかな","peaceful","平静","平靜"),
    W("쓸쓸한","寂しげな","lonely","寂寞","寂寞"),
    W("슬픈","悲しい","sad","悲伤","悲傷"),
    W("아련한","切ない","wistful","惆怅","惆悵"),
    W("그리운","懐かしい","nostalgic","怀念","懷念"),
    W("멍한","ぼんやりした","dazed","发呆","發呆"),
    W("졸린","眠そうな","sleepy","困倦","想睡")]],
  ["帥氣強烈", [
    W("시크한","シックな","chic","时髦冷酷","時髦冷酷"),
    W("우아한","優雅な","elegant","优雅","優雅"),
    W("고급스러운","高級感のある","luxurious","高级感","高級感"),
    W("당당한","堂々とした","confident","自信","自信"),
    W("카리스마 있는","カリスマ性のある","charismatic","有气场","有氣場"),
    W("섹시한","セクシーな","alluring","性感","性感"),
    W("긴장감 있는","緊張感のある","tense","紧张感","緊張感"),
    W("어두운","ダークな","dark","黑暗","黑暗"),
    W("광기 어린","狂気じみた","unhinged","疯狂","瘋狂"),
    W("비장한","悲壮な","solemn and heroic","悲壮","悲壯")]],
  ["夢幻風格", [
    W("몽환적인","幻想的な","dreamy","梦幻","夢幻"),
    W("동화 같은","童話のような","fairytale-like","童话感","童話感"),
    W("성스러운","神聖な","sacred","神圣","神聖"),
    W("레트로","レトロ","retro","复古","復古"),
    W("빈티지","ヴィンテージ","vintage","古典怀旧","古典懷舊"),
    W("고딕","ゴシック","gothic","哥特","哥德"),
    W("동양풍","東洋風","traditional East Asian","古风","古風"),
    W("사이버펑크","サイバーパンク","cyberpunk","赛博朋克","賽博龐克"),
    W("청량한","清涼感のある","cool and refreshing","清凉感","清涼感")]],
  ["有趣日常", [
    W("신나는","わくわくする","excited","兴奋","興奮"),
    W("장난스러운","いたずらっぽい","mischievous","调皮","調皮"),
    W("웃긴","面白い","funny","搞笑","搞笑"),
    W("엉뚱한","天然な","quirky","呆萌","天然呆"),
    W("발랄한","元気いっぱいの","cheerful","开朗","開朗"),
    W("편안한","リラックスした","relaxed","放松","放鬆"),
    W("일상적인","日常的な","everyday","日常感","日常感")]]
];
MOOD_GROUPS.slice(1).forEach(g=> FLOW_MOOD.push(...g[1]));
const BG_GROUPS = [
  ["常用", FLOW_BG.slice()],
  ["簡單", [
    { v:"grad", w:W("그라데이션","グラデーション","gradient","渐变","漸層") },
    { v:"pattern", w:W("패턴","パターン柄","pattern","图案花纹","圖案花紋") },
    { v:"dots", w:W("물방울무늬","水玉模様","polka dots","波点","點點") },
    { v:"check", w:W("체크무늬","チェック柄","checkered","格子","格子") },
    { v:"shapes", w:W("도형 장식","図形の装飾","geometric shapes","几何图形","幾何圖形") },
    { v:"frame", w:W("장식 프레임","飾り枠","decorative frame","装饰边框","裝飾框") },
    { v:"sparkle", w:W("반짝이는 효과","キラキラの効果","sparkles","闪亮效果","閃亮效果") },
    { v:"petal", w:W("흩날리는 꽃잎","舞い散る花びら","falling petals","飘落的花瓣","飄落的花瓣") }]],
  ["室內", [
    { v:"room", w:W("방","部屋","bedroom","房间","房間") },
    { v:"bed", w:W("침대 위","ベッドの上","on a bed","床上","床上") },
    { v:"living", w:W("거실","リビング","living room","客厅","客廳") },
    { v:"kitchen", w:W("주방","キッチン","kitchen","厨房","廚房") },
    { v:"window", w:W("창가","窓辺","by the window","窗边","窗邊") },
    { v:"cafe", w:W("카페","カフェ","café","咖啡厅","咖啡廳") },
    { v:"class", w:W("교실","教室","classroom","教室","教室") },
    { v:"library", w:W("도서관","図書館","library","图书馆","圖書館") },
    { v:"shop", w:W("가게","お店","shop","店里","店裡") },
    { v:"studio", w:W("작업실","アトリエ","art studio","画室","畫室") },
    { v:"stage", w:W("무대","ステージ","stage","舞台","舞台") },
    { v:"palace", w:W("궁전","宮殿","palace","宫殿","宮殿") },
    { v:"church", w:W("교회","教会","church","教堂","教堂") }]],
  ["戶外自然", [
    { v:"sea", w:W("바닷가","海辺","seaside","海边","海邊") },
    { v:"under", w:W("바닷속","海の中","underwater","海底","海底") },
    { v:"flower", w:W("꽃밭","花畑","flower field","花田","花田") },
    { v:"grass", w:W("풀밭","草原","grassy field","草地","草地") },
    { v:"forest", w:W("숲","森","forest","森林","森林") },
    { v:"garden", w:W("정원","庭園","garden","花园","花園") },
    { v:"lake", w:W("호숫가","湖畔","lakeside","湖边","湖邊") },
    { v:"mount", w:W("산","山","mountains","山上","山上") },
    { v:"park", w:W("공원","公園","park","公园","公園") }]],
  ["街道城市", [
    { v:"street", w:W("거리","街中","street","街道","街道") },
    { v:"alley", w:W("골목길","路地裏","alley","小巷","小巷") },
    { v:"city", w:W("도시 야경","都会の夜景","city night view","城市夜景","城市夜景") },
    { v:"roof", w:W("옥상","屋上","rooftop","屋顶","屋頂") },
    { v:"station", w:W("기차역","駅","train station","车站","車站") },
    { v:"train", w:W("전철 안","電車の中","inside a train","电车里","電車裡") },
    { v:"fair", w:W("놀이공원","遊園地","amusement park","游乐园","遊樂園") },
    { v:"trad", w:W("전통 가옥","伝統的な建物","traditional buildings","古风建筑","古風建築") }]],
  ["天空天氣", [
    { v:"sky", w:W("푸른 하늘","青空","blue sky","蓝天","藍天") },
    { v:"sunset", w:W("노을","夕焼け","sunset","夕阳","夕陽") },
    { v:"stars", w:W("밤하늘과 별","星空","starry sky","星空","星空") },
    { v:"moon", w:W("달밤","月夜","moonlit night","月夜","月夜") },
    { v:"rain", w:W("비 오는 날","雨の日","rainy day","雨天","雨天") },
    { v:"snow", w:W("눈 오는 날","雪の日","snowy day","下雪天","下雪天") },
    { v:"cloud", w:W("구름 위","雲の上","above the clouds","云上","雲上") },
    { v:"space", w:W("우주","宇宙","outer space","宇宙","宇宙") }]],
  ["季節節日", [
    { v:"spring", w:W("벚꽃","桜","cherry blossoms","樱花","櫻花") },
    { v:"summer", w:W("여름 축제와 불꽃놀이","夏祭りと花火","summer festival with fireworks","夏日祭典和烟花","夏日祭典和煙火") },
    { v:"autumn", w:W("단풍","紅葉","autumn leaves","红叶","紅葉") },
    { v:"xmas", w:W("크리스마스","クリスマス","Christmas","圣诞节","聖誕節") },
    { v:"hallow", w:W("할로윈","ハロウィン","Halloween","万圣节","萬聖節") },
    { v:"newyear", w:W("설날","お正月","New Year","新年","新年") },
    { v:"valen", w:W("밸런타인데이","バレンタイン","Valentine's Day","情人节","情人節") },
    { v:"birth", w:W("생일 파티","誕生日パーティー","birthday party","生日派对","生日派對") },
    { v:"wedding", w:W("결혼식","結婚式","wedding","婚礼","婚禮") }]]
];
BG_GROUPS.slice(1).forEach(g=> FLOW_BG.push(...g[1]));
/* 自己新增的氣氛、背景，存在 DB.flowOwn.mood / .bg：{ id, w:{ko,ja,en,cn,tw} }。
   選起來時記的是 id；內建的氣氛記中文、背景記 v，舊存檔才讀得到 */
const ownList = k=> (DB.flowOwn||{})[k] || [];
const ownWord = o=>{ const r = {}; LANGS.forEach(l=>{ r[l.v] = o.w[l.v] || o.w.tw || LANGS.map(x=> o.w[x.v]).find(Boolean) || ""; }); return r; };
const moodOf = k=>{ const o = ownList("mood").find(x=> x.id === k); return o ? ownWord(o) : FLOW_MOOD.find(m=> m.tw === k); };
const bgOf = k=>{ const o = ownList("bg").find(x=> x.id === k); return o ? ownWord(o) : (FLOW_BG.find(b=> b.v === k)||{}).w; };
/* 選了、但沒寫這個語言的，會先放中文，要提醒 */
const ownMiss = ()=> ownList("mood").filter(o=> FL().mood.includes(o.id)).concat(ownList("bg").filter(o=> o.id === FL().bg)).filter(o=> !o.w[lang().v]).map(o=> "「" + ownWord(o).tw + "」還沒寫" + lang().t + "，先放中文");
function editOwn(k, o){
  const what = k === "mood" ? "氣氛" : "背景", box = el("div","blk-ed"), n = {};
  [LANGS.find(l=> l.v === "tw"), ...LANGS.filter(l=> l.v !== "tw")].forEach(l=>{
    const r = el("label","own-row"); r.appendChild(el("span", null, l.v === "tw" ? "中文" : l.t)); const i = n[l.v] = el("input"); i.type = "text"; i.value = o ? o.w[l.v] || "" : "";
    i.placeholder = l.v === "tw" ? (k === "mood" ? "例如：安靜的" : "例如：海邊") : l === lang() ? "這次的畫師看這個" : "用不到可以空著"; r.appendChild(i); box.appendChild(r); });
  box.appendChild(el("div","hint","不會自動翻譯。那個語言沒寫，就會先放中文並提醒你。"));
  const btns = [["取消", false, null]];
  if(o) btns.push(["刪除", false, ()=> ask("刪除" + what, "要刪掉「" + ownWord(o).tw + "」嗎？", "五種語言都會一起刪掉。按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。", ()=>{
    const a = ownList(k); a.splice(a.indexOf(o), 1); const f = FL(); f.mood = f.mood.filter(x=> x !== o.id); if(f.bg === o.id) f.bg = ""; saveDB(); flowRedraw(); toast("已刪除"); })]);
  btns.push(["存起來", true, ()=>{
    const w = {}; LANGS.forEach(l=>{ const v = n[l.v].value.trim(); if(v) w[l.v] = v; });
    if(!Object.keys(w).length) return toast("沒有寫內容，所以沒有存", true);
    if(o) o.w = w; else { const x = { id:"own_" + Date.now().toString(36), w }, f = FL(); DB.flowOwn = DB.flowOwn || {}; (DB.flowOwn[k] = DB.flowOwn[k] || []).push(x); if(k === "mood") f.mood.push(x.id); else f.bg = x.id; }
    saveDB(); flowRedraw(); toast(o ? "改好了" : "新增好了，已經選起來"); }]);
  openPop((o ? "改" : "新增") + what, box, btns); n.tw.focus();
}
/* 重畫，但不要跳回最上面 */
function flowRedraw(){ const m = document.querySelector(".flow-main"), y = m ? m.scrollTop : 0; renderStage(); const n = document.querySelector(".flow-main"); if(n) n.scrollTop = y; }
const FLOW_CUR = [ {v:"KRW",t:"韓元"}, {v:"JPY",t:"日圓"}, {v:"USD",t:"美金"}, {v:"CNY",t:"人民幣"}, {v:"TWD",t:"台幣"} ];
const CUR_W = {
  KRW:W("원","ウォン"," KRW","韩元","韓元"), JPY:W("엔","円"," JPY","日元","日圓"), USD:W("달러","ドル"," USD","美元","美金"),
  CNY:W("위안","人民元"," CNY","元人民币","人民幣"), TWD:W("대만 달러","台湾ドル"," TWD","新台币","台幣")
};
const FLOW_STEPS = ["類型","角色","服裝","感覺","構圖","訊息"];

function FL(){
  const f = DB.flow = DB.flow || {};
  f.step = f.step || 0; f.chars = f.chars || []; f.wear = f.wear || {}; f.mood = f.mood || []; f.kind = f.kind || "apply";
  return f;
}
const flowType  = ()=> FLOW_TYPES.find(t=> t.v === FL().type);
const flowChars = ()=> FL().chars.map(id=> DB.characters.find(c=> c.id === id)).filter(Boolean);
const flowBoardNow = ()=> boardsAll().find(x=> x.id === FL().boardId);

/* 還缺什麼才能往下走。沒缺就回空字串 */
function flowMissing(step){
  const t = flowType(), n = flowChars().length;
  if(step === 0 && !t) return "先選一種類型";
  if(step === 1 && !n) return "先選一個角色";
  if(step === 1 && t && n < (t.min||1)) return "雙人互動要選兩個角色";
  return "";
}
function flowGo(to){
  const f = FL();
  for(let i = 0; i < to; i++){ const m = flowMissing(i); if(m){ f.step = i; saveDB(); renderStage(); toast(m, true); return; } }
  if(to === 4) flowBoard();
  f.step = to; f.top = 0; saveDB(); renderStage();
}

/* ── 組成訊息 ───────────────────────────────────── */
/* 這次穿什麼：回傳 {w:各語言, raw:是不是沒有翻譯的原文} */
function flowWear(c){
  const w = FL().wear[c.id] || {}, l = lang().v;
  if(w.v === "free") return { w:W("작가님께 맡길게요","お任せします","up to you","交给老师设计","交給畫師設計") };
  if(w.v === "own") return (w.own||"").trim() ? { w:w.own.trim(), raw:true } : null;
  const o = (c.outfits||[]).find(x=> "o:" + x.id === w.v);
  if(!o) return null;
  const r = {}; LANGS.forEach(x=>{ r[x.v] = fitOf(o, x.v); });
  r.tw = [o.name, o.zh].filter(Boolean).join("：");
  const miss = l !== "tw" && !r[l]; if(miss) r[l] = r.tw;
  return { w:r, raw:miss };
}
/* 氣氛、背景、預算、日期。訊息和委託需求圖都用這一份 */
function flowFacts(){
  const f = FL(), o = [];
  if(f.mood.length) o.push([W("분위기","雰囲気","Mood","氛围","氣氛"), listW(f.mood.map(moodOf).filter(Boolean))]);
  const fb = !f.skipBoard && flowBoardNow(), ff = fb && faceFact(fb, flowChars()); if(ff) o.push(ff);
  const bg = bgOf(f.bg); if(bg) o.push([W("배경","背景","Background","背景","背景"), bg]);
  if(Number(f.budget)){ const m = {}, u = CUR_W[f.cur || lang().cur]; LANGS.forEach(l=>{ m[l.v] = money(f.budget) + u[l.v]; }); o.push([W("예산","ご予算","Budget","预算","預算"), m]); }
  if(f.due) o.push([DUE_W, f.due.replace(/-/g, "/")]);
  return o;
}
function flowLines(){
  const f = FL(), t = flowType(), cs = flowChars(), raw = [];
  const o = [HELLO];
  o.push(f.kind === "dm" ? TEMPLATES.find(x=> x.id === "ask").build({}, null, {})[1] : TEMPLATES[0].build({}, null, {})[1], "");
  o.push(pairW(TYPE_W, t.w));
  o.push(...whoLine(cs));
  cs.forEach(c=>{
    const w = flowWear(c); if(!w) return;
    if(w.raw) raw.push(c.name + "的服裝");
    const who = whoW(c, cs), lab = W("의상","衣装","Outfit","服装","服裝"), lb = {};
    LANGS.forEach(x=>{ lb[x.v] = lab[x.v] + (cs.length > 1 ? (x.v === "ko" || x.v === "en" ? " (" + who[x.v] + ")" : "（" + who[x.v] + "）") : ""); });
    o.push(pairW(lb, w.w)); o.push(...fitLines(c));
  });
  flowFacts().forEach(([a,b])=> o.push(pairW(a, b))); raw.push(...ownMiss());
  o.push("", f.skipBoard || !flowBoardNow()
    ? W("구도와 포즈는 작가님께 맡길게요.","構図とポーズはお任せいたします。","I'll leave the composition and pose up to you.","构图和姿势交给老师决定。","構圖和姿勢交給畫師決定。")
    : W("첨부한 구도 이미지의 위치와 포즈를 참고해 주세요.","添付した構図の画像の位置とポーズを参考にしていただけますと幸いです。","Please refer to the attached layout image for the placement and pose.","请参考附上的构图图片里的位置和姿势。","請參考附上的構圖圖片裡的位置和姿勢。"));
  if(f.sheet) o.push(W("캐릭터 참고 이미지와 신청 내용은 첨부한 이미지에 정리해 두었어요.","キャラクターの参考画像とご依頼内容は、添付の画像にまとめました。","I've put the character references and request details together in the attached image.","角色参考图和委托内容都整理在附上的图片里了。","角色參考圖和委託內容都整理在附上的圖片裡了。"));
  if(f.kind !== "dm"){
    o.push(...descLines(cs));
    cs.forEach(c=>{ if(!descOf(c, lang().v)) raw.push(c.name + "的" + lang().t + "設定還沒填，沒有放進訊息"); });
  }
  if((f.more||"").trim()){ o.push("", f.more.trim()); if(lang().v !== "tw") raw.push("你另外寫的那段"); }
  if(f.kind === "dm") o.push("", ASK_W);
  o.push("", TEMPLATES[0].build({}, null, {}).pop());
  return { lines:o, raw:raw };
}
const flowMsg = ()=> finishMsg(flowLines().lines);

/* ── 構圖：照前面選的開一塊板子 ───────────────────── */
function flowBoard(){
  const f = FL(), t = flowType(), cs = flowChars();
  let b = flowBoardNow();
  if(!b){ newBoardSilent(); b = boardsAll()[0]; f.boardId = b.id; f.put = []; f.boardType = ""; }
  DB.boardId = b.id;
  b.name = t.w.tw + "｜" + cs.map(c=> c.name).join("、");
  dollsOf(b);
  /* 換過類型才改畫布，不然會蓋掉在構圖板裡調好的 */
  if(f.boardType !== t.v){ b.ratio = t.ratio; b.shot = t.shot; }
  /* 角色有增減就跟著增減，自己另外放的人不動 */
  b.figures = b.figures.filter(x=> !f.put.includes(x.id) || f.chars.includes(x.charId));
  cs.forEach(c=>{ if(!b.figures.some(x=> x.charId === c.id)) f.put.push(c2PutFigure(b, c).id); });
  if(f.boardType !== t.v){
    const was = FLOW_TYPES.find(x=> x.v === f.boardType);
    if(t.q || (was && was.q)) b.figures.forEach(x=>{
      if(t.q){ if(x.type !== "q"){ x.sex = x.type; x.type = "q"; x.pose = dollPose("站直","q"); } }
      else if(x.type === "q"){ x.type = x.sex || "f"; x.pose = dollPose("站直", x.type); }
    });
    if(b.figures.length > 1){                 /* 照新的取景重新排開 */
      const w = c2VisW(b)*.8/b.figures.length;
      b.figures.forEach((x,i)=>{ x.x = (i - (b.figures.length-1)/2) * w; });
    }
    f.boardType = t.v;
  }
  if(!b.figures.some(x=> x.id === _c2sel)) _c2sel = b.figures[0] ? b.figures[0].id : "";
  f.skipBoard = false;
}

/* ── 畫面 ───────────────────────────────────────── */
/* 類型的小圖：畫布比例＋看得到多少身體 */
function flowPic(t){
  const r = RATIOS.find(x=> x.v === t.ratio), H = 60, W = Math.round(H*r.w/r.h), id = "fp" + t.v;
  const man = (x, y, k, q)=> '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">'
    + (q ? '<circle cx="0" cy="12" r="12"/><rect x="-7" y="23" width="14" height="13" rx="6"/><rect x="-6" y="33" width="5" height="9" rx="2.5"/><rect x="1" y="33" width="5" height="9" rx="2.5"/>'
         : '<circle cx="0" cy="6" r="5.5"/><rect x="-7" y="13" width="14" height="19" rx="5"/><rect x="-6" y="29" width="5" height="21" rx="2.5"/><rect x="1" y="29" width="5" height="21" rx="2.5"/>') + '</g>';
  const m = { icon:man(W/2,8,2.4), half:man(W/2,6,1.75), full:man(W/2,5,1), duo:man(W*.32,10,1.2)+man(W*.68,6,1.2),
    scene:'<path d="M0 46 L20 26 L34 40 L52 20 L80 46 V60 H0Z" opacity=".3"/>' + man(W*.4,16,.8), chibi:man(W/2,8,1.05,true),
    other:'<text x="' + W/2 + '" y="38" text-anchor="middle" font-size="24" font-weight="700">?</text>' }[t.v];
  return '<svg class="flow-pic" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><clipPath id="' + id + '"><rect width="' + W + '" height="' + H + '"/></clipPath>'
    + '<rect width="' + W + '" height="' + H + '" class="fr"/><g clip-path="url(#' + id + ')">' + m + '</g></svg>';
}
function flowCard(on, fill, name, desc, fn){
  const b = el("button","flow-card" + (on ? " on" : "")); b.setAttribute("aria-pressed", on ? "true" : "false");
  if(fill) b.appendChild(fill);
  b.appendChild(el("b", null, name));
  if(desc) b.appendChild(el("small", null, desc));
  b.onclick = fn; return b;
}
/* 一類一排，點標題打開或收起。收起來時標題旁邊會寫選了什麼 */
const flowOpen = { "mood常用":true, "bg常用":true };
function flowFolds(host, own, groups, isOn, fn){
  const box = el("div","flow-folds"), mine = ownList(own);
  const chip = (v, t)=>{ const b = el("button","flow-chip" + (isOn(v) ? " on" : ""), t); b.setAttribute("aria-pressed", isOn(v) ? "true" : "false"); b.onclick = ()=>{ fn(v); saveDB(); flowRedraw(); }; return b; };
  groups.concat([["自己加的", mine.map(o=> [o.id, ownWord(o).tw]), true]]).forEach(([name, list, self])=>{
    const key = own + name, fold = el("div","flow-fold"), h = el("button","flow-fh"), g = el("div","flow-chips"), sum = el("span","sum"), mark = el("i");
    const picked = list.filter(([v])=> isOn(v)).map(x=> x[1]);
    const show = ()=>{ const on = !!flowOpen[key]; g.hidden = !on; h.setAttribute("aria-expanded", on ? "true" : "false"); mark.textContent = on ? "▾" : "▸"; sum.textContent = picked.length ? "已選：" + picked.join("、") : list.length ? list.length + " 個" : "還沒有"; sum.className = "sum" + (picked.length ? " on" : ""); };
    h.appendChild(mark); h.appendChild(el("b", null, name)); h.appendChild(sum); h.onclick = ()=>{ flowOpen[key] = !flowOpen[key]; show(); };
    list.forEach(([v,t])=>{
      if(!self){ g.appendChild(chip(v,t)); return; }
      const o = mine.find(x=> x.id === v), s = el("span","flow-own"), e = el("button","mini","改"); e.setAttribute("aria-label","改「" + t + "」"); e.onclick = ()=> editOwn(own, o); s.appendChild(chip(v,t)); s.appendChild(e); g.appendChild(s);
    });
    if(self){ const add = el("button","flow-chip add","＋ 新增"); add.setAttribute("aria-label", own === "mood" ? "新增氣氛" : "新增背景"); add.onclick = ()=>{ flowOpen[key] = true; editOwn(own, null); }; g.appendChild(add); }
    show(); fold.appendChild(h); fold.appendChild(g); box.appendChild(fold);
  });
  host.appendChild(box);
}

function flowBody(){
  const f = FL(), wrap = el("div","flow");
  const bar = el("div","flow-bar");
  FLOW_STEPS.forEach((t,i)=>{
    const b = el("button","flow-dot" + (i === f.step ? " on" : i < f.step ? " done" : ""));
    b.appendChild(el("i", null, i < f.step ? "✓" : String(i+1))); b.appendChild(el("span", null, t));
    if(i === f.step) b.setAttribute("aria-current","step");
    b.onclick = ()=> flowGo(i);
    bar.appendChild(b);
  });
  wrap.appendChild(bar);

  const main = el("div","flow-main s" + f.step + (f.step < 4 ? " scroller" : ""));
  [flowS0, flowS1, flowS2, flowS3, flowS4, flowS5][f.step](main, f);
  const has = [0, f.chars.length, Object.values(f.wear).some(Boolean), f.mood.length || f.bg || f.budget || f.due || f.more][f.step];
  if(has) main.appendChild(wipeBtn("清空這一步", ()=>{
    if(f.step === 1) f.chars = []; if(f.step === 2) f.wear = {};
    if(f.step === 3){ f.mood = []; f.bg = f.budget = f.due = f.more = ""; } }));
  wrap.appendChild(main);

  const ft = el("div","flow-foot");
  if(f.step){ const p = el("button","mini","← 上一步"); p.onclick = ()=> flowGo(f.step - 1); ft.appendChild(p); }
  if(f.type){ const r = el("button","mini flow-new","重新開始"); r.onclick = flowReset; ft.appendChild(r); }
  ft.appendChild(el("div","gap"));
  if(f.step === 4){ const s = el("button","mini","交給畫師，不排"); s.onclick = ()=>{ f.skipBoard = true; f.step = 5; saveDB(); renderStage(); }; ft.appendChild(s); }
  if(f.step < 5){
    const n = el("button","solid flow-next","下一步 →"); n.disabled = !!flowMissing(f.step); n.title = flowMissing(f.step);
    n.onclick = ()=>{ if(f.step === 4) f.skipBoard = false; flowGo(f.step + 1); }; ft.appendChild(n);
  }else{
    const j = (DB.commissions||[]).find(x=> x.id === f.jobId);
    const k = el("button","solid flow-next", j ? "✓ 已記錄，去看" : "存到委託紀錄");
    k.onclick = ()=>{ const id = j ? j.id : flowToLedger(); openRecord(id); }; ft.appendChild(k);
  }
  wrap.appendChild(ft);
  return wrap;
}
function flowReset(){
  ask("重新開始","要從第一步重來嗎？","會清掉這次選的東西。排好的構圖會留在構圖板，存好的紀錄也不會動。按錯了可以馬上按「↶ 復原」，關掉網頁後就救不回來。", ()=>{ DB.flow = null; saveDB(); renderStage(); });
}

function flowS0(m, f){
  m.appendChild(el("h3", null, "想委託哪一種？"));
  const g = el("div","flow-grid");
  FLOW_TYPES.forEach(t=>{
    const p = el("span","flow-art"); p.innerHTML = flowPic(t);
    g.appendChild(flowCard(f.type === t.v, p, t.w.tw, t.d, ()=>{ f.type = t.v; if(t.bg && !f.bg) f.bg = t.bg; flowGo(1); }));
  });
  m.appendChild(g);
}
function flowS1(m, f){
  const t = flowType(), max = t ? t.max : 4;
  m.appendChild(el("h3", null, t && t.min ? "選兩個角色" : "要畫誰？"));
  m.appendChild(el("div","hint","可以選好幾個，再點一次取消。要加角色請到「我的角色」。"));
  const g = el("div","flow-grid who");
  DB.characters.forEach(c=>{
    const a = charPortrait(c), p = el("span","flow-face");
    if(a){ const im = el("img"); im.src = a.src; im.alt = ""; p.appendChild(im); }
    else { p.style.background = c.color || "#3F7FD0"; p.textContent = (c.name||"?").slice(0,1); }
    g.appendChild(flowCard(f.chars.includes(c.id), p, c.name, "", ()=>{
      const i = f.chars.indexOf(c.id);
      if(i >= 0) f.chars.splice(i,1);
      else if(flowChars().length >= max){ toast("這種最多選 " + max + " 個", true); return; }
      else f.chars.push(c.id);
      saveDB(); renderStage(); }));
  });
  m.appendChild(g);
}
function flowS2(m, f){
  m.appendChild(el("h3", null, "穿什麼？"));
  m.appendChild(el("div","hint","沒選就照角色設定。這裡的選項來自「我的角色 → 服裝」，圖片和圖源也在那裡放。"));
  flowChars().forEach(c=>{
    m.appendChild(el("div","flow-name", c.name));
    const w = f.wear[c.id] = f.wear[c.id] || { v:"" };
    const set = v=>{ w.v = w.v === v ? "" : v; saveDB(); renderStage(); if(w.v === "own"){ const n = document.getElementById("own_" + c.id); if(n) n.focus(); } };
    const g = el("div","flow-grid wear");
    (c.outfits||[]).filter(o=> o.name || o.zh || fitPics(o).length).forEach(o=>{ const p = fitPics(o)[0]; let im = null; if(p){ im = el("img","flow-fit"); im.src = p.src; im.alt = ""; }
      g.appendChild(flowCard(w.v === "o:" + o.id, im, o.name || "服裝", o.zh, ()=> set("o:" + o.id))); });
    g.appendChild(flowCard(w.v === "own", null, "自己寫", "這次想穿別的", ()=> set("own")));
    g.appendChild(flowCard(w.v === "free", null, "交給畫師", "讓畫師設計", ()=> set("free")));
    m.appendChild(g);
    if(w.v === "own"){ const n = inp(w.own, v=>{ w.own = v; }, { multi:true, rows:2, placeholder:"用" + lang().t + "寫，會原樣放進訊息" }); n.id = "own_" + c.id; m.appendChild(n); }
    const go = el("button","mini fit-go","＋ 幫" + c.name + "加服裝和圖"); go.onclick = ()=>{ ci = DB.characters.indexOf(c); leaf = "fit"; goTab("chars"); }; m.appendChild(go);
  });
}
function flowS3(m, f){
  m.appendChild(el("h3", null, "想要什麼感覺？"));
  m.appendChild(el("div","hint","都可以不選。"));
  const sec = t=> m.appendChild(el("div","flow-name", t));
  sec("氣氛");
  flowFolds(m, "mood", MOOD_GROUPS.map(([n,l])=> [n, l.map(x=> [x.tw, x.tw])]), t=> f.mood.includes(t), t=>{ const i = f.mood.indexOf(t); if(i >= 0) f.mood.splice(i,1); else f.mood.push(t); });
  sec("背景");
  flowFolds(m, "bg", BG_GROUPS.map(([n,l])=> [n, l.map(x=> [x.v, x.w.tw])]), t=> f.bg === t, t=>{ f.bg = f.bg === t ? "" : t; });
  const two = el("div","flow-two");
  const a = el("label"); a.appendChild(el("span","flow-name","預算"));
  const br = el("span","flow-money"); br.appendChild(inp(f.budget, v=>{ f.budget = v; f.cur = f.cur || lang().cur; }, { type:"number", placeholder:"可以不填" }));
  br.appendChild(sel(f.cur || lang().cur, FLOW_CUR, v=>{ f.cur = v; })); a.appendChild(br); two.appendChild(a);
  const d = el("label"); d.appendChild(el("span","flow-name","希望什麼時候好")); d.appendChild(inp(f.due, v=>{ f.due = v; }, { type:"date" })); two.appendChild(d);
  m.appendChild(two);
  sec("還想跟畫師說什麼");
  m.appendChild(inp(f.more, v=>{ f.more = v; }, { multi:true, rows:3, placeholder:"會原樣放進訊息，沒有可以空著" }));
}
function flowS4(m, f){
  if(!flowBoardNow()) flowBoard();
  DB.boardId = f.boardId;
  m.appendChild(c2Body());
}
function flowS5(m, f){
  const g = el("div","msg flow-msg"), left = el("div","msg-form scroller");
  const pv = el("button","solid flow-pv","預覽委託需求"); pv.onclick = ()=> openSheet("req"); left.appendChild(pv);
  left.appendChild(el("div","hint","把角色參考圖、設定、構圖排成一張圖，看過再存、再傳。"));
  left.appendChild(el("div","eyebrow","畫師用哪種語言")); langPicker(left); left.appendChild(whoToggle(renderStage));
  left.appendChild(el("div","eyebrow","要寫哪一種"));
  const kinds = el("div","tpl-list");
  [["apply","委託申請"],["dm","先問檔期和價錢"]].forEach(([v,t])=>{
    const b = el("button","tpl" + (f.kind === v ? " on" : ""), t); b.onclick = ()=>{ f.kind = v; saveDB(); renderStage(); }; kinds.appendChild(b); });
  left.appendChild(kinds);
  left.appendChild(othersBox(renderStage, ()=>{}));
  const cp = cpBox(); if(cp) left.appendChild(cp);
  left.appendChild(el("div","eyebrow","固定段落")); left.appendChild(fixedToggles(()=> paintOut(flowMsg())));
  const b = flowBoardNow();
  if(b && !f.skipBoard){ const dl = el("button","mini flow-save","↓ 存構圖圖片，傳給畫師"); dl.onclick = ()=> c2Export(b); left.appendChild(dl); }
  const raw = flowLines().raw;
  if(raw.length){
    const w = el("div","form-warn"); w.appendChild(el("b", null, "送出前看一下"));
    raw.forEach(t=> w.appendChild(el("div", null, t)));
    if(lang().v !== "tw") w.appendChild(el("div", null, "你自己打的字不會自動翻譯，要換成" + lang().t + "請先用翻譯工具。"));
    left.appendChild(w);
  }
  g.appendChild(left);
  g.appendChild(splitter("msg", { def:Math.min(270, Math.round(innerWidth*.32)), min:200, max:520 }));
  outPanels(g, flowMsg(), f.out = f.out || {}, f.kind + "|" + lang().v, flowCheck);
  m.appendChild(g);
}

/* 複製之後的清單：寫了什麼、還缺什麼 */
function flowCheck(){
  const f = FL(), cs = flowChars(), o = { has:["委託類型"], miss:[], send:[], warn:flowLines().raw.filter(t=> !/設定還沒填/.test(t)) }, put = (ok, t, s)=> ok ? o.has.push(t) : o.miss.push([t, ()=> flowGo(s)]);
  put(cs.length, "角色", 1);
  cs.forEach(c=> put(!!flowWear(c), (cs.length > 1 ? c.name + "的" : "") + "服裝", 2));
  put(f.mood.length, "氣氛", 3); put(!!bgOf(f.bg), "背景", 3); put(Number(f.budget) > 0, "預算", 3); put(!!f.due, "希望完成日", 3);
  o.has.push(f.skipBoard || !flowBoardNow() ? "構圖交給畫師" : "請對方看構圖圖片");
  if(f.kind !== "dm") cs.forEach(c=>{ if(descOf(c, lang().v)) o.has.push(c.name + "的設定"); else o.miss.push([c.name + "的" + lang().t + "設定", ()=>{ ci = DB.characters.indexOf(c); goTab("chars"); }]); });
  if((f.more || "").trim()) o.has.push("另外想說的");
  const n = cpPool().length; if(n) o.send.push("這次有 " + n + " 張圖：按左邊「複製圖」，一張一張貼給畫師");
  o.send.push((n ? "或是" : "角色參考圖：") + "按左邊「預覽委託需求」，排成一張再傳");
  if(o.warn.length && lang().v !== "tw") o.warn = o.warn.map(t=> t + "：還是你打的原文，沒有翻譯");
  return o;
}

/* 存成一筆委託，記帳會一起有，構圖板也綁上去 */
function flowToLedger(){
  const f = FL(), t = flowType(), l = lang(), out = outWords(f.out, f.kind + "|" + l.v, flowMsg());
  addCommission();
  const j = DB.commissions[0], b = flowBoardNow();
  j.content = t.w.tw + "：" + flowChars().map(c=> c.name).join("、");
  j.name = j.content;
  j.charIds = f.chars.slice(); j.eta = f.due || "";
  if(l.v !== "ko") j.platform = "其他";
  j.currency = Number(f.budget) ? (f.cur || l.cur) : l.v === "ko" ? "P10K" : l.cur;
  if(Number(f.budget)) j.note = "預算 " + money(f.budget) + " " + FLOW_CUR.find(c=> c.v === j.currency).t;
  if(b && !f.skipBoard) b.jobId = j.id;
  j.rec = { asks:[{ q:"委託內容", a:out.to }], zh:{} };
  if(l.v !== "tw") j.rec.zh[out.to] = out.zh;
  f.jobId = j.id; saveDB(); toast("記好了，再補畫師和金額就完成");
  return j.id;
}

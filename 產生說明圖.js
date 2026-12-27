/* 重拍使用說明書的圖，存到 圖片/說明/。改了畫面之後執行：
     node 產生說明圖.js && python3 產生線上版.py
   要裝 Playwright，也要有 Python 的 Pillow（轉成比較小的 webp）。
   示範角色是用下面的程式畫的，沒有用到任何人的作品。 */
const { chromium } = require("playwright"), { execFileSync } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const OUT = path.join(__dirname, "圖片", "說明");

function girl(o){
  o = Object.assign({ hair:"#8A5A3C", eye:"#5E9C4A", top:"#fff", skirt:"#7DA7DC", bg:"#e9f2fb", w:600, h:800 }, o);
  const dk = "#5a3a2a";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.w}" height="${o.h}" viewBox="0 0 600 800"><rect width="600" height="800" fill="${o.bg}"/>
  <g stroke="${dk}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M175 260C130 420 150 560 190 600L410 600C450 560 470 420 425 260Z" fill="${o.hair}"/>
  <path d="M255 640L250 760M345 640L350 760" stroke="#ffe3d0" stroke-width="42"/><path d="M228 765h48v-30h-44zM324 765h48l-4-30h-44z" fill="#4a5a78"/>
  <path d="M235 520L190 670Q300 705 410 670L365 520Z" fill="${o.skirt}"/>
  <path d="M225 410Q300 380 375 410L370 530H230Z" fill="${o.top}"/><path d="M230 420Q170 480 185 560M370 420Q${o.wave ? "440 400 455 320" : "430 480 415 560"}" fill="none" stroke="${dk}" stroke-width="46"/><path d="M230 420Q170 480 185 560M370 420Q${o.wave ? "440 400 455 320" : "430 480 415 560"}" fill="none" stroke="#ffe3d0" stroke-width="36"/>
  <path d="M275 405L300 440L325 405" fill="#ffe3d0"/>
  <path d="M185 250C180 380 240 420 300 420S420 380 415 250C410 150 190 150 185 250Z" fill="#ffe9da"/>
  <path d="M170 300C150 130 230 80 300 80S450 130 430 300C420 260 405 235 390 215C360 240 330 235 310 200C285 240 235 250 212 225C195 245 180 270 170 300Z" fill="${o.hair}"/></g>
  <g fill="${dk}"><ellipse cx="248" cy="312" rx="20" ry="27"/><ellipse cx="352" cy="312" rx="20" ry="27"/></g><g fill="${o.eye}"><ellipse cx="248" cy="318" rx="14" ry="19"/><ellipse cx="352" cy="318" rx="14" ry="19"/></g>
  <g fill="#fff"><circle cx="241" cy="303" r="7"/><circle cx="345" cy="303" r="7"/></g><g fill="#ffb3a3" opacity=".7"><ellipse cx="215" cy="355" rx="17" ry="9"/><ellipse cx="385" cy="355" rx="17" ry="9"/></g>
  <path d="M282 364Q300 ${o.wave ? 392 : 380} 318 364" fill="none" stroke="${dk}" stroke-width="5" stroke-linecap="round"/><path d="M385 150l22-26 10 34 34 8-28 20 4 34-28-20" fill="${o.skirt}" stroke="${dk}" stroke-width="4"/></svg>`;
}
(async()=>{
  fs.mkdirSync(OUT, { recursive:true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guide-"));
  const b = await chromium.launch(), p = await b.newPage({ viewport:{ width:1200, height:700 }, deviceScaleFactor:1.5 });
  p.on("pageerror", e=> console.log("錯誤", e.message));
  await p.goto("file://" + path.join(__dirname, "index.html")); await p.waitForTimeout(600); await p.click("#intro"); await p.waitForTimeout(500);
  const pics = { main:girl({}), wave:girl({ wave:1, bg:"#fdf1dc", skirt:"#e8937f" }), blue:girl({ hair:"#4F6FA8", eye:"#D9A441", skirt:"#55607a", bg:"#eef0f7" }), wave2:girl({ hair:"#4F6FA8", eye:"#D9A441", wave:1, top:"#f3d9a6", bg:"#e6f2e6" }),
    a:girl({ skirt:"#8CC46A", bg:"#f7e9ee" }), c:girl({ top:"#cfe0fb", bg:"#fff6d8", wave:1 }) };
  await p.evaluate(async pics=>{
    const png = async s=>{ const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i,0,0); return new Promise(r=> c.toBlob(r)); };
    const u = {}; for(const k in pics) u[k] = picNew(await png(pics[k]));
    DB.settings.adOff = true; DB.settings.welcomed = todayStr(); document.querySelectorAll(".pop").forEach(x=> x.remove()); const a = DB.characters[0];
    Object.assign(a, { name:"小夏", tagline:"喜歡晴天的插花社社員", portrait:u.main, color:"#5E9C4A", hair:"棕色中長髮，星星髮夾", eyes:"綠色眼睛", personality:"活潑，愛笑", chineseDesc:"棕色中長髮，綠色眼睛，戴星星髮夾，氣質活潑。",
      koreanDesc:"갈색 중간 길이 머리 / 초록색 눈 / 별 머리핀 / 활발한 분위기", koVerified:true, desc:{ ja:"茶色のセミロング、緑の瞳、星の髪飾り、明るい雰囲気" },
      palette:[{h:"#8A5A3C",n:"頭髮"},{h:"#5E9C4A",n:"眼睛"},{h:"#7DA7DC",n:"裙子"},{h:"#FFE9DA",n:"膚色"}],
      outfits:[{id:"o1",name:"日常",zh:"白色上衣、藍色百褶裙",ko:"흰색 상의, 파란 주름치마",tr:{ja:"白いトップス、青いプリーツスカート"}},{id:"o2",name:"秋天",zh:"米色外套、橘色長裙",ko:"베이지색 재킷, 주황색 롱스커트",tr:{}}] });
    DB.characters.push(Object.assign(JSON.parse(JSON.stringify(a)), { id:"demo2", name:"阿藍", tagline:"安靜的天文社社員", portrait:u.blue, color:"#4F6FA8" }));
    const g = (src,name,tags,c)=> ({ id:"g"+name, src, name, tags, charId:c, ai:false }); DB.gallery = [];
    const month = todayStr().slice(0,8);
    DB.commissions = [
      { id:"j1", name:"小夏的半身", artist:"示範畫師 A", account:"@example", platform:"CREPE", content:"半身：小夏", charIds:[a.id], amount:3.5, currency:"P10K", orderDate:month+"03", dueDate:"", status:"已完成", reviewed:true, note:"",
        rec:{ asks:[{q:"신청 종류",a:"반신"},{q:"캐릭터",a:"갈색 중간 길이 머리 / 초록색 눈 / 별 머리핀"}], zh:{ "신청 종류":"委託類型","반신":"半身","캐릭터":"角色","갈색 중간 길이 머리 / 초록색 눈 / 별 머리핀":"棕色中長髮／綠色眼睛／星星髮夾" } } },
      { id:"j2", artist:"示範畫師 B", account:"@sample", platform:"其他", content:"雙人：小夏、阿藍", charIds:[a.id,"demo2"], amount:6000, currency:"JPY", orderDate:month+"08", dueDate:"", status:"進行中", reviewed:false, note:"" },
      { id:"j3", artist:"示範畫師 C", account:"@demo", platform:"其他", content:"頭像：阿藍", charIds:["demo2"], amount:20, currency:"USD", orderDate:month+"10", dueDate:"", status:"已送出", reviewed:false, note:"" }];
    window._u = u; DB.settings.monthlyBudget = 5000; saveDB();
  }, pics);
  /* 圖庫和成品照網站自己的方式加，格式才會一樣 */
  await p.evaluate(async()=>{
    const f = async(k,n)=> new File([picBlob(_u[k])], n + ".png", { type:"image/png" });
    await addGalleryImages(await Promise.all([f("main","站姿"),f("wave","揮手"),f("blue","冷色配色"),f("wave2","打招呼"),f("a","綠裙"),f("c","淺藍上衣")]));
    const t = ["姿勢 站著","姿勢 揮手","配色 冷色","姿勢 揮手","服裝 裙子","服裝 上衣"]; DB.gallery.forEach(g=>{ const i = ["站姿","揮手","冷色配色","打招呼","綠裙","淺藍上衣"].indexOf(g.name); g.tags = Array.isArray(g.tags) ? t[i].split(" ") : t[i]; });
    addFinishedImage(await f("wave","小夏成品"), "j1");
  });
  await p.waitForTimeout(900);
  const shot = async(n, clip)=>{
    await p.evaluate(()=>{ const t = $("#toast"); if(t) t.style.visibility = "hidden"; }); await p.waitForTimeout(300);
    const f = path.join(tmp, "s.png"); await (clip ? p.locator(clip).screenshot({ path:f }) : p.screenshot({ path:f }));
    execFileSync("python3", ["-I","-c","import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGB');w=1300;i=i.resize((w,round(i.height*w/i.width)),3) if i.width>w else i;i.save(sys.argv[2],quality=74,method=6)", f, path.join(OUT, n + ".webp")]);
  };
  await p.evaluate(()=>{ renderHome(); if(catOff) catOff(); catReset(); }); await shot("桌面");
  const go = (t, f)=> p.evaluate(([t,f])=>{ goTab(t); if(f) (0,eval)(f); }, [t,f]);
  await go("chars"); await shot("角色", "#mainwin");
  await p.evaluate(()=>{ DB.flow = { step:3, type:"duo", chars:[DB.characters[0].id,"demo2"], wear:{ [DB.characters[0].id]:{v:"o:o1"}, demo2:{v:"free"} }, mood:["溫柔","可愛"], bg:"simple", budget:"50000", due:todayStr().slice(0,4)+"-12-31", kind:"apply" };
    goTab("flow"); flowGo(4); const b = flowBoardNow(); b.shot = "full"; b.ratio = "4:3"; b.figures[0].x = -.42; b.figures[1].x = .42;
    b.figures[0].pose = dollPose(DOLL_POSES.find(x=> /揮|招/.test(x.n||x.t||x.name||x.v||"")) ? (q=> q.n||q.t||q.name||q.v)(DOLL_POSES.find(x=> /揮|招/.test(x.n||x.t||x.name||x.v||""))) : "站直", b.figures[0].type); flowGo(5); });
  await shot("委託", "#mainwin");
  await go("board"); await p.waitForTimeout(500); await shot("構圖", "#mainwin");
  await go("orders", "openRecord('j1')"); await shot("紀錄", "#mainwin");
  await p.evaluate(()=>{ const r = DB.commissions.find(x=> x.id === "j1"); r.diary = { text:"收到圖的時候在捷運上差點叫出聲。\n頭髮的顏色和想的一模一樣，下次想再找一樣的畫師。", mood:"超開心", paper:"line", tape:"pink", stick:[{ k:"heart", x:.42, y:.12 },{ k:"cat", x:.07, y:.9 },{ k:"tulip", x:.94, y:.9 }] }; });
  await go("orders", "recMode='book';recPick='j1';renderStage()"); await shot("手帳", "#mainwin");
  await p.evaluate(()=>{ recMode = "list"; const y = todayStr().slice(0,4); DB.plans = [{ id:"p1", date:y + "-08-02", kind:"get", artist:"@畫師", what:"兔女郎日賀圖", charIds:[], note:"" }]; DB.marks = [{ id:"m1", date:(y-2) + "-08-16", name:"相遇", who:"小夏" }];
    DB.commissions.push({ id:"j9", artist:"阿海", account:"", platform:"", content:"雙人全身", charIds:[], amount:"", currency:"P10K", orderDate:y + "-08-05", dueDate:"", eta:y + "-08-21", status:"進行中", reviewed:false, note:"" }); });
  await go("cal", "calGo(todayStr().slice(0,4)+'-08-02')"); await shot("月曆", "#mainwin");
  await p.evaluate(()=>{ DB.commissions = DB.commissions.filter(x=> x.id !== "j9"); DB.plans = []; DB.marks = []; });
  await go("ledger"); await shot("記帳", "#mainwin");
  await go("pics"); await shot("圖庫", "#mainwin");
  await p.evaluate(()=>{ tplId = "revise"; DB.settings.lang = "ja"; goTab("msg"); msgData().items = "髪をもう少し短くしてください\nリボンを青にしてください"; saveDB(); renderStage(); }); await shot("訊息", "#mainwin");
 
  /* 四種風格各拍一張，拼成 2×2 */
  await p.evaluate(()=>{ DB.settings.icons = {}; DB.settings.hill = ""; });
  for(const s of ["basic","girl","tech","plain"]){ await p.evaluate(s=>{ setStyle(s); openApps = []; goTab("chars"); }, s); await p.waitForTimeout(400); await p.screenshot({ path:path.join(tmp, s + ".png") }); }
  execFileSync("python3", ["-I","-c","import sys;from PIL import Image;d=sys.argv[1];o=Image.new('RGB',(1300,758),'white');[o.paste(Image.open(d+'/'+n+'.png').convert('RGB').resize((646,377),3),((i%2)*654,(i//2)*381)) for i,n in enumerate(['basic','girl','tech','plain'])];o.save(sys.argv[2],quality=78,method=6)", tmp, path.join(OUT, "外觀.webp")]);
  await b.close(); fs.rmSync(tmp, { recursive:true });
})();

/* 產生貼網址時的預覽圖（分享圖.png）和分頁小圖示（icon.png）。
   用網站自己的花田桌布、圖示和小貓來排。主角都放在正中間的正方形裡，有些聊天室會裁成方的。
   改完執行：node 產生分享圖.js。換圖時檔名的數字也要加一，聊天室才會抓新的。 */
const { chromium } = require("playwright"), path = require("path");
(async()=>{
  const b = await chromium.launch(), p = await b.newPage({ viewport:{ width:1200, height:630 } });
  await p.goto("file://" + path.join(__dirname, "index.html")); await p.waitForTimeout(500);
  const put = async(html, w, h, f)=>{ await p.setViewportSize({ width:w, height:h }); await p.evaluate(h=>{ document.body.innerHTML = h; }, html); await p.waitForTimeout(200); await p.screenshot({ path:path.join(__dirname, f), clip:{ x:0, y:0, width:w, height:h } }); };
  const { bg, cat, ic } = await p.evaluate(()=>({ bg:sceneSvg(SCENES.girl[0]), cat:INTRO_CAT, ic:["card","plane","paint","gift"].map(n=> artSrc(n,"girl")) }));
  const v = "--cat:#f5a9b9;--cat2:#e389a0;--blush:#fff0f2;--eye:#74485a;--mail:#ffe7ae";
  const css = "<style>*{animation:none!important}.r{position:absolute;inset:0;overflow:hidden;font-family:'Noto Sans CJK TC','Noto Sans TC',sans-serif}.bg svg{position:absolute;left:0;width:1200px;height:675px;top:-45px}h1{position:absolute;left:0;right:0;top:74px;margin:0;text-align:center;font-size:112px;line-height:1.15;font-weight:900;letter-spacing:4px;color:#a83558;-webkit-text-stroke:18px #fffdfb;paint-order:stroke fill}.s{position:absolute;left:50%;transform:translateX(-50%);top:222px;white-space:nowrap;padding:8px 26px;border-radius:30px;background:#fffdfb;color:#74485a;font-size:31px;font-weight:700}.cat{position:absolute;left:432px;top:300px;width:336px}.cat svg{width:336px;height:273px;overflow:visible;display:block;filter:drop-shadow(0 0 0 #fff)}.i{position:absolute;width:128px;height:128px;border-radius:34px;background:#fffdfb;border:4px solid #efa9b8;display:grid;place-items:center}.i img{width:86px}</style>";
  const at = [[70,300,-8],[236,376,6],[836,376,-6],[1002,300,8]];
  await put(css + '<div class="r"><div class="bg">' + bg + '</div>' + ic.map((s,i)=> '<div class="i" style="left:' + at[i][0] + 'px;top:' + at[i][1] + 'px;transform:rotate(' + at[i][2] + 'deg)"><img src="' + s + '"></div>').join("") + '<h1>委託小桌面</h1><div class="s">跑委託流程，也可以很可愛</div><div class="cat" style="' + v + '">' + cat + '</div></div>', 1200, 630, "share-1.png");
  /* 小圖示：只要貓的頭 */
  await put('<style>*{animation:none!important}.k{position:absolute;inset:0;background:#fff3ea;' + v + '}.k svg{position:absolute;width:360px;height:292.5px;left:-154px;top:-4px;overflow:visible}.k svg>*:not(.ic-head){display:none}</style><div class="k">' + cat + '</div>', 180, 180, "icon.png");
  await b.close();
})();

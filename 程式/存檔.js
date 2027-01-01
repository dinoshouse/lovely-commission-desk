/* ============================================================
   存檔
   資料怎麼存進瀏覽器、怎麼匯出匯入備份。
   ============================================================ */

const DB_KEY="commission-desk.db", SCHEMA=1, QUOTA=4.5*1024*1024;
/* 預設資料的版本。改了預設角色又要讓舊存檔跟上時，加一。 */
const SEED_VERSION = 6;
let DB=null, saveT=null;

function defaultDB(){
  return {
    schema:SCHEMA, updatedAt:todayStr(),
    settings:{ krwToTwd:0.023, monthlyBudget:3000, fixedGame:0, wallpaper:null },
    characters:seedCharacters(), commissions:[], gallery:[], finished:[],
    seedVersion:SEED_VERSION,
    msgConfig:{ apologyTranslate:true, apologyAI:false, promiseUse:true, allowPoseExpression:true }
  };
}
/* 舊存檔不會有後來才加的欄位（folder、palette 這些），
   程式讀不到就當作沒有，畫面上就缺東西。
   這裡以角色 id 比對，把「預設資料有、存檔沒有」的欄位補上；
   存檔裡已經有的一律不動，才不會蓋掉你自己改過的內容。 */
function fillMissingFields(list){
  const seeds = {};
  seedCharacters().forEach(s=>{ seeds[s.id] = s; });
  (list || []).forEach(c=>{
    const s = seeds[c.id];
    if(!s) return;
    Object.keys(s).forEach(k=>{
      if(c[k] === undefined || c[k] === null) c[k] = s[k];
    });
  });
  return list;
}

const TOUR_DEMO="tour-demo";   /* 教程借來示範的那一筆委託 */
async function loadDB(){
  let raw=null;
  try{
    raw=localStorage.getItem(DB_KEY);
    if(!raw){ DB=defaultDB(); saveDB(); return; }
    const p=JSON.parse(raw), d=defaultDB();
    try{ if(await picFill(p)) toast("有幾張圖讀不到，可以用備份找回來",true); }
    catch(e){ toast("圖片暫時讀不到，重新整理試試看",true); }
    /* 存檔版本一定要在合併前從存檔本身讀。
       Object.assign(預設, 存檔) 對「存檔沒有的欄位」會保留預設值，
       所以合併後的 seedVersion 一定是最新版，升級判斷就永遠不成立。
        */
    const storedSeed = typeof p.seedVersion === "number" ? p.seedVersion : 0;
    DB=Object.assign(d,p);
    if(Array.isArray(DB.commissions)) DB.commissions=DB.commissions.filter(x=>x.id!==TOUR_DEMO);   /* 教程看到一半就關掉，留下的示範 */
    DB.settings=Object.assign(d.settings,p.settings||{});
    DB.msgConfig=Object.assign(d.msgConfig,p.msgConfig||{});
    if(!Array.isArray(DB.characters)||!DB.characters.length) DB.characters=seedCharacters();
    else fillMissingFields(DB.characters);
    /* 後來才加進預設清單的角色，舊存檔不會有，補進去（只做一次）。 */
    if(storedSeed < 4){
      const have = {};
      DB.characters.forEach(c=>{ have[c.id] = true; });
      seedCharacters().forEach(sc=>{ if(!have[sc.id]) DB.characters.push(sc); });
    }
    /* 簡報本來只能放一個連結，改成可以放好幾個（中文版、韓文版…）。
       舊存檔的那一條搬進新的清單裡，不要弄丟。 */
    if(storedSeed < 6){
      DB.characters.forEach(ch=>{
        ch.links = ch.links || [];
        const old = String(ch.slides || "").trim();
        if(old && !ch.links.some(l=> l.url === old)) ch.links.push({ name:"簡報", url:old });
        ch.slides = "";
      });
    }
    DB.seedVersion = SEED_VERSION;
    picTotal=picPack(DB).bytes;
  }catch(e){
    /* 讀不出來的先留一份，不要被預設資料蓋掉 */
    try{ if(raw) localStorage.setItem(DB_KEY+".broken",raw); }catch(x){}
    DB=defaultDB(); toast("存檔讀不出來，已載入預設資料",true); }
}
function saveDB(){
  c2Snap(); undoSnap(); catWatch(); paneWatch();     /* 「復原」在這裡記一步 */
  clearTimeout(saveT);
  saveT=setTimeout(writeDB,160);
}
/* 新圖片先進倉庫，確定存好了才更新文字，中途關掉也不會變成「有編號沒有圖」 */
let writing=false, writeAgain=false;
async function writeDB(){
  clearTimeout(saveT); saveT=null;
  if(writing){ writeAgain=true; return; }
  writing=true;
  try{
    do{
      writeAgain=false;
      DB.updatedAt=todayStr();
      picSettle(DB);
      const p=picPack(DB);
      if(p.fresh.size){
        try{ await picPut(p.fresh); }
        catch(e){                                   /* 倉庫不能用（例如無痕模式），退回原本的放法 */
          if(e && e.name==="QuotaExceededError") throw e;
          localStorage.setItem(DB_KEY,await picInline(DB)); continue;
        }
      }
      localStorage.setItem(DB_KEY,p.text); picTotal=p.bytes;
    }while(writeAgain);
    renderMeter();
  }catch(e){ toast("存不進去：這台裝置的空間滿了，請先匯出備份再刪掉一些圖片",true); }
  writing=false;
}
/* 關掉網頁前，還沒存的趕快存 */
addEventListener("pagehide", ()=>{ if(saveT && DB) writeDB(); });
function dbBytes(){ return (localStorage.getItem(DB_KEY)||"").length + picTotal; }
function fmtBytes(b){
  if(b<1024) return b+" B";
  if(b<1024*1024) return Math.round(b/1024)+" KB";
  return (b/1024/1024).toFixed(2)+" MB";
}
/* 平常不用看容量，快滿了工作列右邊才會提醒 */
async function renderMeter(){
  let full = (localStorage.getItem(DB_KEY)||"").length/QUOTA > .7;
  try{ const e = await navigator.storage.estimate(); if(e.quota && e.usage/e.quota > .85) full = true; }catch(e){}
  $("#full").hidden = !full;
}
/* 線上版（Claude Artifact）不允許網頁自己觸發下載，要走它提供的儲存管道。
   本機雙擊打開時沒有這個管道，就退回一般的下載連結。兩邊共用同一份程式。 */
let _saver, _saverAsked=false;
async function getSaver(){
  if(_saverAsked) return _saver;
  _saverAsked=true;
  try{
    _saver = (window.claude && typeof claude.use==="function")
      ? await claude.use("downloads") : null;
  }catch(e){ _saver=null; }
  return _saver;
}
function backedUp(){ DB.settings.lastBackup = todayStr(); saveDB(); renderLocal(); }
/* 把做好的圖存到裝置。回傳有沒有存成功 */
async function saveFile(blob, name){
  const saver = await getSaver();
  if(saver){
    try{ await saver.save({ filename:name, data:blob }); toast("已儲存"); return true; }
    catch(err){ if(err && err.code === "declined"){ toast("沒有儲存"); return false; } }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  toast("已下載"); return true;
}
async function exportDB(){
  toast("正在整理備份…");
  const blob = await picBackup(DB);
  const name = "繪圖委託備份_"+todayStr()+".json";
  const saver = await getSaver();
  if(saver){
    try{ await saver.save({filename:name, data:blob}); toast("備份檔已儲存"); backedUp(); }
    catch(err){
      toast(err && err.code==="declined" ? "沒有儲存備份" : "這個裝置存不了檔，請改用電腦版匯出", true);
    }
    return;
  }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},60000);
  toast("備份檔已下載"); backedUp();
}
async function importDB(file){
  let k; try{ k=await picOpenBackup(file); }catch(e){ return toast("這不是有效的備份檔",true); }
  const p=k.data;
  if(!p||typeof p!=="object"||!("characters" in p)) return toast("備份檔裡找不到角色資料",true);
  ask("匯入備份","要覆蓋現在的資料嗎？",
    "備份檔裡有 "+(p.characters||[]).length+" 個角色、"+((p.commissions||[]).length)+" 筆委託。匯入後這台電腦目前的資料會被取代，沒辦法復原。",
    async ()=>{
      toast("正在放回圖片…");
      let miss; try{ miss=await k.fill(); }catch(e){ return toast("備份檔讀到一半壞了，沒有動到現在的資料",true); }
      const d=defaultDB();
      DB=Object.assign(d,p);
      DB.settings=Object.assign(d.settings,p.settings||{});
      DB.msgConfig=Object.assign(d.msgConfig,p.msgConfig||{});
      undoForget(); catReset(); saveDB(); renderAll(); toast(miss?"匯入完成，但有 "+miss+" 張圖不在備份裡":"匯入完成",!!miss);
    });
}

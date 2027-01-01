/* ============================================================
   啟動
   網頁打開時從這裡開始跑。
   ============================================================ */

function renderAll(){
  ci = Math.min(ci, Math.max(0, DB.characters.length-1));
  if(winState === "min") renderHome(); else if(paneNow === "main") renderStage();
  if(paneNow === "side"){ renderStage(); } paneRefresh(true);
  renderMeter();
}

$("#fileImport").onchange = e=>{ const f=e.target.files&&e.target.files[0]; if(f) importDB(f); e.target.value=""; };
$("#wallFile").onchange   = e=>{ const f=e.target.files&&e.target.files[0]; if(f) addWallpaperFile(f); e.target.value=""; };
$("#iconFile").onchange   = e=>{ const f=e.target.files&&e.target.files[0]; if(f) addIconFile(f); e.target.value=""; };
$("#boardBg").onchange    = e=>{ const f=e.target.files&&e.target.files[0]; if(f) addBoardBg(f); e.target.value=""; };
$("#refFile").onchange    = e=>{ Array.from(e.target.files||[]).forEach(addRefImage); e.target.value=""; };
$("#galFile").onchange    = e=>{ addGalleryImages(e.target.files); e.target.value=""; };
$("#finFile").onchange    = e=>{ Array.from(e.target.files||[]).forEach(f=> addFinishedImage(f, finTo)); e.target.value=""; };
$("#recFile").onchange    = e=>{ recTakeFiles(e.target.files); e.target.value=""; };

document.addEventListener("keydown", e=>{
  if(document.getElementById("artwin")){
    if(e.key === "ArrowLeft"){ stepArt(-1); return; }
    if(e.key === "ArrowRight"){ stepArt(1); return; }
    if(e.key === "Escape"){ closeArt(); return; }
  }
  if(e.key === "Escape"){
    $("#scrim").dataset.on = "0";
    closeMenus();
  }
});

/* 圖片要從倉庫拿出來，等拿好再畫畫面 */
loadDB().then(()=>{
  applyStyle();
  if(DB.settings.introOff && DB.settings.welcomed) $("#intro").hidden = true;
  else playIntro(welcome, !DB.settings.welcomed);
  bootShell(); catReset();
  renderAll();
  saveDB();          /* 以前直接放在文字裡的圖，這時會搬進倉庫 */
});

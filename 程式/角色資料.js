/* ============================================================
   角色資料
   第一次打開時的範例角色。在網頁上就能改名、改內容或刪掉，不用改這個檔。
   ============================================================ */

function seedCharacters(){
  return [{
    id:"c_sample", slides:"", links:[], wardrobe:[], partners:[], folder:"",
    palette:[{h:"#8A5A3C",n:"髮"},{h:"#6FAE4A",n:"瞳"}],
    name:"範例角色", sex:"女", age:"", color:"#3F7FD0", emoji:"",
    tagline:"按「編輯」換成你的角色",
    hair:"棕色中長髮", eyes:"綠色眼睛", face:"", body:"", personality:"活潑",
    outfits:[{ id:"o1", name:"日常", zh:"白色襯衫、藍色長裙", ko:"흰색 셔츠, 파란색 롱스커트" }],
    koreanDesc:"갈색 중간 길이 머리 / 초록색 눈 / 활발한 분위기",
    chineseDesc:"棕色中長髮，綠色眼睛，氣質活潑。",
    notes:[], refs:[], koVerified:false
  }];
}

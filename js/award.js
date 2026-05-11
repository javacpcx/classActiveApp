const awardTemplates = {
    "最佳父親": "特頒此獎狀予《最佳父親》\n總是堅強而溫暖，用沉默守護家人，用雙手撐起愛的天空。\n家庭中的定海神針，世界級耐力選手。",
    "冠軍媽媽": "榮獲本年度《冠軍媽媽》\n具備瞬間變身女超人的能力，兼具廚藝、智慧與超凡耐性。\n每天跑完全馬卻不喘的家中 MVP。",
    "超級阿嬤": "授予榮耀稱號《超級阿嬤》\n記得孫子的生日，忘不了兒時的趣事。\n用故事餵飽心靈，用點心餵飽胃。",
    "神力阿公": "致敬《神力阿公》\n永遠比時代快一步，會修東西、會講古。\n智慧與慈愛的象徵。",
    "最乖巧小朋友": "本獎狀頒發予《最乖巧小朋友》\n懂得說請與謝謝，吃飯不挑食，講話有禮貌。\n是大家眼中最閃亮的小星星 ⭐",
    "模範學生": "此獎獻給《模範學生》\n勤學好問、尊師重道，品學兼優。\n是班上的驕傲與典範。",
    "老公疼我": "感謝《老公疼我》\n每天說愛你，願做你的人肉抱枕與小煮夫。\n疼惜如初，日久彌新。",
    "老婆愛我": "表揚《老婆愛我》\n用眼神關心、用飯菜餵飽，愛在無聲中流轉。\n世界上最貼心的存在。",
    "家中大王": "敬頒《家中大王》\n一聲令下，全家行動。\n指揮若定，笑容滿面。",
    "一家之煮": "特別嘉獎《一家之煮》\n料理一流，內政外交無所不包。\n一人掌廚，滿室飄香。",
    "一家之珠": "閃亮登場《一家之珠》\n美麗、聰慧、善良集一身。\n全家人的開心果與小太陽 ☀️",
    "天煮教": "頒發《天煮教 教主》\n不論煮成黑暗料理或神級佳餚，\n勇於實驗，是最偉大的創作者。",
    "最佳媽煮": "授予《最佳媽煮》\n一鍋紅燒肉治癒全家，一鍋雞湯暖透人心。\n媽媽的味道就是家的味道。",
    "最佳煮夫": "特獎《最佳煮夫》\n不怕熱氣與油煙，為愛下廚，樂在其中。\n你的廚房創作值 5 顆星。"
};

const awardSelect = document.getElementById("awardSelect");
const awardName = document.getElementById("awardName");
const awardText = document.getElementById("awardText");
const awardSigner = document.getElementById("awardSigner");
const awardDate = document.getElementById("awardDate");
const awardLogo = document.getElementById("awardLogo");

// 點擊「產生獎狀」
document.getElementById("generateAwardBtn")?.addEventListener("click", () => {
    const key = awardSelect.value;
    awardName.textContent = key;
    awardText.innerText = awardTemplates[key] || "請輸入自訂內容...";
    awardSigner.textContent = "體驗活動主辦單位";
    awardDate.textContent = new Date().toLocaleDateString();
});

// 點擊「列印」
document.getElementById("printAwardBtn")?.addEventListener("click", () => {
    const printWindow = window.open("", "_blank");
    const styleLink = '<link rel="stylesheet" href="/css/award.css">';
    const html = `
    <html>
    <head>
      <title>列印獎狀</title>
      ${styleLink}
    </head>
    <body>
      <div class="award-card ${document.getElementById("awardCard").classList[1]}" style="margin: 30px auto; max-width: 800px;">
        ${document.getElementById("awardCard").innerHTML}
      </div>
      <script>
        window.onload = () => {
          window.print();
          window.onafterprint = () => window.close();
        };
      </script>
    </body>
    </html>
  `;
    printWindow.document.write(html);
    printWindow.document.close();
});

// 匯出 PNG
document.getElementById("exportAwardBtn")?.addEventListener("click", () => {
    html2canvas(document.getElementById("awardCard"), {
        scale: 2,
        useCORS: true
    }).then(canvas => {
        const link = document.createElement("a");
        link.download = "award.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
    });
});


document.getElementById("borderStyle")?.addEventListener("change", e => {
    const card = document.getElementById("awardCard");
    card.className = "award-card"; // reset
    card.classList.add(`style-${e.target.value}`);
});

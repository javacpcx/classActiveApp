// /js/sign.js  — resilient version

// 預設資料：就算外部 JSON 讀不到，也能運作
let signs = [
  { id: 1, content: "大吉大利", interpretation: "萬事如意", type: "上籤" },
  { id: 2, content: "否極泰來", interpretation: "苦盡甘來", type: "中籤" },
  { id: 3, content: "風雨交加", interpretation: "需多忍耐", type: "下籤" }
];
let lotteryData = [];
let signsLoaded = false;

// 取得 sign.json 的實際 URL（擴充或一般網頁都可跑）
function getSignsUrl() {
  try {
    if (typeof chrome !== "undefined" && chrome?.runtime?.getURL) {
      return chrome.runtime.getURL("/data/sign.json");
    }
  } catch (_) { /* ignore */ }
  // 非擴充情境 fallback（依你的專案結構調整路徑）
  return "/data/sign.json";
}

// 載入外部 JSON（失敗也不會中斷）
(async function initSigns() {
  try {
    const url = getSignsUrl();
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data) && data.length) {
      signs = data;
    }
    console.log("籤詩資料載入成功");
  } catch (err) {
    console.warn("讀取 /data/sign.json 失敗，改用內建預設：", err);
  } finally {
    // 不論成敗，都初始化抽籤用資料並開啟功能
    lotteryData = [...signs];
    signsLoaded = true;
  }
})();

// ---------- 工具 ----------
function $(id) { return document.getElementById(id); }

// ---------- 編輯模式切換 ----------
const editSignBtn = $("editSignBtn");
if (editSignBtn) {
  editSignBtn.addEventListener("click", () => {
    const editMode = $("signEditMode");
    const drawBox = $("lotteryBox");
    const resultCard = $("resultCard");
    if (!editMode || !drawBox) return;

    const toEdit = (editMode.style.display === "none" || editMode.style.display === "");
    if (toEdit) {
      editMode.style.display = "block";
      drawBox.style.display = "none";
      if (resultCard) resultCard.style.display = "none";
      renderSignEditTable();
      editSignBtn.textContent = "返回抽籤";
      editSignBtn.classList.remove("btn-primary");
      editSignBtn.classList.add("btn-warning");
    } else {
      editMode.style.display = "none";
      drawBox.style.display = "block";
      editSignBtn.textContent = "編輯詩籤內容";
      editSignBtn.classList.remove("btn-warning");
      editSignBtn.classList.add("btn-primary");
    }
  });
}

// ---------- 渲染維護表格 ----------
function renderSignEditTable() {
  const tableBody = $("signEditTable");
  if (!tableBody) return;
  tableBody.innerHTML = "";

  signs.forEach((sign, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${index + 1}</td>
      <td><input type="text" class="form-control sign-content" value="${sign.content ?? ""}"></td>
      <td><input type="text" class="form-control sign-interpretation" value="${sign.interpretation ?? ""}"></td>
      <td><input type="text" class="form-control sign-type" value="${sign.type ?? ""}"></td>
      <td>
        <button class="btn btn-success btn-sm save-sign" data-index="${index}">保存</button>
        <button class="btn btn-danger btn-sm delete-sign" data-index="${index}">刪除</button>
      </td>
    `;
    tableBody.appendChild(row);
  });

  // 綁定保存
  tableBody.querySelectorAll(".save-sign").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-index"));
      const row = btn.closest("tr");
      if (!row || Number.isNaN(idx)) return;
      signs[idx].content = row.querySelector(".sign-content")?.value ?? "";
      signs[idx].interpretation = row.querySelector(".sign-interpretation")?.value ?? "";
      signs[idx].type = row.querySelector(".sign-type")?.value ?? "";
      lotteryData = [...signs];
      renderSignEditTable();
    });
  });

  // 綁定刪除
  tableBody.querySelectorAll(".delete-sign").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-index"));
      if (Number.isNaN(idx)) return;
      if (confirm(`確定刪除第 ${idx + 1} 籤？`)) {
        signs.splice(idx, 1);
        lotteryData = [...signs];
        renderSignEditTable();
      }
    });
  });
}

// ---------- 維護按鈕 ----------
$("addNewSignBtn")?.addEventListener("click", () => {
  const newId = signs.length ? Math.max(...signs.map(s => s.id || 0)) + 1 : 1;
  signs.push({ id: newId, content: "", interpretation: "", type: "" });
  lotteryData = [...signs];
  renderSignEditTable();
});

$("saveSignBtn")?.addEventListener("click", () => {
  try {
    const blob = new Blob([JSON.stringify(signs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "signs.json";
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    alert("儲存失敗：" + e.message);
  }
});

$("loadSignBtn")?.addEventListener("click", () => {
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json,application/json";
  fileInput.addEventListener("change", (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!Array.isArray(parsed)) throw new Error("JSON 應該是陣列");
        signs = parsed;
        lotteryData = [...signs];
        renderSignEditTable();
        alert("✅ 詩籤資料已成功載入！");
      } catch (err) {
        alert("❌ 載入失敗：" + err.message);
      }
    };
    reader.readAsText(file);
  });
  fileInput.click();
});

// ---------- 抽籤 ----------
$("drawButton")?.addEventListener("click", () => drawFortune());

function drawFortune() {
  if (!signsLoaded) {
    alert("籤詩資料正在載入中，請稍候再試！");
    return;
  }
  if (!lotteryData.length) {
    alert("⚠ 沒有可用的籤詩資料！");
    return;
  }

  const box = $("lotteryBox");
  const resultCard = $("resultCard");
  if (!box) return;

  document.body.classList.add("dimmed");
  if (resultCard) {
    resultCard.style.display = "none";
    resultCard.classList.remove("fade-in");
  }
  box.classList.add("shake");

  const scrolling = $("scrolling");
  if (scrolling) scrolling.textContent = "⏳ 心誠則靈中...";

  setTimeout(() => {
    box.classList.remove("shake");
    const random = Math.floor(Math.random() * lotteryData.length);
    const selected = lotteryData[random];

    $("lotteryId") && ( $("lotteryId").textContent = selected.id );
    $("lotteryContent") && ( $("lotteryContent").textContent = selected.content );
    $("lotteryInterpretation") && ( $("lotteryInterpretation").textContent = `解籤：${selected.interpretation}` );
    $("lotteryType") && ( $("lotteryType").textContent = `籤別：${selected.type}` );

    if (resultCard) {
      resultCard.style.display = "block";
      resultCard.classList.add("fade-in");
    }
    if (scrolling) scrolling.textContent = "✨✨✨✨✨";
  }, 800); // 稍微縮短等待時間，互動更順
}

// 重抽
$("redrawButton")?.addEventListener("click", () => {
  document.body.classList.remove("dimmed");
  drawFortune();
});

// 儲存圖片（確保 html2canvas 已載入）
$("saveImageButton")?.addEventListener("click", () => {
  if (typeof html2canvas !== "function") {
    alert("尚未載入截圖元件（html2canvas）。");
    return;
  }
  const resultCard = $("resultCard");
  if (!resultCard) return;
  resultCard.classList.remove("fade-in");
  setTimeout(() => {
    html2canvas(resultCard, { scale: 2, useCORS: true })
      .then(canvas => {
        const link = document.createElement("a");
        link.download = "我的籤詩.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
      })
      .catch(err => alert("保存圖片失敗：" + err.message));
  }, 200);
});

// 返回
$("backToGameButton")?.addEventListener("click", () => {
  const resultCard = $("resultCard");
  const lotteryBox = $("lotteryBox");
  if (resultCard) resultCard.style.display = "none";
  if (lotteryBox) lotteryBox.style.display = "block";
  document.body.classList.remove("dimmed");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// 點擊背景取消（保險）
document.body.addEventListener("click", (e) => {
  if (document.body.classList.contains("dimmed") && e.target?.id === "lotteryBox") {
    const resultCard = $("resultCard");
    if (resultCard) resultCard.style.display = "none";
    document.body.classList.remove("dimmed");
  }
});

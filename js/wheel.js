document.addEventListener("DOMContentLoaded", () => {
    const wheelCanvas = document.getElementById("wheelCanvas");
    const ctx = wheelCanvas.getContext("2d");

    const spinBtn = document.getElementById("spinWheelBtn");
    const editBtn = document.getElementById("editWheelBtn");
    const saveBtn = document.getElementById("saveWheelBtn");
    const loadBtn = document.getElementById("loadWheelBtn");

    const fireworksContainer = document.getElementById("fireworks");

    const wheelNormalMode = document.getElementById("wheelNormalMode");
    const wheelEditMode = document.getElementById("wheelEditMode");
    const wheelEditTable = document.getElementById("wheelEditTable");
    const addOptionBtn = document.getElementById("addNewWheelOptionBtn");

    // 預設輪盤選項
    let wheelOptions = ["選項1", "選項2", "選項3", "選項4", "選項5", "選項6"];
    let wheelAngle = 0;
    let spinning = false;

    // 🎨 畫輪盤
    function drawWheel() {
        const total = wheelOptions.length;
        const arc = (2 * Math.PI) / total;
        ctx.clearRect(0, 0, wheelCanvas.width, wheelCanvas.height);

        for (let i = 0; i < total; i++) {
            const angle = i * arc;
            ctx.beginPath();
            ctx.moveTo(300, 300);
            ctx.fillStyle = i % 2 === 0 ? "#FFD700" : "#87CEEB";
            ctx.arc(300, 300, 300, angle, angle + arc);
            ctx.fill();

            // 標題文字
            ctx.save();
            ctx.translate(
                300 + Math.cos(angle + arc / 2) * 200,
                300 + Math.sin(angle + arc / 2) * 200
            );
            ctx.rotate(angle + arc / 2 + Math.PI / 2);
            ctx.fillStyle = "#000";
            ctx.font = "20px Arial";
            ctx.textAlign = "center";
            ctx.fillText(wheelOptions[i], 0, 0);
            ctx.restore();
        }
    }

    // 🚀 旋轉動畫
    function spinWheel() {
        if (spinning) return;
        spinning = true;

        let duration = 7000; // 7秒
        let start = null;
        let rotateStart = wheelAngle;
        let targetAngle = rotateStart + Math.random() * 360 + 360 * 10; // 多轉10圈再隨機停

        function animateWheel(timestamp) {
            if (!start) start = timestamp;
            let progress = (timestamp - start) / duration;
            if (progress > 1) progress = 1;

            // 緩慢停止效果 (ease out)
            let easeOut = 1 - Math.pow(1 - progress, 3);
            wheelAngle = rotateStart + (targetAngle - rotateStart) * easeOut;

            // 套用旋轉
            wheelCanvas.style.transform = `rotate(${wheelAngle}deg)`;

            if (progress < 1) {
                requestAnimationFrame(animateWheel);
            } else {
                spinning = false;
                triggerFireworks(); // 煙花動畫
                announceResult();
            }
        }
        requestAnimationFrame(animateWheel);
    }

    // 🎯 計算結果
    function announceResult() {
        const arc = 360 / wheelOptions.length;

        // 轉盤最終角度 (0~360)
        let finalAngle = (wheelAngle % 360 + 360) % 360;

        // 箭頭位置的角度 = 逆轉盤角度，並且調整到「上方為0度」
        let pointerAngle = (360 - finalAngle + 260) % 360;

        // 算出箭頭對應哪個選項
        let index = Math.floor(pointerAngle / arc) % wheelOptions.length;

        // 顯示結果文字
        const result = wheelOptions[index];
        document.getElementById("wheelResult").textContent = `🎉 結果是：${result}`;

        // 啟動煙火
        triggerFireworks();
    }

    
    // ✏️ 渲染編輯模式表格
    function renderWheelEditTable() {
        wheelEditTable.innerHTML = "";
        wheelOptions.forEach((opt, index) => {
            const row = document.createElement("tr");
            row.innerHTML = `
        <td>${index + 1}</td>
        <td><input type="text" class="form-control wheel-option-input" value="${opt}"></td>
        <td>
          <button class="btn btn-success btn-sm save-wheel" data-index="${index}">保存</button>
          <button class="btn btn-danger btn-sm delete-wheel" data-index="${index}">刪除</button>
        </td>
      `;
            wheelEditTable.appendChild(row);
        });

        // 保存修改
        wheelEditTable.querySelectorAll(".save-wheel").forEach(btn => {
            btn.addEventListener("click", function () {
                const idx = parseInt(this.dataset.index);
                const row = this.closest("tr");
                wheelOptions[idx] = row.querySelector(".wheel-option-input").value;
                alert(`✅ 已修改第 ${idx + 1} 個選項`);
                renderWheelEditTable();
            });
        });

        // 刪除
        wheelEditTable.querySelectorAll(".delete-wheel").forEach(btn => {
            btn.addEventListener("click", function () {
                const idx = parseInt(this.dataset.index);
                if (confirm(`確定要刪除第 ${idx + 1} 個選項嗎？`)) {
                    wheelOptions.splice(idx, 1);
                    renderWheelEditTable();
                }
            });
        });
    }

    // ➕ 新增選項
    addOptionBtn.addEventListener("click", () => {
        wheelOptions.push(`新選項${wheelOptions.length + 1}`);
        renderWheelEditTable();
    });

    // 🔄 切換編輯模式
    editBtn.addEventListener("click", () => {
        // 判斷目前是否在編輯模式
        if (wheelEditMode.style.display === "none") {
            // 進入編輯模式
            wheelEditMode.style.display = "block";      // 顯示維護表格
            wheelNormalMode.style.display = "none";     // 隱藏輪盤畫面
            renderWheelEditTable();                     // 重新渲染維護表格
            editBtn.textContent = "返回輪盤";            // 按鈕改文字
            editBtn.classList.remove("btn-primary");
            editBtn.classList.add("btn-warning");
        } else {
            // 返回正常模式
            wheelEditMode.style.display = "none";       // 隱藏維護表格
            wheelNormalMode.style.display = "block";    // 顯示輪盤畫面
            drawWheel();                                // 更新輪盤內容
            editBtn.textContent = "編輯輪盤內容";         // 恢復按鈕文字
            editBtn.classList.remove("btn-warning");
            editBtn.classList.add("btn-primary");
        }
    });


    // 💾 儲存輪盤 JSON
    saveBtn.addEventListener("click", () => {
        const dataStr = JSON.stringify(wheelOptions, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "wheel.json";
        link.click();
        URL.revokeObjectURL(url);
    });

    // 📥 讀取輪盤 JSON
    loadBtn.addEventListener("click", () => {
        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = ".json";
        fileInput.addEventListener("change", (event) => {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const parsed = JSON.parse(e.target.result);
                    if (Array.isArray(parsed)) {
                        wheelOptions = parsed;
                        alert("✅ 輪盤資料已成功載入！");
                        drawWheel();
                    } else {
                        alert("⚠ JSON 格式錯誤，必須是陣列");
                    }
                } catch (err) {
                    alert("❌ 解析 JSON 失敗");
                }
            };
            reader.readAsText(file);
        });
        fileInput.click();
    });

    // 發射按鈕
    spinBtn.addEventListener("click", spinWheel);

    // 初始畫輪盤
    drawWheel();
});

// 更新煙火動畫
function updateFireworks() {
    // 只清粒子，不蓋背景
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);

    fireworks.forEach((fw, index) => {
        fw.update();
        fw.draw();
        if (fw.isExploded) fireworks.splice(index, 1);
    });

    particles.forEach((p, index) => {
        p.update();
        p.draw();
        if (p.alpha <= 0) particles.splice(index, 1);
    });

    if (fireworks.length > 0 || particles.length > 0) {
        requestAnimationFrame(updateFireworks);
    }
}

// 隨機顏色
function getRandomColor() {
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#ffffff"];
    return colors[Math.floor(Math.random() * colors.length)];
}

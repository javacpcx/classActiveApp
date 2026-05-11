document.addEventListener("DOMContentLoaded", () => {
    // ======== 卡牌功能 ========
    let cards = [
        { id: 1, front: "卡牌 1", back: "這是第一張卡牌的內容" },
        { id: 2, front: "卡牌 2", back: "這是第二張卡牌的內容" },
        { id: 3, front: "卡牌 3", back: "這是第三張卡牌的內容" },
        { id: 4, front: "卡牌 4", back: "這是第四張卡牌的內容" },
        { id: 5, front: "卡牌 5", back: "這是第五張卡牌的內容" }
    ];

    function renderCards() {
        const container = document.getElementById('cardContainer');
        container.innerHTML = '';
        cards.forEach(card => {
            const cardDiv = document.createElement('div');
            cardDiv.classList.add('card-flip');
            cardDiv.innerHTML = `
        <div class="card-inner">
          <div class="card-front">${card.front}</div>
          <div class="card-back">${card.back}</div>
        </div>
      `;
            cardDiv.addEventListener('click', () => {
                // 翻轉
                cardDiv.classList.toggle('flipped');

                // 取卡片內容（反面）
                const cardText = card.back;
                showFullscreenCard(cardText);
            });

            container.appendChild(cardDiv);
        });
    }

    function renderCardEditTable() {
        const tableBody = document.getElementById('cardEditTable');
        tableBody.innerHTML = '';
        cards.forEach((card, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
        <td>${index + 1}</td>
        <td><input type="text" class="form-control card-front-input" value="${card.front}"></td>
        <td><input type="text" class="form-control card-back-input" value="${card.back}"></td>
        <td>
          <button class="btn btn-success btn-sm save-card" data-index="${index}">保存</button>
          <button class="btn btn-danger btn-sm delete-card" data-index="${index}">刪除</button>
        </td>
      `;
            tableBody.appendChild(row);
        });

        // 保存
        tableBody.querySelectorAll('.save-card').forEach(btn => {
            btn.addEventListener('click', function () {
                const idx = parseInt(this.dataset.index);
                const row = this.closest('tr');
                cards[idx].front = row.querySelector('.card-front-input').value;
                cards[idx].back = row.querySelector('.card-back-input').value;
                alert(`✅ 已修改第 ${idx + 1} 張卡牌`);
                renderCardEditTable();
            });
        });

        // 刪除
        tableBody.querySelectorAll('.delete-card').forEach(btn => {
            btn.addEventListener('click', function () {
                const idx = parseInt(this.dataset.index);
                if (confirm(`確定要刪除第 ${idx + 1} 張卡牌嗎？`)) {
                    cards.splice(idx, 1);
                    renderCardEditTable();
                }
            });
        });
    }

    // 切換編輯模式
    document.getElementById('editCardBtn').addEventListener('click', () => {
        const normalMode = document.getElementById('cardNormalMode');
        const editMode = document.getElementById('cardEditMode');
        if (editMode.style.display === 'none') {
            editMode.style.display = 'block';
            normalMode.style.display = 'none';
            renderCardEditTable();
            editCardBtn.textContent = "返回卡牌";
            editCardBtn.classList.remove("btn-primary");
            editCardBtn.classList.add("btn-warning");
        } else {
            editMode.style.display = 'none';
            normalMode.style.display = 'block';
            renderCards();
            editCardBtn.textContent = "編輯卡牌內容";
            editCardBtn.classList.remove("btn-warning");
            editCardBtn.classList.add("btn-primary");
        }
    });

    // 新增卡牌
    document.getElementById('addNewCardBtn').addEventListener('click', () => {
        const newId = cards.length + 1;
        cards.push({ id: newId, front: `卡牌 ${newId}`, back: "請輸入內容" });
        renderCardEditTable();
    });

    // 儲存 JSON
    document.getElementById('saveCardBtn').addEventListener('click', () => {
        const dataStr = JSON.stringify(cards, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'cards.json';
        link.click();
        URL.revokeObjectURL(url);
    });

    // 讀取 JSON
    document.getElementById('loadCardBtn').addEventListener('click', () => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const parsed = JSON.parse(e.target.result);
                    if (Array.isArray(parsed)) {
                        cards = parsed;
                        alert("✅ 卡牌資料已成功載入！");
                        renderCards();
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

    // 卡片全螢幕
    function showFullscreenCard(text) {
        const overlay = document.getElementById('cardFullscreen');
        const fullscreenText = document.getElementById('fullscreenText');
        const closeBtn = document.getElementById('closeFullscreen');

        fullscreenText.textContent = text;
        overlay.style.display = 'flex';

        closeBtn.onclick = () => overlay.style.display = 'none';
        overlay.onclick = (e) => {
            if (e.target === overlay) overlay.style.display = 'none';
        };
    }


    // 初始化卡牌
    renderCards();
});

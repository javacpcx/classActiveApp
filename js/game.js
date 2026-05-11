document.addEventListener("DOMContentLoaded", () => {
    const gameControlDiv = document.getElementById("gameControl");
    const currentPlayerNameSpan = document.getElementById("currentPlayerName");
    const rollDiceBtn = document.getElementById("rollGameDiceBtn");
    const diceResultSpan = document.getElementById("diceResult");

    let players = [];
    let currentPlayerIndex = 0;
    let cellMap = []; 

    let gameConfig = {
        beastCount: 3,
        bridgeCount: 3,
        sandCount: 3,
        waterfallCount: 3,
        streamCount: 3,
        beastStepBack: 3,
        sandSkipTurn: 2,
        bridgeSkipTurn: 1
    };

    let chanceCards = [
        "🎵 唱歌 10 秒",
        "📜 念一句詩",
        "🤸 做一個動作",
        "👏 拍手 5 下",
        "🤪大笑三聲!!",
        "說出三件開心的事"
    ];
    let fateCards = [
        "↩️ 退後 2 步",
        "⏸ 暫停 1 回合",
        "🎁 前進 1 步",
        "🔄 和其他玩家交換位置"
    ];

    //彈窗開關
    document.getElementById("openGameConfigBtn").addEventListener("click", () => {
        document.getElementById("beastCount").value = gameConfig.beastCount;
        document.getElementById("bridgeCount").value = gameConfig.bridgeCount;
        document.getElementById("sandCount").value = gameConfig.sandCount;
        document.getElementById("waterfallCount").value = gameConfig.waterfallCount;
        document.getElementById("streamCount").value = gameConfig.streamCount;
        document.getElementById("beastStepBack").value = gameConfig.beastStepBack;
        document.getElementById("sandSkipTurn").value = gameConfig.sandSkipTurn;
        document.getElementById("bridgeSkipTurn").value = gameConfig.bridgeSkipTurn;
        document.getElementById("gameConfigPopup").style.display = "flex";
    });

    document.getElementById("closeGameConfigBtn").addEventListener("click", () => {
        document.getElementById("gameConfigPopup").style.display = "none";
    });

    document.getElementById("saveGameConfigBtn").addEventListener("click", () => {
        gameConfig.beastCount = parseInt(document.getElementById("beastCount").value);
        gameConfig.bridgeCount = parseInt(document.getElementById("bridgeCount").value);
        gameConfig.sandCount = parseInt(document.getElementById("sandCount").value);
        gameConfig.waterfallCount = parseInt(document.getElementById("waterfallCount").value);
        gameConfig.streamCount = parseInt(document.getElementById("streamCount").value);
        gameConfig.beastStepBack = parseInt(document.getElementById("beastStepBack").value);
        gameConfig.sandSkipTurn = parseInt(document.getElementById("sandSkipTurn").value);
        gameConfig.bridgeSkipTurn = parseInt(document.getElementById("bridgeSkipTurn").value);
        showInfoPopup("✅ 遊戲參數已更新！");
        document.getElementById("gameConfigPopup").style.display = "none";
    });

    // === 選擇模式 ===
    document.querySelectorAll(".mode-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const totalCells = parseInt(btn.dataset.mode);
            window.totalCells = totalCells;
            generateWindingPath(totalCells);
            document.getElementById("gameBoard").style.display = "block";
            document.getElementById("playerSetupPopup").style.display = "flex";
        });
    });

    document.getElementById("confirmPlayersBtn").addEventListener("click", () => {
        const count = parseInt(document.getElementById("playerCount").value);
        initPlayers(count);
        placePlayersOnStart();
        document.getElementById("playerSetupPopup").style.display = "none";
        document.getElementById("gameControl").style.display = "block";
    });

    function initPlayers(count) {
        players = [];
        const icons = ["🐰", "🐢", "🐼", "🦊", "🐱", "🐶"];
        for (let i = 0; i < count; i++) {
            players.push({
                name: `玩家${i + 1}`,
                icon: icons[i % icons.length],
                position: 1,
                skipTurn: 0,
                turns: 0
            });
        }
        currentPlayerIndex = 0;
    }

    function placePlayersOnStart() {
        const cellDivs = document.querySelectorAll(".board-cell");
        const startCell = [...cellDivs].find(div => {
            const num = div.querySelector(".cell-num")?.textContent.trim();
            return num === "1";
        });

        if (startCell) {
            let iconContainer = startCell.querySelector(".player-icon-container");
            if (!iconContainer) {
                iconContainer = document.createElement("div");
                iconContainer.className = "player-icon-container";
                startCell.appendChild(iconContainer);
            }
            iconContainer.innerHTML = "";
            players.forEach((p, idx) => {
                const iconSpan = document.createElement("span");
                iconSpan.textContent = p.icon;
                iconSpan.className = `player-icon player-${p.name} player-color-${idx}`;
                iconContainer.appendChild(iconSpan);
            });
        }
        updatePlayerStatus();
    }

    let isMoving = false;

    // === 擲骰子 ===
    rollDiceBtn.addEventListener("click", () => {
        if (isMoving || players.length === 0) return;
        let player = players[currentPlayerIndex];

        if (player.skipTurn > 0) {
            showInfoPopup(`${player.name} 暫停中，剩餘 ${player.skipTurn} 回合。`, () => {
                player.skipTurn--;
                updatePlayerStatus();
                nextPlayer();
            });
            return;
        }

        const dice1 = Math.floor(Math.random() * 6) + 1;
        const dice2 = Math.floor(Math.random() * 6) + 1;
        const steps = dice1 + dice2;

        document.getElementById("diceIcon1").textContent = `🎲${dice1}`;
        document.getElementById("diceIcon2").textContent = `🎲${dice2}`;
        diceResultSpan.textContent = `${dice1} + ${dice2} = ${steps}`;

        isMoving = true;
        rollDiceBtn.disabled = true;
        rollDiceBtn.classList.add("disabled");

        const targetPos = Math.min(window.totalCells, player.position + steps);
        animateMoveToTarget(player, targetPos);
    });

    function animateMoveToTarget(player, targetPos) {
        let moveInterval = setInterval(() => {
            if (player.position >= targetPos) {
                clearInterval(moveInterval);
                checkEvent(player, () => {
                    if (player.position === window.totalCells) {
                        triggerWin(player);
                        gameControlDiv.style.display = "none";
                        return;
                    }
                    player.turns++;
                    refreshAllActiveCells();
                    updatePlayerStatus();
                    nextPlayer();
                });
            } else {
                player.position++;
                movePlayerIcon(player);
            }
        }, 400);
    }

    function nextPlayer() {
        currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
        currentPlayerNameSpan.textContent = players[currentPlayerIndex].name;
        isMoving = false;
        rollDiceBtn.disabled = false;
        rollDiceBtn.classList.remove("disabled");
    }

    function movePlayerIcon(player) {
        document.querySelectorAll(`.player-${player.name}`).forEach(e => e.remove());
        const cellDivs = document.querySelectorAll(".board-cell");
        const targetCell = [...cellDivs].find(div => {
            const num = div.querySelector(".cell-num")?.textContent.trim();
            return num === player.position.toString();
        });

        if (targetCell) {
            let iconContainer = targetCell.querySelector(".player-icon-container");
            if (!iconContainer) {
                iconContainer = document.createElement("div");
                iconContainer.className = "player-icon-container";
                targetCell.appendChild(iconContainer);
            }
            const sameCellPlayers = players.filter(p => p.position === player.position);
            iconContainer.innerHTML = ""; 
            sameCellPlayers.forEach(p => {
                const iconSpan = document.createElement("span");
                iconSpan.textContent = p.icon;
                iconSpan.className = `player-icon player-${p.name} player-color-${players.indexOf(p)}`;
                iconContainer.appendChild(iconSpan);
            });
        }
        refreshAllActiveCells();
    }

    function checkEvent(player, onComplete) {
        const cell = cellMap.find(c => c.index === player.position);
        if (!cell || !cell.event) {
            if (onComplete) onComplete();
            return;
        }

        let ev = cell.event.type;
        switch (ev) {
            case "猛獸":
                showInfoPopup(`${player.name} 遇到猛獸 🐯！退後 ${gameConfig.beastStepBack} 格！`, () => {
                    player.position = Math.max(1, player.position - gameConfig.beastStepBack);
                    movePlayerIcon(player);
                    if (onComplete) onComplete();
                });
                break;
            case "斷橋":
                showInfoPopup(`${player.name} 遇到斷橋 🌉！暫停 ${gameConfig.bridgeSkipTurn} 回合`, () => {
                    player.skipTurn = gameConfig.bridgeSkipTurn;
                    if (onComplete) onComplete();
                });
                break;
            case "沙坑":
                showInfoPopup(`${player.name} 掉進沙坑 🏖！暫停 ${gameConfig.sandSkipTurn} 回合`, () => {
                    player.skipTurn = gameConfig.sandSkipTurn;
                    if (onComplete) onComplete();
                });
                break;
            case "瀑布":
                drawChanceCard(player, onComplete);
                break;
            case "溪流":
                drawFateCard(player, onComplete);
                break;
            default:
                if (onComplete) onComplete();
        }
    }

    function drawChanceCard(player, onComplete) {
        const card = chanceCards[Math.floor(Math.random() * chanceCards.length)];
        showCardPopup("機會卡", `${player.name} 抽到：${card}`, () => {
            if (onComplete) onComplete();
        });
    }

    function drawFateCard(player, onComplete) {
        const card = fateCards[Math.floor(Math.random() * fateCards.length)];
        showCardPopup("命運卡", `${player.name} 抽到：${card}`, () => {
            if (card.includes("退後")) player.position = Math.max(1, player.position - 2);
            if (card.includes("前進")) player.position = Math.min(window.totalCells, player.position + 1);
            if (card.includes("暫停")) player.skipTurn = 1;
            if (card.includes("交換")) {
                const others = players.filter(p => p !== player);
                if (others.length > 0) {
                    const target = others[Math.floor(Math.random() * others.length)];
                    const tmp = player.position;
                    player.position = target.position;
                    target.position = tmp;
                    movePlayerIcon(target);
                }
            }
            movePlayerIcon(player);
            if (onComplete) onComplete();
        });
    }

    function refreshAllActiveCells() {
        const cellDivs = document.querySelectorAll(".board-cell");
        cellDivs.forEach(cell => {
            [...cell.classList].forEach(cn => {
                if (cn.startsWith("player-cell-")) cell.classList.remove(cn);
            });
        });
        players.forEach((p, idx) => {
            const targetCell = [...cellDivs].find(div => {
                const num = div.querySelector(".cell-num")?.textContent.trim();
                return num === p.position.toString();
            });
            if (targetCell) {
                targetCell.classList.add(`player-cell-${idx + 1}`);
            }
        });
    }

    document.getElementById("saveGameBtn").addEventListener("click", () => {
        const state = { players, currentPlayerIndex, totalCells: window.totalCells, cellMap };
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "paradiseRoadSave.json";
        a.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById("loadGameBtn").addEventListener("click", () => {
        document.getElementById("loadGameFile").click();
    });

    document.getElementById("loadGameFile").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => {
            const state = JSON.parse(e.target.result);
            players = state.players;
            currentPlayerIndex = state.currentPlayerIndex;
            window.totalCells = state.totalCells;
            cellMap = state.cellMap;
            regenerateBoardFromCellMap();
            setTimeout(() => {
                players.forEach(p => movePlayerIcon(p));
                updatePlayerStatus();
                document.getElementById("gameBoard").style.display = "block";
                document.getElementById("gameControl").style.display = "block";
                showInfoPopup("✅ 遊戲狀態已載入！");
            }, 400);
        };
        reader.readAsText(file);
    });

    function showCardPopup(type, message, onConfirm) {
        document.getElementById("cardTitle").textContent = type;
        document.getElementById("cardMessage").textContent = message;
        document.getElementById("cardPopup").style.display = "flex";
        const closeBtn = document.getElementById("closeCardBtn");
        const newBtn = closeBtn.cloneNode(true);
        closeBtn.parentNode.replaceChild(newBtn, closeBtn);
        newBtn.addEventListener("click", () => {
            document.getElementById("cardPopup").style.display = "none";
            if (onConfirm) onConfirm();
        });
    }

    document.getElementById("closeCardBtn").addEventListener("click", () => {
        document.getElementById("cardPopup").style.display = "none";
    });

    document.getElementById("saveCardList").addEventListener("click", () => {
        const chanceItems = document.querySelectorAll("#chanceCardList li");
        const fateItems = document.querySelectorAll("#fateCardList li");
        const chanceCards = [...chanceItems].map(li => li.childNodes[0].textContent.trim());
        const fateCards = [...fateItems].map(li => li.childNodes[0].textContent.trim());
        const data = { chanceCards, fateCards };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "cards.json";
        a.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById("loadCardList").addEventListener("click", () => {
        document.getElementById("cardFileInput").click();
    });

    document.getElementById("cardFileInput").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => {
            try {
                const data = JSON.parse(e.target.result);
                chanceCards = data.chanceCards || [];
                fateCards = data.fateCards || [];
                const chanceEditor = document.getElementById("chanceCardEditor");
                const fateEditor = document.getElementById("fateCardEditor");
                if (chanceEditor) chanceEditor.value = chanceCards.join("\n");
                if (fateEditor) fateEditor.value = fateCards.join("\n");
                renderCardManager();
                showInfoPopup("✅ 卡牌已載入！");
            } catch (err) {
                showInfoPopup("❌ 讀取卡牌時發生錯誤，請確認檔案格式！");
            }
        };
        reader.readAsText(file);
    });

    document.getElementById("openCardManagerBtn").addEventListener("click", () => {
        renderCardManager();
        document.getElementById("cardManagerPopup").style.display = "flex";
    });

    document.getElementById("closeCardManagerBtn").addEventListener("click", () => {
        document.getElementById("cardManagerPopup").style.display = "none";
    });

    function renderCardManager() {
        const chanceContainer = document.getElementById("chanceCardList");
        const fateContainer = document.getElementById("fateCardList");
        if (!chanceContainer || !fateContainer) return;
        chanceContainer.innerHTML = "";
        fateContainer.innerHTML = "";
        chanceCards.forEach((card, idx) => {
            const li = document.createElement("li");
            li.className = "list-group-item d-flex justify-content-between align-items-center";
            li.textContent = card;
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-sm btn-danger";
            delBtn.textContent = "刪除";
            delBtn.addEventListener("click", () => {
                chanceCards.splice(idx, 1);
                renderCardManager();
            });
            li.appendChild(delBtn);
            chanceContainer.appendChild(li);
        });
        fateCards.forEach((card, idx) => {
            const li = document.createElement("li");
            li.className = "list-group-item d-flex justify-content-between align-items-center";
            li.textContent = card;
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-sm btn-danger";
            delBtn.textContent = "刪除";
            delBtn.addEventListener("click", () => {
                fateCards.splice(idx, 1);
                renderCardManager();
            });
            li.appendChild(delBtn);
            fateContainer.appendChild(li);
        });
    }

    document.getElementById("addChanceCardBtn").addEventListener("click", () => {
        const newCard = prompt("輸入新的機會卡內容：");
        if (newCard && newCard.trim()) {
            chanceCards.push(newCard.trim());
            renderCardManager();
        }
    });

    document.getElementById("addFateCardBtn").addEventListener("click", () => {
        const newCard = prompt("輸入新的命運卡內容：");
        if (newCard && newCard.trim()) {
            fateCards.push(newCard.trim());
            renderCardManager();
        }
    });

    function generateWindingPath(totalCells) {
        const container = document.getElementById("boardContainer");
        container.innerHTML = "";
        const fragment = document.createDocumentFragment();
        const containerWidth = container.offsetWidth || 1024;
        let cellSize;
        if (totalCells <= 50) cellSize = 95;
        else if (totalCells <= 75) cellSize = 80;
        else cellSize = 65;
        const gap = 5;
        const step = cellSize + gap;
        const minPerRow = 5;
        let maxPerRow = Math.floor(containerWidth / step);
        if (maxPerRow < minPerRow) maxPerRow = minPerRow;
        const totalRows = Math.ceil(totalCells / maxPerRow);
        const boardHeight = totalRows * step;
        container.style.height = `${boardHeight}px`;

        const eventTypes = [
            { icon: "🐯", type: "猛獸", count: gameConfig.beastCount },
            { icon: "🌉", type: "斷橋", count: gameConfig.bridgeCount },
            { icon: "🏖", type: "沙坑", count: gameConfig.sandCount },
            { icon: "💧", type: "瀑布", count: gameConfig.waterfallCount },
            { icon: "🌊", type: "溪流", count: gameConfig.streamCount }
        ];

        cellMap = [];
        const tempEventMap = new Map();
        eventTypes.forEach(ev => {
            let placed = 0;
            while (placed < ev.count) {
                const randIdx = Math.floor(Math.random() * (totalCells - 2)) + 2;
                if (!tempEventMap.has(randIdx)) {
                    tempEventMap.set(randIdx, ev);
                    placed++;
                }
            }
        });

        let x = gap, y = boardHeight - step, direction = 1, countInRow = 0;
        for (let i = 1; i <= totalCells; i++) {
            const cell = document.createElement("div");
            cell.className = "board-cell";
            cell.style.cssText = `width:${cellSize}px;height:${cellSize}px;position:absolute;left:${x}px;top:${y}px;`;
            const numSpan = document.createElement("div");
            numSpan.className = "cell-num";
            numSpan.textContent = i;
            cell.appendChild(numSpan);
            const ev = tempEventMap.get(i);
            if (ev) {
                const evSpan = document.createElement("span");
                evSpan.textContent = ev.icon;
                evSpan.style.cssText = "position:absolute;font-size:20px;bottom:2px;right:2px;";
                cell.appendChild(evSpan);
                cell.dataset.event = ev.type;
            }
            cellMap.push({ index: i, event: ev || null });
            fragment.appendChild(cell);
            x += direction * step;
            countInRow++;
            if (countInRow >= maxPerRow) {
                direction *= -1;
                y -= step;
                countInRow = 0;
                x = direction === 1 ? gap : (maxPerRow - 1) * step + gap;
            }
        }
        container.appendChild(fragment);
    }

    function makeDraggable(el) {
        let offsetX = 0, offsetY = 0, isDragging = false;
        el.addEventListener("mousedown", e => {
            isDragging = true;
            offsetX = e.clientX - el.offsetLeft;
            offsetY = e.clientY - el.offsetTop;
            el.style.zIndex = 9999;
        });
        document.addEventListener("mousemove", e => {
            if (!isDragging) return;
            el.style.left = `${e.clientX - offsetX}px`;
            el.style.top = `${e.clientY - offsetY}px`;
        });
        document.addEventListener("mouseup", () => isDragging = false);
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (document.getElementById("gameBoard").style.display === "block") {
                regenerateBoardFromCellMap();
                players.forEach(p => movePlayerIcon(p));
            }
        }, 250);
    });

    makeDraggable(document.getElementById("gameControl"));

    // === 重新開始/退出遊戲 ===
    document.getElementById("exitGameBtn").addEventListener("click", () => {
        if (!confirm("確定要結束目前遊戲並重新開始嗎？未儲存的進度將會遺失。")) return;

        // 重置狀態
        players = [];
        currentPlayerIndex = 0;
        cellMap = [];
        window.totalCells = 0;
        isMoving = false;

        // UI 切換
        document.getElementById("gameBoard").style.display = "none";
        document.getElementById("gameControl").style.display = "none";
        document.getElementById("playerStatus").innerHTML = "";
        
        // 重置按鈕狀態
        rollDiceBtn.disabled = false;
        rollDiceBtn.classList.remove("disabled");

        // 回到模式選擇畫面 (也就是天堂路頁籤初始狀態)
        showInfoPopup("遊戲已重置，請重新選擇模式。");
    });

    document.getElementById("openSettingsBtn").addEventListener("click", () => {
        document.getElementById("settingsPopup").style.display = "flex";
    });
    document.getElementById("closeSettingsBtn").addEventListener("click", () => {
        document.getElementById("settingsPopup").style.display = "none";
    });

    function triggerWin(player) {
        const winPopup = document.createElement("div");
        winPopup.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);display:flex;justify-content:center;align-items:center;z-index:5000;";
        winPopup.innerHTML = `<div style="background:white;padding:30px;border-radius:15px;font-size:2rem;text-align:center;">🏆 ${player.name} 獲勝！<br><br><button id="closeWinPopup" style="font-size:1.2rem;padding:10px 20px;">關閉</button></div>`;
        document.body.appendChild(winPopup);
        document.getElementById("closeWinPopup").addEventListener("click", () => winPopup.remove());
        triggerFireworks();
    }

    function updatePlayerStatus() {
        const container = document.getElementById("playerStatus");
        container.innerHTML = players.map((p, i) => `
            <div class="status-entry player-${i}">
                <strong>${p.name}</strong> ${i === currentPlayerIndex ? "🎲" : ""}<br/>
                🎯 位置：${p.position}<br/>
                ⏸️ 暫停：${p.skipTurn || 0} 回合<br/>
                🔁 回合數：${p.turns || 0}
            </div>
        `).join("");
    }

    function showInfoPopup(message, onClose) {
        const popup = document.createElement("div");
        popup.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:9999;";
        popup.innerHTML = `<div style="background:white;padding:25px 30px;border-radius:10px;font-size:1.2rem;text-align:center;max-width:350px">${message}<br><br><button id="closeInfoPopup" class="btn btn-warning btn-lg" style="padding:6px 16px;font-size:1rem;">關閉</button></div>`;
        document.body.appendChild(popup);
        document.getElementById("closeInfoPopup").addEventListener("click", () => {
            popup.remove();
            if (onClose) onClose();
        });
    }

    function regenerateBoardFromCellMap() {
        const container = document.getElementById("boardContainer");
        container.innerHTML = "";
        const fragment = document.createDocumentFragment();
        const totalCells = window.totalCells || 50;
        let cellSize = totalCells <= 50 ? 95 : (totalCells <= 75 ? 80 : 65);
        const gap = 5, step = cellSize + gap, containerWidth = container.offsetWidth || 1024;
        let maxPerRow = Math.max(5, Math.floor(containerWidth / step));
        const boardHeight = Math.ceil(totalCells / maxPerRow) * step;
        container.style.height = `${boardHeight}px`;

        let x = gap, y = boardHeight - step, direction = 1, countInRow = 0;
        for (let i = 1; i <= totalCells; i++) {
            const cell = document.createElement("div");
            cell.className = "board-cell";
            cell.style.cssText = `width:${cellSize}px;height:${cellSize}px;position:absolute;left:${x}px;top:${y}px;`;
            const numSpan = document.createElement("div");
            numSpan.className = "cell-num";
            numSpan.textContent = i;
            cell.appendChild(numSpan);
            const cellData = cellMap.find(c => c.index === i);
            if (cellData && cellData.event) {
                const evSpan = document.createElement("span");
                evSpan.textContent = cellData.event.icon;
                evSpan.style.cssText = "position:absolute;font-size:20px;bottom:2px;right:2px;";
                cell.appendChild(evSpan);
                cell.dataset.event = cellData.event.type;
            }
            fragment.appendChild(cell);
            x += direction * step;
            countInRow++;
            if (countInRow >= maxPerRow) {
                direction *= -1;
                y -= step;
                countInRow = 0;
                x = direction === 1 ? gap : (maxPerRow - 1) * step + gap;
            }
        }
        container.appendChild(fragment);
    }
});

(function () {
    const panel = document.getElementById('playerStatus');
    if (!panel) return;
    try {
        const pos = JSON.parse(localStorage.getItem('paradise.playerStatus.pos') || 'null');
        if (pos) { panel.style.left = pos.left + 'px'; panel.style.top = pos.top + 'px'; }
    } catch (e) {}
    const handle = panel.querySelector('.ps-header') || panel;
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    const onMove = (ev) => {
        if (!dragging) return;
        const p = ev.touches ? ev.touches[0] : ev;
        let left = Math.min(Math.max(0, origLeft + p.clientX - startX), window.innerWidth - panel.offsetWidth);
        let top = Math.min(Math.max(0, origTop + p.clientY - startY), window.innerHeight - panel.offsetHeight);
        panel.style.left = left + 'px'; panel.style.top = top + 'px';
    };
    const onUp = () => {
        dragging = false;
        document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp);
        localStorage.setItem('paradise.playerStatus.pos', JSON.stringify({ left: panel.offsetLeft, top: panel.offsetTop }));
    };
    handle.addEventListener('mousedown', (ev) => {
        dragging = true; startX = ev.clientX; startY = ev.clientY;
        origLeft = panel.offsetLeft; origTop = panel.offsetTop;
        document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp);
    });
})();

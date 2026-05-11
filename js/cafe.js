document.addEventListener("DOMContentLoaded", () => {
    const rowInput = document.getElementById("rowCount");
    const colInput = document.getElementById("colCount");
    const generateBtn = document.getElementById("generateSeatsBtn");
    const cafeContainer = document.getElementById("cafeSeatsContainer");

    const labelInput = document.getElementById("labelInput");
    const addLabelBtn = document.getElementById("addLabelBtn");
    const clearLabelsBtn = document.getElementById("clearLabelsBtn");
    const shuffleBtn = document.getElementById("shuffleSeatsBtn");
    const saveConfigBtn = document.getElementById("saveConfigBtn");
    const loadConfigBtn = document.getElementById("loadConfigBtn");
    const printBtn = document.getElementById("printSeatsBtn");
    const horseshoeBtn = document.getElementById("horseshoeBtn");
    const coffeeTableBtn = document.getElementById("coffeeTableBtn");
    const configFileInput = document.getElementById("cafeConfigFile");
    const scaleBtn = document.getElementById("scaleSelectedBtn");
    const resetScaleBtn = document.getElementById("resetScaleBtn");

    let seatNumbers = [];
    let labels = [];

    // ✅ 動態座位大小
    function getSeatSize(total) {
        if (total <= 60) {
            return { size: 60, font: 18 };
        } else if (total <= 150) {
            const ratio = (150 - total) / 90;
            const size = 30 + ratio * 30;
            const font = 10 + ratio * 8;
            return { size, font };
        } else {
            return { size: 30, font: 10 };
        }
    }

    function getMinSeatSize() {
        return { size: 30, font: 10 };
    }

    // ✅ 產生座位
    generateBtn.addEventListener("click", () => {
        const rows = parseInt(rowInput.value);
        const cols = parseInt(colInput.value);
        seatNumbers = Array.from({ length: rows * cols }, (_, i) => i + 1);
        renderSeats(rows, cols);
    });

    // ✅ 渲染座位
    function renderSeats(rows, cols) {
        cafeContainer.innerHTML = "";
        const startX = 50, startY = 50;
        const { size, font } = getSeatSize(seatNumbers.length);

        seatNumbers.forEach((num, index) => {
            const seat = document.createElement("div");
            seat.classList.add("cafe-seat");
            seat.id = `seat-${num}`;
            seat.textContent = num;
            seat.style.width = `${size}px`;
            seat.style.height = `${size}px`;
            seat.style.fontSize = `${font}px`;

            const col = index % cols;
            const row = Math.floor(index / cols);
            seat.style.left = `${startX + col * (size + 10)}px`;
            seat.style.top = `${startY + row * (size + 10)}px`;

            cafeContainer.appendChild(seat);
            makeDraggable(seat);
        });

        labels.forEach((lbl, idx) => {
            const lblDiv = document.createElement("div");
            lblDiv.classList.add("label-box");
            lblDiv.textContent = lbl;
            lblDiv.style.left = `${startX + idx * 100}px`;
            lblDiv.style.top = `${rows * (size + 10) + 100}px`;
            cafeContainer.appendChild(lblDiv);
            makeDraggable(lblDiv);
        });
    }

    // ✅ 放大/還原選中座位
    scaleBtn.addEventListener("click", () => {
        const selectedSeats = cafeContainer.querySelectorAll(".cafe-seat.selected");
        selectedSeats.forEach(seat => {
            seat.classList.add("scaled");
        });
    });

    resetScaleBtn.addEventListener("click", () => {
        const allSeats = cafeContainer.querySelectorAll(".cafe-seat");
        allSeats.forEach(seat => {
            seat.classList.remove("scaled");
        });
    });

    // ✅ 單一拖曳
    function makeDraggable(el) {
        let offsetX = 0, offsetY = 0, isDragging = false;

        el.addEventListener("mousedown", (e) => {
            if (selectedSeats.includes(el)) return; // 群組拖曳另外處理
            isDragging = true;
            offsetX = e.clientX - el.offsetLeft;
            offsetY = e.clientY - el.offsetTop;
            el.style.zIndex = 1000;
        });

        document.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            el.style.left = `${e.clientX - offsetX}px`;
            el.style.top = `${e.clientY - offsetY}px`;
        });

        document.addEventListener("mouseup", () => {
            isDragging = false;
            el.style.zIndex = "";
        });
    }

    // ✅ 添加標示
    addLabelBtn.addEventListener("click", () => {
        const lbl = labelInput.value.trim();
        if (!lbl) return;
        labels.push(lbl);
        labelInput.value = "";

        const lblDiv = document.createElement("div");
        lblDiv.classList.add("label-box");
        lblDiv.textContent = lbl;
        lblDiv.style.left = `50px`;
        lblDiv.style.top = `${100 + labels.length * 50}px`;
        cafeContainer.appendChild(lblDiv);
        makeDraggable(lblDiv);
    });

    clearLabelsBtn.addEventListener("click", () => {
        labels = [];
        renderSeats(parseInt(rowInput.value), parseInt(colInput.value));
    });

    shuffleBtn.addEventListener("click", () => {
        seatNumbers = seatNumbers.sort(() => Math.random() - 0.5);
        const seatDivs = cafeContainer.querySelectorAll(".cafe-seat");
        seatNumbers.forEach((num, idx) => {
            if (seatDivs[idx]) seatDivs[idx].textContent = num;
        });
    });

    saveConfigBtn.addEventListener("click", () => {
        const seats = [];
        document.querySelectorAll(".cafe-seat").forEach(seat => {
            seats.push({
                id: seat.id,
                number: seat.textContent,
                left: seat.style.left,
                top: seat.style.top,
                width: seat.style.width,
                height: seat.style.height,
                fontSize: seat.style.fontSize
            });
        });

        const labelData = [];
        document.querySelectorAll(".label-box").forEach(lbl => {
            labelData.push({
                text: lbl.textContent,
                left: lbl.style.left,
                top: lbl.style.top
            });
        });

        const config = {
            seats,
            labels: labelData
        };

        const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "cafeSeatsConfig.json";
        link.click();
        URL.revokeObjectURL(url);
    });


    loadConfigBtn.addEventListener("click", () => {
        configFileInput.click();
    });

    configFileInput.addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (evt) {
            try {
                const config = JSON.parse(evt.target.result);

                // 清空容器
                cafeContainer.innerHTML = "";

                // 還原座位
                config.seats.forEach(s => {
                    const seat = document.createElement("div");
                    seat.classList.add("cafe-seat");
                    seat.id = s.id;
                    seat.textContent = s.number;
                    seat.style.left = s.left;
                    seat.style.top = s.top;
                    seat.style.width = s.width;
                    seat.style.height = s.height;
                    seat.style.fontSize = s.fontSize;
                    cafeContainer.appendChild(seat);
                    makeDraggable(seat);
                });

                // 還原標示
                config.labels.forEach(lbl => {
                    const lblDiv = document.createElement("div");
                    lblDiv.classList.add("label-box");
                    lblDiv.textContent = lbl.text;
                    lblDiv.style.left = lbl.left;
                    lblDiv.style.top = lbl.top;
                    cafeContainer.appendChild(lblDiv);
                    makeDraggable(lblDiv);
                });

            } catch (err) {
                alert("❌ 配置檔案格式錯誤！");
            } finally {
                // ✅ 修正：重置 value，確保第二次載入同檔案會觸發
                configFileInput.value = "";
            }
        };
        reader.readAsText(file);
    });



    printBtn.addEventListener("click", () => {
        window.print();
    });

    // ✅ ㄇ字排列
    horseshoeBtn.addEventListener("click", () => arrangeMShape());

    function arrangeMShape() {
        const total = seatNumbers.length;
        if (total === 0) return;

        const blocks = parseInt(prompt(`請輸入要分成幾個區塊 (至少3)`, "3"));
        if (!blocks || blocks < 3) return;

        const perBlock = Math.ceil(total / blocks);
        const { size, font } = getMinSeatSize();
        const gap = size + 5;

        const startX = 100;
        const startY = 100;
        let currentIndex = 0;

        // 左邊
        currentIndex = placeAdaptiveBlock(seatNumbers, currentIndex, perBlock, startX, startY, "vertical");

        // 中間上邊區塊
        const middleBlocks = blocks - 2;
        const leftCols = Math.ceil(perBlock / 5);
        let topOffsetX = startX + leftCols * gap + gap;

        for (let mb = 0; mb < middleBlocks && currentIndex < total; mb++) {
            currentIndex = placeAdaptiveBlock(seatNumbers, currentIndex, perBlock, topOffsetX, startY, "horizontal");
            // 計算橫向矩形寬度 (3:5比例)
            const rowsTmp = Math.ceil(Math.sqrt(perBlock * 3 / 5));
            const colsTmp = Math.ceil(perBlock / rowsTmp);
            topOffsetX += colsTmp * gap + gap;
        }

        // 右邊
        placeAdaptiveBlock(seatNumbers, currentIndex, perBlock, topOffsetX, startY, "vertical");
    }

    function placeAdaptiveBlock(list, startIndex, blockSize, baseX, baseY, type = "vertical") {
        const { size, font } = getMinSeatSize();
        const gap = size + 5;
        let current = startIndex;

        let rows, cols;
        if (type === "vertical") {
            rows = 5;
            cols = Math.ceil(blockSize / rows);
        } else if (type === "horizontal") {
            rows = Math.ceil(Math.sqrt(blockSize * 3 / 5));
            cols = Math.ceil(blockSize / rows);
        } else {
            rows = 5;
            cols = Math.ceil(blockSize / rows);
        }

        for (let r = 0; r < rows && current < startIndex + blockSize && current < list.length; r++) {
            for (let c = 0; c < cols && current < startIndex + blockSize && current < list.length; c++) {
                const num = list[current++];
                const seat = document.getElementById(`seat-${num}`);
                if (!seat) continue;

                const x = baseX + c * gap;
                const y = baseY + r * gap;

                seat.style.width = `${size}px`;
                seat.style.height = `${size}px`;
                seat.style.fontSize = `${font}px`;
                seat.style.left = `${x}px`;
                seat.style.top = `${y}px`;

                makeDraggable(seat);
            }
        }
        return current;
    }

    // ✅ 咖啡桌排列
    coffeeTableBtn.addEventListener("click", () => arrangeCoffeeTables());

    function arrangeCoffeeTables() {
        const perTable = parseInt(prompt("幾人一桌？", "4"));
        if (!perTable || perTable <= 0) return;

        const total = seatNumbers.length;
        const tables = Math.ceil(total / perTable);

        const containerW = cafeContainer.offsetWidth;
        const { size, font } = getMinSeatSize();
        const radius = 50;
        const circleGap = 150;

        let startX = 100;
        let startY = 100;
        let currentX = startX;
        let currentY = startY;

        for (let t = 0; t < tables; t++) {
            const tableSeats = seatNumbers.slice(t * perTable, t * perTable + perTable);

            if (currentX + radius * 2 > containerW - 100) {
                currentX = startX;
                currentY += circleGap;
            }

            const centerX = currentX + radius;
            const centerY = currentY;

            tableSeats.forEach((num, i) => {
                const seat = document.getElementById(`seat-${num}`);
                if (!seat) return;

                const angle = (2 * Math.PI / perTable) * i;
                const x = centerX + radius * Math.cos(angle) - size / 2;
                const y = centerY + radius * Math.sin(angle) - size / 2;

                seat.style.width = `${size}px`;
                seat.style.height = `${size}px`;
                seat.style.fontSize = `${font}px`;
                seat.style.left = `${x}px`;
                seat.style.top = `${y}px`;

                makeDraggable(seat);
            });

            currentX += circleGap;
        }
    }

    // ✅ 框選 + 群組拖曳
    let isSelecting = false;
    let selectionBox = null;
    let selectionStart = { x: 0, y: 0 };
    let selectedSeats = [];
    let isDraggingGroup = false;
    let dragStart = { x: 0, y: 0 };
    let seatStartPositions = [];

    cafeContainer.addEventListener("mousedown", (e) => {
        if (e.target.classList.contains("cafe-seat") && selectedSeats.includes(e.target)) {
            // 群組拖曳
            isDraggingGroup = true;
            dragStart = { x: e.clientX, y: e.clientY };

            seatStartPositions = selectedSeats.map(seat => {
                const rect = seat.getBoundingClientRect();
                const parentRect = cafeContainer.getBoundingClientRect();
                return {
                    seat,
                    left: rect.left - parentRect.left,
                    top: rect.top - parentRect.top
                };
            });
        } else {
            // 框選模式
            isSelecting = true;
            const rect = cafeContainer.getBoundingClientRect();
            selectionStart = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            selectionBox = document.createElement("div");
            selectionBox.classList.add("selection-box");
            selectionBox.style.left = `${selectionStart.x}px`;
            selectionBox.style.top = `${selectionStart.y}px`;
            cafeContainer.appendChild(selectionBox);

            selectedSeats.forEach(s => s.classList.remove("selected"));
            selectedSeats = [];
        }
    });

    cafeContainer.addEventListener("mousemove", (e) => {
        if (isSelecting && selectionBox) {
            const rect = cafeContainer.getBoundingClientRect();
            const currentX = e.clientX - rect.left;
            const currentY = e.clientY - rect.top;

            const x = Math.min(currentX, selectionStart.x);
            const y = Math.min(currentY, selectionStart.y);
            const w = Math.abs(currentX - selectionStart.x);
            const h = Math.abs(currentY - selectionStart.y);
            selectionBox.style.left = `${x}px`;
            selectionBox.style.top = `${y}px`;
            selectionBox.style.width = `${w}px`;
            selectionBox.style.height = `${h}px`;

            const boxRect = selectionBox.getBoundingClientRect();
            document.querySelectorAll(".cafe-seat").forEach(seat => {
                if (isSeatInSelection(seat, boxRect)) {
                    seat.classList.add("selected");
                    if (!selectedSeats.includes(seat)) selectedSeats.push(seat);
                } else {
                    seat.classList.remove("selected");
                    selectedSeats = selectedSeats.filter(s => s !== seat);
                }
            });
        }

        if (isDraggingGroup) {
            const dx = e.clientX - dragStart.x;
            const dy = e.clientY - dragStart.y;
            seatStartPositions.forEach(({ seat, left, top }) => {
                seat.style.left = `${left + dx}px`;
                seat.style.top = `${top + dy}px`;
            });
        }
    });

    document.addEventListener("mouseup", () => {
        isSelecting = false;
        if (selectionBox) {
            selectionBox.remove();
            selectionBox = null;
        }
        isDraggingGroup = false;
    });

    function isSeatInSelection(seat, boxRect) {
        const seatRect = seat.getBoundingClientRect();
        return !(
            seatRect.right < boxRect.left ||
            seatRect.left > boxRect.right ||
            seatRect.bottom < boxRect.top ||
            seatRect.top > boxRect.bottom
        );
    }
});

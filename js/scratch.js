// /js/scratch.js
(() => {
    const LS_KEY = 'scratchItems.v1';

    // DOM 參照
    const gridEl = document.getElementById('scratchGrid');
    const playView = document.getElementById('scratchPlayView');
    const editView = document.getElementById('scratchEditView');
    const tbody = document.getElementById('scratchEditBody');

    const rowsEl = document.getElementById('scratchRows');
    const colsEl = document.getElementById('scratchCols');

    const btnEdit = document.getElementById('scratchEditModeBtn');
    const btnReturn = document.getElementById('scratchReturnBtn');

    const btnBuild = document.getElementById('scratchBuildGridBtn');
    const btnFill = document.getElementById('scratchFillRandomBtn');
    const btnReveal = document.getElementById('scratchRevealAllBtn');
    const btnReset = document.getElementById('scratchResetBtn');

    const btnAdd = document.getElementById('scratchAddItemBtn');
    const btnSave = document.getElementById('scratchSaveItemsBtn');
    const btnExport = document.getElementById('scratchExportBtn');
    const inputImport = document.getElementById('scratchImportInput');

    // ---- 資料處理 ----
    function loadItems() {
        try {
            const raw = localStorage.getItem(LS_KEY);
            if (!raw) return [];
            const arr = JSON.parse(raw);
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            console.warn(e);
            return [];
        }
    }

    function saveItems(items) {
        localStorage.setItem(LS_KEY, JSON.stringify(items));
    }

    // 預設載入 scratch.json
    async function loadDefaultScratch() {
        try {
            if (!localStorage.getItem(LS_KEY)) {
                const res = await fetch('/data/scratch.json');
                if (!res.ok) throw new Error('無法讀取 scratch.json');
                const data = await res.json();
                if (Array.isArray(data)) {
                    localStorage.setItem(LS_KEY, JSON.stringify(data));
                    console.log('已載入預設 scratch.json');
                }
            }
        } catch (e) {
            console.warn('載入 scratch.json 失敗:', e);
        }
    }

    // ---- 編輯表格 CRUD ----
    function renderEditor() {
        const items = loadItems();
        tbody.innerHTML = '';
        items.forEach((it, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
        <td>${idx + 1}</td>
        <td><input class="form-control form-control-sm" value="${it.title || ''}" data-k="title"></td>
        <td><textarea class="form-control form-control-sm" rows="2" data-k="content">${it.content || ''}</textarea></td>
        <td><input class="form-control form-control-sm" value="${it.image || ''}" data-k="image" placeholder="https://..."></td>
        <td><input type="number" min="1" class="form-control form-control-sm" value="${it.weight || 1}" data-k="weight"></td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-act="dup">複製</button>
          <button class="btn btn-sm btn-outline-danger" data-act="del">刪除</button>
        </td>`;

            tr.querySelectorAll('input,textarea').forEach(inp => {
                inp.addEventListener('input', () => {
                    const key = inp.dataset.k;
                    items[idx][key] = (key === 'weight') ? Number(inp.value || 1) : inp.value;
                });
            });

            tr.querySelector('[data-act="dup"]').addEventListener('click', () => {
                items.splice(idx + 1, 0, { ...items[idx] });
                saveItems(items);
                renderEditor();
            });

            tr.querySelector('[data-act="del"]').addEventListener('click', () => {
                items.splice(idx, 1);
                saveItems(items);
                renderEditor();
            });

            tbody.appendChild(tr);
        });
    }

    btnAdd?.addEventListener('click', () => {
        const items = loadItems();
        items.push({ title: '新項目', content: '請輸入內容', image: '', weight: 1 });
        saveItems(items);
        renderEditor();
    });

    btnSave?.addEventListener('click', () => {
        alert('已儲存到瀏覽器（localStorage）。');
    });

    btnExport?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(loadItems(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `scratch_items_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
    });

    inputImport?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const arr = JSON.parse(reader.result);
                if (!Array.isArray(arr)) throw new Error('JSON 應為陣列');
                arr.forEach(it => { if (typeof it.weight !== 'number' || it.weight <= 0) it.weight = 1; });
                saveItems(arr);
                renderEditor();
                alert('匯入成功！');
            } catch (err) { alert('匯入失敗：' + err.message); }
        };
        reader.readAsText(f);
    });

    // ---- 模式切換 ----
    btnEdit?.addEventListener('click', async () => {
        playView.style.display = 'none';
        editView.style.display = '';
        await loadDefaultScratch();
        renderEditor();
    });

    btnReturn?.addEventListener('click', () => {
        editView.style.display = 'none';
        playView.style.display = '';
    });

    // ---- 遊玩格子 & 遮罩 ----
    function buildGrid(r, c) {
        gridEl.innerHTML = '';
        gridEl.style.setProperty('grid-template-columns', `repeat(${c}, minmax(140px,1fr))`);
        const n = r * c;
        for (let i = 0; i < n; i++) {
            const card = document.createElement('div');
            card.className = 'scratch-card';
            card.dataset.index = i;
            card.innerHTML = `
        <div class="scratch-content"></div>
        <div class="scratch-mask"><canvas></canvas></div>
      `;
            gridEl.appendChild(card);
        }
        resetMasks();
    }

    function resetMasks() {
        gridEl.querySelectorAll('.scratch-mask').forEach(mask => {
            const canvas = mask.querySelector('canvas');
            const dpr = window.devicePixelRatio || 1;
            const rect0 = mask.getBoundingClientRect();
            canvas.width = Math.max(1, Math.floor(rect0.width * dpr));
            canvas.height = Math.max(1, Math.floor(rect0.height * dpr));
            const ctx = canvas.getContext('2d');

            // 塗滿遮罩
            ctx.fillStyle = '#bfc3cb';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'destination-out';

            let drawing = false;
            const brush = Math.max(18, Math.round(28 * dpr));

            const getPos = (ev) => {
                const rect = mask.getBoundingClientRect();
                const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
                const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
                return { x: (clientX - rect.left) * dpr, y: (clientY - rect.top) * dpr };
            };

            const draw = (ev) => {
                if (!drawing) return;
                const { x, y } = getPos(ev);
                ctx.beginPath();
                ctx.arc(x, y, brush, 0, Math.PI * 2);
                ctx.fill();
            };

            canvas.onmousedown = (e) => { drawing = true; draw(e); };
            canvas.onmousemove = draw;
            canvas.onmouseup = () => { drawing = false; };
            canvas.onmouseleave = () => { drawing = false; };
            canvas.ontouchstart = (e) => { drawing = true; draw(e); };
            canvas.ontouchmove = (e) => { draw(e); e.preventDefault(); };
            canvas.ontouchend = () => { drawing = false; };
        });
    }

    function revealAll() {
        gridEl.querySelectorAll('.scratch-mask canvas').forEach(cv => {
            const ctx = cv.getContext('2d');
            ctx.clearRect(0, 0, cv.width, cv.height);
        });
    }

    // ---- 將項目填入格子 ----
    const SCRATCH_FALLBACKS = ["再接再勵", "下次再來", "銘謝惠顧", "搓了個寂寞"];

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function fillGridRandom() {
        const r = Number(rowsEl.value || 3), c = Number(colsEl.value || 3);
        const n = r * c;
        const items = loadItems();
        if (items.length === 0) { alert('請先於「編輯模式」新增至少一個項目'); return; }

        const picks = [];
        for (let i = 0; i < items.length && i < n; i++) {
            picks.push(items[i]);
        }
        while (picks.length < n) {
            const text = SCRATCH_FALLBACKS[Math.floor(Math.random() * SCRATCH_FALLBACKS.length)];
            picks.push({ title: text, content: '', image: '', weight: 1 });
        }
        shuffle(picks);

        const cards = Array.from(gridEl.querySelectorAll('.scratch-card'));
        cards.forEach((card, i) => {
            const it = picks[i];
            const area = card.querySelector('.scratch-content');
            area.innerHTML = `
        ${it.image ? `<img src="${it.image}" alt="">` : ''}
        <h6 class="mb-1">${it.title || ''}</h6>
        <div>${it.content || ''}</div>
      `;
            if (!card.querySelector('.scratch-badge')) {
                const b = document.createElement('div');
                b.className = 'scratch-badge';
                b.textContent = `#${i + 1} 刮開看看`;
                card.appendChild(b);
            } else {
                card.querySelector('.scratch-badge').textContent = `#${i + 1} 刮開看看`;
            }
        });

        resetMasks();
    }

    // ---- 控制按鈕 ----
    btnBuild?.addEventListener('click', () => {
        const r = Math.max(1, Number(rowsEl.value || 3));
        const c = Math.max(1, Number(colsEl.value || 3));
        buildGrid(r, c);
    });
    btnFill?.addEventListener('click', fillGridRandom);
    btnReveal?.addEventListener('click', revealAll);
    btnReset?.addEventListener('click', resetMasks);

    // ---- 初始化 ----
    document.addEventListener('DOMContentLoaded', async () => {
        await loadDefaultScratch();
        if (gridEl) {
            buildGrid(Number(rowsEl.value || 3), Number(colsEl.value || 3));
        }
    });

})();

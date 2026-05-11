let scoreboard = [];

document.addEventListener("DOMContentLoaded", function () {
    // 初始化畫面
    renderScoreboard();

    // 改用 JS 綁定事件，避免 inline onclick 被 CSP 擋住
    document.getElementById("addTeamBtn").addEventListener("click", addTeam);
    document.getElementById("resetAllBtn").addEventListener("click", resetAll);
    document.getElementById("exportJsonBtn").addEventListener("click", exportJSON);
    document.getElementById("importJsonInput").addEventListener("change", importJSON);
});

function renderScoreboard() {
    const tbody = document.getElementById("scoreboardBody");
    tbody.innerHTML = "";

    // 1️⃣ 找出最高分
    const maxScore = scoreboard.length > 0 ? Math.max(...scoreboard.map(t => t.score)) : 0;

    scoreboard.forEach((entry, index) => {
        const row = document.createElement("tr");

        // 2️⃣ 如果這隊是最高分，加上 Bootstrap 高亮樣式
        if (entry.score === maxScore && maxScore !== 0) {
            row.classList.add("table-warning"); // 你也可以改成 table-warning 或 bg-highlight
        }

        const nameTd = document.createElement("td");
        nameTd.textContent = entry.name;

        const scoreTd = document.createElement("td");
        scoreTd.textContent = entry.score;

        const plus1Btn = createButton("+1", "btn-success", () => adjustScore(index, 1));
        const plus5Btn = createButton("+5", "btn-primary", () => adjustScore(index, 5));
        const minus1Btn = createButton("-1", "btn-warning", () => adjustScore(index, -1));
        const minus5Btn = createButton("-5", "btn-dark", () => adjustScore(index, -5));
        const resetBtn = createButton("重設", "btn-danger", () => resetScore(index));

        const rowEl = [nameTd, scoreTd, plus1Btn, plus5Btn, minus1Btn, minus5Btn, resetBtn].map(wrapTd);
        rowEl.forEach(td => row.appendChild(td));
        tbody.appendChild(row);
    });
}


function createButton(text, btnClass, onClick) {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.className = `btn ${btnClass} btn-sm`;
    btn.addEventListener("click", onClick);
    return btn;
}

function wrapTd(el) {
    const td = document.createElement("td");
    td.appendChild(el);
    return td;
}

function addTeam() {
    const input = document.getElementById("teamInput");
    const name = input.value.trim();

    if (name === "") return;

    // 先檢查是否重複，再加入
    if (scoreboard.some(team => team.name === name)) {
        alert("此名稱已存在！");
        return;
    }

    scoreboard.push({ name, score: 0 });
    input.value = "";
    renderScoreboard();
}


function adjustScore(index, amount) {
    scoreboard[index].score += amount;
    renderScoreboard();
}

function resetScore(index) {
    scoreboard[index].score = 0;
    renderScoreboard();
}

function resetAll() {
    scoreboard.forEach(entry => entry.score = 0);
    renderScoreboard();
}

function exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(scoreboard));
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "scoreboard.json");
    dlAnchor.click();
}

function importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            scoreboard = JSON.parse(e.target.result);
            renderScoreboard();
        } catch (err) {
            alert("匯入失敗：格式錯誤");
        }
    };
    reader.readAsText(file);
}

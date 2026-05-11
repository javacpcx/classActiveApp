let startTime = 0;
let elapsedTime = 0;
let timerInterval;
let isRunning = false;
let laps = [];

const display = document.getElementById("stopwatchDisplay");
const lapList = document.getElementById("lapList");
const startBtn = document.getElementById("startStopBtn");
const resetBtn = document.getElementById("resetBtn");
const lapBtn = document.getElementById("lapBtn");

function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    const centiseconds = Math.floor((ms % 1000) / 10).toString().padStart(2, '0');
    return `${minutes}:${seconds}.${centiseconds}`;
}

function updateDisplay() {
    display.textContent = formatTime(elapsedTime);
}

function startStopwatch() {
    if (isRunning) {
        clearInterval(timerInterval);
        isRunning = false;
        startBtn.textContent = "開始";
    } else {
        startTime = Date.now() - elapsedTime;
        timerInterval = setInterval(() => {
            elapsedTime = Date.now() - startTime;
            updateDisplay();
        }, 10);
        isRunning = true;
        startBtn.textContent = "暫停";
    }
}

function resetStopwatch() {
    clearInterval(timerInterval);
    isRunning = false;
    startTime = 0;
    elapsedTime = 0;
    laps = [];
    updateDisplay();
    lapList.innerHTML = "";
    startBtn.textContent = "開始";
}

function recordLap() {
    if (!isRunning) return;
    const lapTime = formatTime(elapsedTime);
    laps.push(lapTime);
    const li = document.createElement("li");
    li.textContent = `圈數 ${laps.length}: ${lapTime}`;
    lapList.appendChild(li);
}

document.addEventListener("DOMContentLoaded", () => {
    updateDisplay();
    startBtn.addEventListener("click", startStopwatch);
    resetBtn.addEventListener("click", resetStopwatch);
    lapBtn.addEventListener("click", recordLap);
});
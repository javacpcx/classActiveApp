// === 強化版 meditbreath.js ===
let breathInterval = null;
let currentInterval = null;
let breathAudio = new Audio("/audio/beep.mp3");
breathAudio.volume = 0.5;

let backgroundMusic = new Audio();
backgroundMusic.loop = true;
backgroundMusic.volume = 0.4;

const patternMap = {
  "x1 - 4, 7, 8": [4, 7, 8],
  "x1.5 - 6, 11, 12": [6, 11, 12],
  "x2 - 8, 14, 16": [8, 14, 16],
  "x2.5 - 10, 18, 20": [10, 18, 20],
  "x3 - 12, 21, 24": [12, 21, 24],
  "x3.5 - 14, 25, 28": [14, 25, 28],
  "x4 - 16, 28, 32": [16, 28, 32],
  "x4.5 - 18, 32, 36": [18, 32, 36],
  "x5 - 20, 35, 40": [20, 35, 40],
  "x5.5 - 22, 39, 44": [22, 39, 44],
  "x6 - 24, 42, 48": [24, 42, 48],
  "x6.5 - 26, 46, 52": [26, 46, 52],
  "x7 - 28, 49, 56": [28, 49, 56],
  "x7.5 - 30, 53, 60": [30, 53, 60],
  "x8 - 32, 56, 64": [32, 56, 64],
  "x8.5 - 34, 60, 68": [34, 60, 68],
  "x9 - 36, 63, 72": [36, 63, 72]
};

const durationMap = {
  "Keep on going": Infinity,
  "3 mins only": 180,
  "5 mins only": 300,
  "10 mins only": 600,
  "20 mins only": 1200,
  "30 mins only": 1800
};

const musicMap = {
  "無背景音樂": "",
  "古琴": "/audio/mountainsguqin.mp3",
  "白噪音": "/audio/white-noise.mp3",
  "流水聲": "/audio/river.mp3",
  "風鈴聲": "/audio/wind-bell.mp3",
  "森林聲": "/audio/white-noise-birdsong.mp3"
};

function playBeep() {
  breathAudio.currentTime = 0;
  breathAudio.play();
}

function updateBreathCircleState(state, time) {
  const circle = document.querySelector(".breath-circle");
  if (!circle) return;
  circle.classList.remove("inhale", "hold", "exhale");
  circle.style.transitionDuration = `${time}s`;
  if (state) circle.classList.add(state);
}

function startBreathing() {
  stopBreathing();

  const pattern = document.getElementById("breathPattern").value;
  const duration = document.getElementById("breathDuration").value;
  const [inhale, hold, exhale] = patternMap[pattern] || [4, 7, 8];
  const totalTime = durationMap[duration];
  const display = document.getElementById("breathDisplay");
  let elapsed = 0;

  // 背景音樂播放
  const selectedMusic = document.getElementById("musicSelect")?.value;
  const musicSrc = musicMap[selectedMusic] || "";
  if (musicSrc) {
    backgroundMusic.src = musicSrc;
    backgroundMusic.play();
  }

  document.getElementById("startBreathBtn").disabled = true;
  document.getElementById("stopBreathBtn").disabled = false;

  function runPhase(label, time, stateClass, nextPhase) {
    let count = time;
    display.innerText = `${label}, ${count}`;
    playBeep();
    updateBreathCircleState(stateClass, time);

    currentInterval = setInterval(() => {
      count--;
      elapsed++;
      if (elapsed >= totalTime) {
        stopBreathing();
        return;
      }
      if (count <= 0) {
        clearInterval(currentInterval);
        nextPhase();
      } else {
        display.innerText = `${label}, ${count}`;
        playBeep();
      }
    }, 1000);
  }

  function cycle() {
    runPhase("Breath In", inhale, "inhale", () => {
      runPhase("Hold", hold, "hold", () => {
        runPhase("Breath Out", exhale, "exhale", cycle);
      });
    });
  }

  cycle();
  breathInterval = true;
}

function stopBreathing() {
  if (currentInterval) {
    clearInterval(currentInterval);
    currentInterval = null;
  }
  breathInterval = false;
  document.getElementById("startBreathBtn").disabled = false;
  document.getElementById("stopBreathBtn").disabled = true;
  document.getElementById("breathDisplay").innerText = "Stopped";
  updateBreathCircleState(null);
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
}

document.getElementById("startBreathBtn").addEventListener("click", startBreathing);
document.getElementById("stopBreathBtn").addEventListener("click", stopBreathing);

document.getElementById("volumeSlider")?.addEventListener("input", (e) => {
  breathAudio.volume = parseFloat(e.target.value);
});

["breathPattern", "breathDuration"].forEach(id => {
  document.getElementById(id).addEventListener("change", () => {
    if (!document.getElementById("startBreathBtn").disabled) return;
    startBreathing();
  });
});

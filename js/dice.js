document.addEventListener("DOMContentLoaded", () => {
  const dice1 = document.getElementById("dice1");
  const dice2 = document.getElementById("dice2");
  const rollBtn = document.getElementById("rollDiceBtn");

  if (rollBtn) {
    rollBtn.addEventListener("click", () => {
      // 先加旋轉動畫
      dice1.classList.add("spin");
      dice2.classList.add("spin");

      // 擲骰子動畫 1 秒後顯示結果
      setTimeout(() => {
        dice1.classList.remove("spin");
        dice2.classList.remove("spin");

        // 隨機 1~6
        const result1 = Math.floor(Math.random() * 6) + 1;
        const result2 = Math.floor(Math.random() * 6) + 1;

        // 更新顯示
        dice1.textContent = getDiceEmoji(result1);
        dice2.textContent = getDiceEmoji(result2);
      }, 1000);
    });
  }

  // 將數字對應骰子圖案（可以換成圖片或 emoji）
  function getDiceEmoji(num) {
    const diceEmoji = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
    return diceEmoji[num - 1];
  }
});

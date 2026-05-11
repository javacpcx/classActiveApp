// 產生煙火
    function triggerFireworks() {
        const fwContainer = document.getElementById("fireworks");

        // 擴大粒子數量
        const particleCount = 1800;

        for (let i = 0; i < particleCount; i++) {
            const fw = document.createElement("div");
            fw.classList.add("firework");

            // 隨機顏色
            fw.style.background = getRandomColor();

            // 範圍從 -400~+400 px，擴大煙火範圍
            const range = 10000;
            fw.style.setProperty("--x", `${Math.random() * range - range / 2}px`);
            fw.style.setProperty("--y", `${Math.random() * range - range / 2}px`);

            // 加到畫面
            fwContainer.appendChild(fw);

            // 粒子動畫完後刪除
            setTimeout(() => fw.remove(), 2000);
        }
    }
    


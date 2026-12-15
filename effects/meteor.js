(function () {

window.effects = window.effects || {};

window.effects.meteor = function () {

    /* ------------------------------
       Canvas（隕石本体のみ）
    ------------------------------ */
    const canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "9999";

    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    /* ------------------------------
       テーマ判定（爆発色分け）
    ------------------------------ */
    const theme = document.body.className;

    let boomColorMain, boomColorSub;

    if (theme === "theme-game") {
        boomColorMain = "255,200,0";   // 派手な暖色
        boomColorSub  = "255,120,0";
    } else {
        boomColorMain = "255,230,150"; // 落ち着いた暖色
        boomColorSub  = "255,180,120";
    }

    /* ------------------------------
       隕石の色（既存）
    ------------------------------ */
    let coreColor1, coreColor2, coreColor3;
    let tailColor1, tailColor2;

    if (theme === "theme-game") {
        coreColor1 = "rgba(255,200,0,1)";
        coreColor2 = "rgba(255,120,0,1)";
        coreColor3 = "rgba(255,50,0,1)";
        tailColor1 = "rgba(255,120,0,0.9)";
        tailColor2 = "rgba(255,50,0,0)";
    } else {
        coreColor1 = "rgba(255,230,150,1)";
        coreColor2 = "rgba(255,180,120,1)";
        coreColor3 = "rgba(255,120,80,1)";
        tailColor1 = "rgba(255,180,120,0.8)";
        tailColor2 = "rgba(255,120,80,0)";
    }

    /* ------------------------------
       発生位置
    ------------------------------ */
    let startX, startY;
    if (Math.random() < 0.5) {
        startX = Math.random() * canvas.width;
        startY = -20;
    } else {
        startX = -20;
        startY = Math.random() * canvas.height;
    }

    const angle = Math.PI / 4;
    const speed = 14 + Math.random() * 10;

    const size = 6 + Math.random() * 6;
    const length = 80 + Math.random() * 120;

    let x = startX;
    let y = startY;

    let opacity = 0;
    let fadeOut = false;

    /* ------------------------------
       ★ CSS 爆発（光＋破片）
    ------------------------------ */
    function explodeCSS(exX, exY) {

        /* 光の球 */
        const boom = document.createElement("div");
        boom.className = "meteor-explosion";
        boom.style.left = (exX - 60) + "px";
        boom.style.top = (exY - 60) + "px";

        boom.style.setProperty("--boom-main", boomColorMain);
        boom.style.setProperty("--boom-sub", boomColorSub);

        document.body.appendChild(boom);

        /* 破片（8方向） */
        for (let i = 0; i < 8; i++) {
            const p = document.createElement("div");
            p.className = "meteor-piece";

            const angle = (Math.PI * 2) * (i / 8);
            const dist = 80 + Math.random() * 40;

            p.style.left = exX + "px";
            p.style.top = exY + "px";

            p.style.setProperty("--px", Math.cos(angle) * dist + "px");
            p.style.setProperty("--py", Math.sin(angle) * dist + "px");
            p.style.setProperty("--boom-main", boomColorMain);

            document.body.appendChild(p);

            setTimeout(() => p.remove(), 450);
        }

        /* 光の球削除 */
        setTimeout(() => boom.remove(), 500);
    }

    /* ------------------------------
       隕石アニメーション
    ------------------------------ */
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const grad = ctx.createLinearGradient(
            x, y,
            x - length, y - length
        );
        grad.addColorStop(0, coreColor1.replace("1)", opacity + ")"));
        grad.addColorStop(0.3, coreColor2.replace("1)", opacity * 0.8 + ")"));
        grad.addColorStop(1, tailColor2);

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - length, y - length);
        ctx.strokeStyle = grad;
        ctx.lineWidth = size;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, size * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = coreColor1.replace("1)", opacity + ")");
        ctx.shadowColor = coreColor2.replace("1)", opacity + ")");
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.shadowBlur = 0;

        x += Math.cos(angle) * speed;
        y += Math.sin(angle) * speed;

        if (!fadeOut) {
            opacity += 0.05;
            if (opacity >= 1) fadeOut = true;
        } else {
            opacity -= 0.02;
        }

        /* ★ 着弾 → 爆発 → Canvas削除 */
        if (x > canvas.width || y > canvas.height) {
            explodeCSS(x, y);
            canvas.remove();
            return;
        }

        if (opacity <= 0) {
            canvas.remove();
            return;
        }

        requestAnimationFrame(animate);
    }

    animate();
};

})();

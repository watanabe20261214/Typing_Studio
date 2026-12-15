(function () {

window.effects = window.effects || {};

window.effects.rain = function () {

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

    // ★ 発生位置（右下がり → 上辺＋左辺）
    let startX, startY;
    if (Math.random() < 0.5) {
        startX = Math.random() * canvas.width;
        startY = -20;
    } else {
        startX = -20;
        startY = Math.random() * canvas.height;
    }

    const angle = Math.PI * 0.6; // 35°
    const speed = 16 + Math.random() * 12;

    const size = 2 + Math.random() * 2;
    const length = 60 + Math.random() * 100;

    let x = startX;
    let y = startY;

    let opacity = 0;
    let fadeOut = false;

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // ★ 尾（白→青→透明）
        const grad = ctx.createLinearGradient(
            x, y,
            x - Math.cos(angle) * length,
            y - Math.sin(angle) * length
        );
        grad.addColorStop(0, `rgba(255,255,255,${opacity})`);
        grad.addColorStop(0.4, `rgba(200,220,255,${opacity * 0.7})`);
        grad.addColorStop(1, `rgba(200,220,255,0)`);

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(
            x - Math.cos(angle) * length,
            y - Math.sin(angle) * length
        );
        ctx.strokeStyle = grad;
        ctx.lineWidth = size;
        ctx.lineCap = "round";
        ctx.stroke();

        // ★ 本体（強い白光）
        ctx.beginPath();
        ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${opacity})`;
        ctx.fill();

        // ★ 移動
        x += Math.cos(angle) * speed;
        y += Math.sin(angle) * speed;

        // ★ フェードイン → フェードアウト
        if (!fadeOut) {
            opacity += 0.05;
            if (opacity >= 1) fadeOut = true;
        } else {
            opacity -= 0.02;
        }

        if (opacity <= 0 || x > canvas.width || y > canvas.height) {
            canvas.remove();
            return;
        }

        requestAnimationFrame(animate);
    }

    animate();
};

})();

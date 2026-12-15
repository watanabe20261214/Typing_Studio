(function () {

window.effects = window.effects || {};

window.effects.fireworks = function () {

    // ★ Canvas を生成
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

    // ★ 打ち上げ位置（下辺からランダム）
    let x = Math.random() * canvas.width;
    let y = canvas.height + 20;

    // ★ 打ち上げ速度
    const launchSpeed = 8 + Math.random() * 4;

    // ★ 爆発位置（中ほど〜上方）
    const explodeY = canvas.height * (0.25 + Math.random() * 0.4);

    // ★ 虹アニメの色相（HSL）
    let hue = Math.floor(Math.random() * 360); // 開始色
    const hueSpeed = 4 + Math.random() * 4;    // 色相の流れ速度

    // ★ 爆発形状（ランダム）
    const shapes = ["circle", "ring", "star", "scatter"];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];

    // ★ 爆発粒子
    const particles = [];
    const particleCount = 40 + Math.random() * 40;

    // ★ 爆発全体の透明度（1 → 0）
    let explosionAlpha = 1;

    // ★ 軌跡
    const trail = [];

    let exploded = false;

    function createParticles() {
        for (let i = 0; i < particleCount; i++) {

            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;

            let vx = Math.cos(angle) * speed;
            let vy = Math.sin(angle) * speed;

            // 星形
            if (shape === "star") {
                const starAngle = Math.floor(Math.random() * 5) * (Math.PI * 2 / 5);
                vx = Math.cos(starAngle) * speed;
                vy = Math.sin(starAngle) * speed;
            }

            // リング
            if (shape === "ring") {
                const ringSpeed = 3 + Math.random() * 1;
                vx = Math.cos(angle) * ringSpeed;
                vy = Math.sin(angle) * ringSpeed;
            }

            particles.push({
                x: x,
                y: y,
                vx: vx,
                vy: vy,
                size: 2 + Math.random() * 2
            });
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!exploded) {
            // ★ 打ち上げ中
            y -= launchSpeed;

            // 軌跡を追加（最大10点）
            trail.push({ x: x, y: y });
            if (trail.length > 10) trail.shift();

            // 軌跡を描画（極薄）
            ctx.lineWidth = 1;
            for (let i = 0; i < trail.length - 1; i++) {
                const t1 = trail[i];
                const t2 = trail[i + 1];
                const alpha = (i / trail.length) * 0.1;

                ctx.strokeStyle = `hsla(${hue}, 100%, 70%, ${alpha})`;
                ctx.beginPath();
                ctx.moveTo(t1.x, t1.y);
                ctx.lineTo(t2.x, t2.y);
                ctx.stroke();
            }

            // 打ち上げ点
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${hue}, 100%, 70%, 1)`;
            ctx.fill();

            if (y <= explodeY) {
                exploded = true;
                createParticles();
            }

        } else {
            // ★ 爆発中（色相は虹アニメ、透明度は爆発全体で管理）
            hue = (hue + hueSpeed) % 360;

            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

                ctx.fillStyle = `hsla(${hue}, 100%, 70%, ${explosionAlpha})`;
                ctx.fill();
            });

            // ★ 爆発全体の透明度を均一に減らす
            explosionAlpha -= 0.02;

            // ★ 終了判定
            if (explosionAlpha <= 0) {
                canvas.remove();
                return;
            }
        }

        requestAnimationFrame(animate);
    }

    animate();
};

})();

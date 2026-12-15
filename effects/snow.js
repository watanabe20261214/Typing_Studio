(function () {
    window.effects = window.effects || {};

    const snowColors = [
        "rgba(255,255,255,0.9)",
        "rgba(230,230,240,0.9)",
        "rgba(200,210,230,0.9)",
        "rgba(180,190,210,0.9)"
    ];

    window.effects.snow = function () {
        const el = document.createElement("div");

        el.style.position = "fixed";
        el.style.left = Math.random() * window.innerWidth + "px";
        el.style.top = "-20px";
        el.style.width = el.style.height = (3 + Math.random() * 3) + "px";
        el.style.borderRadius = "50%";
        el.style.background = snowColors[Math.floor(Math.random() * snowColors.length)];
        el.style.pointerEvents = "none";
        el.style.zIndex = "9999";

        document.body.appendChild(el);

        let y = -20;
        let x = parseFloat(el.style.left);
        let fallSpeed = 1 + Math.random() * 2;
        let sway = Math.random() * 2; // 揺れ幅
        let swaySpeed = 0.02 + Math.random() * 0.03; // 揺れ速度
        let angle = Math.random() * Math.PI;

        function fall() {
            y += fallSpeed;
            angle += swaySpeed;
            x += Math.sin(angle) * sway; // ゆらゆら

            el.style.top = y + "px";
            el.style.left = x + "px";

            if (y < window.innerHeight) {
                requestAnimationFrame(fall);
            } else {
                el.remove();
            }
        }

        fall();
    };
})();

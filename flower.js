(function () {
    window.effects = window.effects || {};

    const petalColors = [
        "#ffd6e8",
        "#ffbcd4",
        "#ffe6f0",
        "#fff0f6"
    ];

    window.effects.flower = function () {
        const el = document.createElement("div");

        el.style.position = "fixed";
        el.style.left = Math.random() * window.innerWidth + "px";
        el.style.top = "-30px";
        el.style.width = (10 + Math.random() * 6) + "px";
        el.style.height = (14 + Math.random() * 8) + "px";
        el.style.background = petalColors[Math.floor(Math.random() * petalColors.length)];
        el.style.borderRadius = "50% 50% 50% 0"; // 花びらっぽい形
        el.style.pointerEvents = "none";
        el.style.zIndex = "9999";

        document.body.appendChild(el);

        let y = -30;
        let x = parseFloat(el.style.left);
        let fallSpeed = 1.5 + Math.random() * 2;
        let sway = 2 + Math.random() * 2;
        let swaySpeed = 0.02 + Math.random() * 0.03;
        let angle = Math.random() * Math.PI;
        let rotate = 0;

        function fall() {
            y += fallSpeed;
            angle += swaySpeed;
            x += Math.sin(angle) * sway;
            rotate += 1;

            el.style.top = y + "px";
            el.style.left = x + "px";
            el.style.transform = `rotate(${rotate}deg)`;

            if (y < window.innerHeight) {
                requestAnimationFrame(fall);
            } else {
                el.remove();
            }
        }

        fall();
    };
})();

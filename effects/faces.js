(function () {

    window.effects = window.effects || {};

    const faces = [
        "( ･ω･)",
        "( ﾟДﾟ)",
        "( ´∀｀)",
        "(・∀・)",
        "(´･ω･`)",
        "(ﾟ∀ﾟ)",
        "(￣ー￣)",
        "(；´Д｀)",
        "( ﾟдﾟ )",
        "(^q^)"
    ];

    const colors = [
        "#FFD700", // 金
        "#FF6B6B", // 赤
        "#6BCBFF", // 青
        "#A0FF6B", // 緑
        "#FFB86B", // オレンジ
        "#D96BFF"  // 紫
    ];

window.effects.faces = function () {

    const el = document.createElement("div");

    // ランダム顔文字
    el.textContent = faces[Math.floor(Math.random() * faces.length)];

    // 見た目
    el.style.position = "fixed";
    el.style.left = Math.random() * window.innerWidth + "px";
    el.style.top = "-30px";
    el.style.color = colors[Math.floor(Math.random() * colors.length)];
    el.style.fontSize = (16 + Math.random() * 10) + "px";
    el.style.pointerEvents = "none";
    el.style.zIndex = "9999";
    el.style.whiteSpace = "nowrap";

    document.body.appendChild(el);

    let y = -30;
    let speed = 2 + Math.random() * 3;

    function fall() {
        y += speed;
        el.style.top = y + "px";

        if (y < window.innerHeight) {
            requestAnimationFrame(fall);
        } else {
            el.remove();
        }
    }

    fall();
};

})();

/* ============================================================
   Game テーマ専用エフェクト（CLEAR / GAME OVER / COMBO / OK / NEXT）
============================================================ */

/* -------------------------------------
   共通：エフェクト生成関数（完全安定版）
------------------------------------- */
function createEffect(text, color, duration = 800, extraStyles = {}, isRainbow = false) {
    const el = document.createElement("div");
    el.className = "ts-game-effect";
    el.innerText = text;

    try {
        if (isRainbow) {
            el.style.color = "transparent";

            el.style.background =
                "linear-gradient(90deg, #ff8fb1, #ffd28f, #fff48f, #a8ff8f, #8ff8ff, #8fb1ff, #d28fff)";
            el.style.webkitBackgroundClip = "text";
            el.style.backgroundClip = "text";

            el.style.backgroundSize = "400% 400%";
            el.style.animation = "rainbowFlow 2.5s linear infinite";

            el.style.filter = "drop-shadow(0 0 18px rgba(255,255,255,0.95))";
        } else {
            el.style.setProperty("color", color);
            el.style.setProperty(
                "text-shadow",
                `0 0 20px ${color}, 0 0 40px ${color}, 0 0 80px ${color}`
            );
        }

        Object.entries(extraStyles).forEach(([key, value]) => {
            el.style.setProperty(key.replace(/[A-Z]/g, m => "-" + m.toLowerCase()), value);
        });

    } catch (e) {
        console.warn("Effect style error:", e);
    }

    document.body.appendChild(el);

    setTimeout(() => el.classList.add("fade-out"), duration - 300);
    setTimeout(() => el.remove(), duration);
}

/* -------------------------------------
   CPM ランク（COMBO と OK 共通）
------------------------------------- */
function getComboColorByCpm(cpm) {

    if (cpm >= 750) {
        return { color: "rainbow", rainbow: true };
    }
    if (cpm >= 650) {
        return { color: "white", rainbow: false };
    }
    if (cpm >= 550) {
        return { color: "#ff8fb1", rainbow: false };
    }
    if (cpm >= 450) {
        return { color: "#ff8080", rainbow: false };
    }
    if (cpm >= 350) {
        return { color: "#ffd28f", rainbow: false };
    }
    if (cpm >= 250) {
        return { color: "#fff48f", rainbow: false };
    }
    if (cpm >= 150) {
        return { color: "#8ff8ff", rainbow: false };
    }

    return { color: "rgba(120,190,255,1)", rainbow: false };
}

/* -------------------------------------
   CLEAR
------------------------------------- */
function showClearEffect() {
    createEffect(
        "CLEAR!",
        "rgba(120,190,255,1)",
        900,
        {
            "font-size": "72px",
            "font-weight": "700",
            "transform": "translate(-50%, -50%) scale(1.2)"
        }
    );
}

/* -------------------------------------
   GAME OVER
------------------------------------- */
function showGameOverEffect() {
    createEffect(
        "GAME OVER",
        "rgba(255,120,120,1)",
        1000,
        {
            "font-size": "80px",
            "font-weight": "900",
            "letter-spacing": "4px",
            "transform": "translate(-50%, -50%) scale(1.3)"
        }
    );
}

/* -------------------------------------
   OK（ストーリーは NEXT、連続は CPM ランク）
------------------------------------- */
function showOkEffect(isStoryMode = false, cpm = null) {

    /* -------------------------------------
       ストーリーモード：NEXT
    ------------------------------------- */
    if (isStoryMode) {
        createEffect(
            "NEXT",
            "rgba(120,190,255,1)",
            500,
            {
                "font-size": "40px",
                "font-weight": "700",
                "transform": "translate(-50%, -50%) scale(1.1)"
            }
        );
        return;
    }

    /* -------------------------------------
       GODLIKE 専用：右→中央→左へ流れる
    ------------------------------------- */
if (cpm >= 750) {
    createEffect(
        "GODLIKE",
        "white",
        700,
        {
            "font-size": "48px",
            "font-weight": "900",
            "animation": "okSlide 0.7s ease-out"
        },
        true // ← 虹アニメは維持（色だけ特別）
    );
    return;
}

    /* -------------------------------------
       通常ランク：右→中央→左へ流れる
    ------------------------------------- */
    if (cpm !== null) {

        let word = "OK";
        let color = "rgba(120,190,255,1)";
        let rainbow = false;

        if (cpm >= 650) {
            word = "LEGENDARY";
            color = "white";
        } else if (cpm >= 550) {
            word = "AMAZING";
            color = "#ff8fb1";
        } else if (cpm >= 450) {
            word = "EXCELLENT";
            color = "#ff8080";
        } else if (cpm >= 350) {
            word = "GREAT";
            color = "#ffd28f";
        } else if (cpm >= 250) {
            word = "GOOD";
            color = "#fff48f";
        } else if (cpm >= 150) {
            word = "NICE";
            color = "#8ff8ff";
        }

        createEffect(
            word,
            color,
            700,
            {
                "font-size": "40px",
                "font-weight": "700",
                "animation": "okSlide 0.7s ease-out"
            },
            rainbow
        );

        return;
    }
}

/* -------------------------------------
   COMBO（2回目から発動）※色は CPM 依存
------------------------------------- */
let comboCount = 0;

function showComboEffect(cpm) {
    comboCount++;

    if (comboCount <= 1) return;

    const { color, rainbow } = getComboColorByCpm(cpm);

    createEffect(
        `COMBO ${comboCount}`,
        color,
        700,
        {
            "font-size": "48px",
            "font-weight": "700",
            "top": "25%",
            "animation": "comboPop 0.6s ease-out"
        },
        rainbow
    );
}

/* -------------------------------------
   外部公開API
------------------------------------- */
window.TSGameEffects = {
    showClearEffect,
    showGameOverEffect,
    showComboEffect,
    showOkEffect
};

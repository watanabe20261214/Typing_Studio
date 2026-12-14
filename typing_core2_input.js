// typing_core2_input.js（keydownベース実測＋Shift補正・最新仕様対応版）

/* ------------------------------
   Ctrl+C / Ctrl+V / Ctrl+X / 右クリ / ペーストイベントを無効化
------------------------------ */
document.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (e.ctrlKey && (k === "c" || k === "v" || k === "x")) {
        e.preventDefault();
    }
});
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("paste", e => e.preventDefault());

/* ------------------------------
   ★ 実測打数：keydown（IME判定なし）
------------------------------ */
document.addEventListener("keydown", e => {

    if (!timerStarted) return;
    if (typingArea !== document.activeElement) return;

    // ★ 通常キー
    actualKeyCount++;

    // ★ Shift補正（IME未確定でも単発は拾える）
    if (e.shiftKey) {
        actualKeyCount++;
    }
    
});

let prevText = "";

// ★ 英字入力の keydown でのみ「変更前の文章」を保存する
typingArea.addEventListener("keydown", e => {
    // 半角英字（大文字・小文字）なら prevText を更新
    if ((e.key >= "A" && e.key <= "Z") ||
        (e.key >= "a" && e.key <= "z")) {
        prevText = typingArea.value;
    }
});

document.addEventListener("keyup", e => {

    if (!timerStarted) return;
    if (typingArea !== document.activeElement) return;

    if (e.key === "F7") {
        actualKeyCount++;
        return;
    }

    if (e.key === "F9") {

        const prevChar = prevText[prevText.length - 1];

        // ★ 半角英字なら実測加算
        if (prevChar &&
            ((prevChar >= "A" && prevChar <= "Z") ||
             (prevChar >= "a" && prevChar <= "z"))) {

            actualKeyCount++;

        }

        return;
    }
});


/* ------------------------------
   改行を完全無効化
------------------------------ */
typingArea.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        return false;
    }
});

/* ------------------------------
   入力処理（IME未確定中は無視）
------------------------------ */
typingArea.addEventListener("input", () => {


    // ★ 打鍵エフェクト切り替え
    switch (fallEffect) {
        case "kaomoji":
            effects.faces();
            break;
        case "snow":
            effects.snow();
            effects.snow();
            break;
        case "meteor":
            effects.meteor();
            effects.meteor();
            break;
        case "rain":
            effects.rain();
            effects.rain();
            effects.rain();
            break;
        case "fireworks":
            effects.fireworks();
            break;
        case "flower":
            effects.flower();
            break;
        case "none":
        default:
            // 何もしない
            break;
    }

    if (!currentText) return;

    // ★ 入力開始時の処理
    if (!timerStarted && typingArea.value.length > 0) {
        typingArea.classList.remove("waiting");
        typingArea.placeholder = "";
        timerStarted = true;
        startTime = Date.now();
        startTimer();

        typingArea.style.backgroundColor = "rgba(255, 255, 255, 1)";

        if (document.body.classList.contains("theme-glass")) {
            typingArea.style.color = "black";
            typingArea.style.webkitTextFillColor = "black";
        } else if (document.body.classList.contains("theme-material")) {
            typingArea.style.color = "black";
            typingArea.style.webkitTextFillColor = "black";
        } else if (document.body.classList.contains("theme-game")) {
            typingArea.style.color = "#fff";
            typingArea.style.webkitTextFillColor = "#fff";
            typingArea.style.backgroundColor = "rgba(0, 0, 0, 1)";
        } else if (document.body.classList.contains("theme-minimal")) {
            typingArea.style.color = "black";
            typingArea.style.webkitTextFillColor = "black";
        } else {
            typingArea.style.color = "black";
            typingArea.style.webkitTextFillColor = "black";
        }
    }

    // ★ IME未確定中は処理しない
    if (isComposing) return;

    // ★ Shift補正は keydown に統合したため input 側では何もしない

    handleInput();
});

/* ------------------------------
   ★ バーフラッシュ（赤バー対応）
------------------------------ */
function flashBar() {
    const bg = storyBarFill.style.background;
    const isRed = bg.includes("255, 77, 77");

    storyBarFill.style.animation = isRed
        ? "barFlashRed 0.4s ease-out"
        : "barFlashBlue 0.4s ease-out";

    setTimeout(() => {
        storyBarFill.style.animation = "";
    }, 400);
}

/* ------------------------------
   誤字があるかを判定
------------------------------ */
function hasMistype() {
    if (isComposing) return false;

    const typed = typingArea.value;
    for (let i = 0; i < typed.length; i++) {
        if (typed[i] !== currentText[i]) return true;
    }
    return false;
}

/* ------------------------------
   一致文字数カウント
------------------------------ */
function countMatchedChars(target, input) {
    if (!target || !input) return 0;

    const len = Math.min(target.length, input.length);
    let count = 0;

    for (let i = 0; i < len; i++) {
        if (target[i] === input[i]) {
            count++;
        }
    }
    return count;
}

/* ------------------------------
   変換が必要な文字を含むか？
------------------------------ */
function hasKanjiOrSymbol(text) {
    if (/[一-龯々〆〇]/.test(text)) return true;
    if (/[ァ-ヶ]/.test(text)) return true;
    if (/[ｧ-ﾝﾞﾟ]/.test(text)) return true;
    return false;
}

/* ------------------------------
   入力判定
------------------------------ */
function handleInput() {

    if (!timerStarted || failReason !== null) return;
    if (!currentText) return;

    if (instantFailEnabled && hasMistype()) {

        if (Number(elapsedSec) <= 0) {
            failReason = null;
            timerStarted = false;
            clearInterval(timerInterval);
            resetAll();
            return;
        }

        if (rankSelect.value.endsWith("story")) {
            const matched = countMatchedChars(currentText, typingArea.value);

            failReason = "mistype";
            timerStarted = false;
            clearInterval(timerInterval);

            endStoryMode(false);
            return;
        }

        failReason = "mistype";
        timerStarted = false;
        clearInterval(timerInterval);

        if (modeSelect.value === "single") {
            endSingleMode(false);
        } else if (modeSelect.value === "continuous") {
            endContinuousMode(false);
        }

        return;
    }

    checkTyping();

    /* ------------------------------
       物語モード
    ------------------------------ */
    if (rankSelect.value.endsWith("story")) {

        if (typingArea.value === currentText) {

            const matched = countMatchedChars(currentText, typingArea.value);
            storyMatched += matched;

            setTimeout(flashBar, 10);

            storyRequired += calcRequiredKeys(currentKana) || 0;

            storyCount ++;
            storyActual   += actualKeyCount || 0;
            storyChars    += currentText.length || 0;

            actualKeyCount = 0;
            lastValue = ""; // ★ 次の文のためにリセット

            if (storyIndex + 1 >= storyParts.length) {

                storyIndex++;
                updateStoryProgress();

                timerStarted = false;
                clearInterval(timerInterval);

                endStoryMode();
                return;
            }

            storyIndex++;
            updateStoryProgress();

            if (document.body.classList.contains("theme-game")) {
                TSGameEffects.showOkEffect(true);
            }
            
            loadStorySentence();
        }

        return;
    }

    /* ------------------------------
       一文モード
    ------------------------------ */
    if (modeSelect.value === "single") {
        if (typingArea.value === currentText) {

            setTimeout(flashBar, 10);

            timerStarted = false;
            clearInterval(timerInterval);
            endSingleMode(true);
        }
    }

    /* ------------------------------
       連続モード
    ------------------------------ */
    if (modeSelect.value === "continuous") {
        if (typingArea.value === currentText) {

            const matched = countMatchedChars(currentText, typingArea.value);
            continuousMatched += matched;

            setTimeout(flashBar, 10);

            if (document.body.classList.contains("theme-game")) {
                const now = performance.now();
                const elapsedSec = (now - lastSentenceTime) / 1000;
                lastSentenceTime = now;

                const cpm = Math.floor((currentText.length / elapsedSec) * 60);

                TSGameEffects.showComboEffect(cpm);
                TSGameEffects.showOkEffect(false, cpm);
            }

            continuousCount++;

            const required = calcRequiredKeys(currentKana) || 0;
            continuousRequired += required;

            continuousActual += actualKeyCount;

            continuousChars += currentText.length || 0;

            actualKeyCount = 0;
            lastValue = ""; // ★ 次の文のためにリセット

            loadRandomSentence();
        }
    }
}

/* ------------------------------
   誤字チェック＋現在位置ハイライト
------------------------------ */
function checkTyping() {
    const typed = typingArea.value;
    const matched = countMatchedChars(currentText, typed);

    let html = "";
    for (let i = 0; i < currentText.length; i++) {

        if (i < matched) {
            html += `<span class="correct">${currentText[i]}</span>`;
        } else if (i === matched) {
            html += `<span style="color: blue; font-weight: bold;">${currentText[i]}</span>`;
        } else {
            html += currentText[i];
        }
    }

    originalKana.innerText = currentKana;
    originalText.innerHTML = html;

}

/* ------------------------------
   IME 未確定文字の検知
------------------------------ */
typingArea.addEventListener("compositionstart", () => {
    isComposing = true;
});

typingArea.addEventListener("compositionend", () => {
    isComposing = false;
    handleInput();
});

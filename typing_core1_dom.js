// typing_core1_dom.js（設定記憶完全対応版・最終修正版）
document.body.classList.add("hidden");

/* ------------------------------
   DOM 参照
------------------------------ */
const originalText = document.getElementById("originalText");
const originalKana = document.getElementById("originalKana");
const historyContainer = document.getElementById("historyContainer");
const avgCpmBox = document.getElementById("averageCpm");
const typingArea = document.getElementById("typingArea");
const result = document.getElementById("result");
const rankSelect = document.getElementById("rankSelect");
const modeSelect = document.getElementById("modeSelect");
const modeWrapper = document.getElementById("modeWrapper");
const timerSetting = document.getElementById("timerSetting");
const timerWrapper = document.getElementById("timerWrapper");
const remainingTime = document.getElementById("remainingTime");
const resetBtn = document.getElementById("resetBtn");
const filterDate = document.getElementById("filterDate");
const filterRank = document.getElementById("filterRank");
const filterMode = document.getElementById("filterMode");
const filterGenre = document.getElementById("filterGenre");
const filterReason = document.getElementById("filterReason");
const downloadCsvBtn = document.getElementById("downloadCsvBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const clearAllFiltersBtn = document.getElementById("clearAllFiltersBtn");
const genreSelect = document.getElementById("genreSelect");
const autoResetToggle = document.getElementById("autoResetToggle");
const autoResetDelayWrapper = document.getElementById("autoResetDelayWrapper");
const autoResetDelay = document.getElementById("autoResetDelay");
const storyProgress = document.getElementById("storyProgress");
const filterModeWrapper = document.getElementById("filterModeWrapper");
const storyBarFill = document.getElementById("storyBarFill");
const themeSelect = document.getElementById("themeSelect");
const instantFail = document.getElementById("instantFail");

typingArea.classList.add("waiting");

/* ------------------------------
   状態変数
------------------------------ */
let currentText = "";
let currentKana = "";
let currentGenre = null;

let timerStarted = false;
let startTime = null;
let timerInterval = null;
let actualKeyCount = 0;

let isComposing = false;

let elapsedSec = 0;

let continuousCount = 0;
let continuousRequired = 0;
let continuousActual = 0;
let continuousChars = 0;
let continuousMatched = 0;


let storyCount = 0;
let storyParts = [];
let storyIndex = 0;
let storyRequired = 0;
let storyActual = 0;
let storyChars = 0;
let storyMatched = 0;

let failReason = null;

/* ★ 連続モード：一文開始時刻 */
let lastSentenceTime = performance.now();

let lastValue = "";

let nextSentence = null;        // 連続モード用：次の文
let nextStorySentence = null;   // 物語モード用：次の段落


/* ------------------------------
   打鍵エフェクト設定
------------------------------ */
let fallEffect = localStorage.getItem("fallEffect") || "none";

const fallEffectSelect = document.getElementById("fallEffectSelect");
fallEffectSelect.value = fallEffect;

fallEffectSelect.addEventListener("change", () => {
    fallEffect = fallEffectSelect.value;
    localStorage.setItem("fallEffect", fallEffect);
});

/* ------------------------------
   タイプミス即終了フラグ管理
------------------------------ */

let instantFailEnabled = false;

document.getElementById("instantFail").addEventListener("change", (e) => {
    instantFailEnabled = e.target.checked;
});

/* ------------------------------
   Edge 以外のブラウザを弾く
------------------------------ */
window.addEventListener("DOMContentLoaded", () => {

    const ua = navigator.userAgent;

    // Chromium Edge の判定（最も安全）
    const isEdge = ua.includes("Edg/");

    if (!isEdge) {
        alert("このタイピングアプリは Microsoft Edge 専用です。\n\n" +
              "他ブラウザでは F7 の実測打数が正しく計測できないため、\n" +
              "正確な結果が得られません。\n\n" +
              "Microsoft Edge で開いてください。");
    }
});

/* ============================================================
   ★ DOMContentLoaded（1つに統合）
============================================================ */
window.addEventListener("DOMContentLoaded", () => {

    // ★ タイトル演出開始
    const overlay = document.getElementById("titleOverlay");
    const title = document.getElementById("titleLogo");

    // 1. タイトルを5秒かけてフェードイン
    requestAnimationFrame(() => {
        title.style.opacity = "1";
    });

    // 2. 5秒後にタイトルをフェードアウト
    setTimeout(() => {
        overlay.classList.add("fadeOutTitle");
    }, 1000);

    // 3. 6秒後に白画面をフェードアウト
    setTimeout(() => {
        overlay.classList.add("fadeOutOverlay");
    }, 3000);

    // 4. 7秒後に演出レイヤーを削除
    setTimeout(() => {
        overlay.remove();
    }, 4000);

    /* ------------------------------
       1. テーマ復元（新仕様）
    ------------------------------ */
    const savedTheme = localStorage.getItem("savedTheme") || "glass";
    themeSelect.value = savedTheme;
    document.body.classList.remove(
        "theme-glass", "theme-material", "theme-game", "theme-minimal"
    );
    document.body.classList.add("theme-" + savedTheme);

    /* ------------------------------
       2. ジャンル一覧生成
    ------------------------------ */
    const genres = Object.keys(ALL_GENRES).filter(
    g => g !== "template" && g !== "テンプレート"
);

// ★ すべて
{
    const opt = document.createElement("option");
    opt.value = "すべて";
    opt.textContent = "すべて";
    genreSelect.appendChild(opt);
}

genres.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = g;
    genreSelect.appendChild(opt);
});

    const savedGenre = localStorage.getItem("savedGenre");
    if (savedGenre && genres.includes(savedGenre)) {
        genreSelect.value = savedGenre;
        currentGenre = savedGenre;
    } else {
        currentGenre = genres[0];
        genreSelect.value = currentGenre;
    }

    /* ------------------------------
       3. ランク選択肢生成
    ------------------------------ */
    updateRankOptions();

    /* ------------------------------
       4. ランク復元
    ------------------------------ */
    const savedRank = localStorage.getItem("savedRank");
    const rankExists = [...rankSelect.options].some(opt => opt.value === savedRank);
    if (savedRank && rankExists) {
        rankSelect.value = savedRank;
    } else {
        rankSelect.value = rankSelect.options[0].value;
    }

    /* ------------------------------
       5. モード復元
    ------------------------------ */
    const savedMode = localStorage.getItem("savedMode");
    // ★ savedMode が存在する場合のみ復元
    if (savedMode) {
        modeSelect.value = savedMode;
    }
    const isStory = rankSelect.value.endsWith("story");
    modeWrapper.style.display = isStory ? "none" : "inline";
    timerWrapper.style.display = isStory ? "none" : "inline";

    /* ------------------------------
       6. 制限時間復元
    ------------------------------ */
    const savedTimer = localStorage.getItem("savedTimer");
    if (savedTimer) timerSetting.value = savedTimer;

    /* ------------------------------
       7. 自動リセット設定復元
    ------------------------------ */
    autoResetToggle.checked = localStorage.getItem("savedAutoReset") === "true";
    autoResetDelay.value = localStorage.getItem("savedAutoResetDelay") || 1000;
    autoResetDelayWrapper.style.display = autoResetToggle.checked ? "inline" : "none";

    /* ------------------------------
       8. ★ タイプミス即終了設定復元（修正版）
    ------------------------------ */
    const savedMistype = localStorage.getItem("savedInstantFail");

    // ★ instantFail が存在する場合だけ復元する
    if (typeof instantFail !== "undefined" && instantFail) {
        instantFail.checked = (savedMistype === "true");
        instantFailEnabled = (savedMistype === "true");   // ★ 追加
    }

    /* ------------------------------
       9. 出題文読み込み
    ------------------------------ */
    loadRandomSentence();

    /* ------------------------------
       10. resetAll()（初期値チラつき防止）
    ------------------------------ */
    resetAll();

    /* ------------------------------
       11. 初期描画を表示
    ------------------------------ */
    document.body.classList.remove("hidden");
    document.body.classList.add("ready");

});

/* ============================================================
   ★ 設定保存
============================================================ */
themeSelect.addEventListener("change", () => {
    localStorage.setItem("savedTheme", themeSelect.value);
});

genreSelect.addEventListener("change", () => {
    localStorage.setItem("savedGenre", genreSelect.value);
});

rankSelect.addEventListener("change", () => {
    localStorage.setItem("savedRank", rankSelect.value);
});

modeSelect.addEventListener("change", () => {
    localStorage.setItem("savedMode", modeSelect.value);
});

timerSetting.addEventListener("change", () => {
    localStorage.setItem("savedTimer", timerSetting.value);
});

autoResetToggle.addEventListener("change", () => {
    localStorage.setItem("savedAutoReset", autoResetToggle.checked);
});

autoResetDelay.addEventListener("change", () => {
    localStorage.setItem("savedAutoResetDelay", autoResetDelay.value);
});

/* ------------------------------
   ★ タイプミス即終了設定保存（追加）
------------------------------ */
instantFail.addEventListener("change", () => {
    localStorage.setItem("savedInstantFail", instantFail.checked);
});

/* ------------------------------
   ランク選択肢生成
------------------------------ */
function updateRankOptions() {

    rankSelect.innerHTML = "";

    const ranks = ["1", "2", "3", "4", "5"];

    // ★ 共通追加
    {
        const opt = document.createElement("option");
        opt.value = "random";
        opt.textContent = "★random";
        rankSelect.appendChild(opt);
    }

    {
        const opt = document.createElement("option");
        opt.value = "randomstory";
        opt.textContent = "★random 物語";
        rankSelect.appendChild(opt);
    }

    // ------------------------
    // 全ジャンル
    // ------------------------
    if (currentGenre === "すべて") {

        ranks.forEach(r => {

            const normalOpt = document.createElement("option");
            normalOpt.value = r;
            normalOpt.textContent = `★${r}`;
            rankSelect.appendChild(normalOpt);

            const storyOpt = document.createElement("option");
            storyOpt.value = r + "story";
            storyOpt.textContent = `★${r} 物語`;
            rankSelect.appendChild(storyOpt);

        });

        return;
    }

    const data = ALL_GENRES[currentGenre];

    ranks.forEach(r => {
        const hasNormal = (data[r] || []).length > 0;
        const hasStory =
            data.story &&
            Array.isArray(data.story[r]) &&
            data.story[r].length > 0;

        if (hasNormal) {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = `★${r}`;
            rankSelect.appendChild(opt);
        }

        if (hasStory) {
            const opt = document.createElement("option");
            opt.value = r + "story";
            opt.textContent = `★${r} 物語`;
            rankSelect.appendChild(opt);
        }
    });
}

/* ------------------------------
   物語進行状況
------------------------------ */
function updateStoryProgress() {
    if (!rankSelect.value.endsWith("story")) {
        storyProgress.innerText = "";
        storyBarFill.style.width = "0%";
        return;
    }

    let shownIndex = storyIndex === 0 ? 0 : storyIndex;

    storyProgress.innerText = `進行状況: ${shownIndex} / ${storyParts.length}`;

    const percent = storyParts.length > 0
        ? (shownIndex / storyParts.length) * 100
        : 0;

    storyBarFill.style.width = percent + "%";

}

/* ------------------------------
   ジャンル変更
------------------------------ */
genreSelect.addEventListener("change", () => {
    currentGenre = genreSelect.value;
    updateRankOptions();

    // ★ savedRank を復元（そのジャンルに存在する場合のみ）
    const savedRank = localStorage.getItem("savedRank");
    const rankExists = [...rankSelect.options].some(opt => opt.value === savedRank);

    if (savedRank && rankExists) {
        rankSelect.value = savedRank;
    } else {
        rankSelect.value = rankSelect.options[0].value; // ★1
    }

    const isStory = rankSelect.value.endsWith("story");
    modeWrapper.style.display  = isStory ? "none" : "inline";
    timerWrapper.style.display = isStory ? "none" : "inline";

    resetAll();
});



/* ------------------------------
   ランク変更
------------------------------ */
rankSelect.addEventListener("change", () => {
    const isStory = rankSelect.value.endsWith("story");

    // モード選択を隠す
    modeWrapper.style.display = isStory ? "none" : "inline";

    // ★ 制限時間欄も隠す
    timerWrapper.style.display = isStory ? "none" : "inline";

    resetAll();
});


/* ------------------------------
   自動リセット待機時間
------------------------------ */
autoResetToggle.addEventListener("change", () => {
    autoResetDelayWrapper.style.display =
        autoResetToggle.checked ? "inline" : "none";
});

/* ------------------------------
   デザインテーマ切り替え（新仕様）
------------------------------ */
themeSelect.addEventListener("change", () => {
    const theme = themeSelect.value;

    document.body.classList.remove(
        "theme-glass",
        "theme-material",
        "theme-game",
        "theme-minimal"
    );

    document.body.classList.add("theme-" + theme);

    resetAll();

    localStorage.setItem("savedTheme", theme);
});
/* ------------------------------
   Shift + Delete またはダブルクリックでリセット
------------------------------ */
document.addEventListener("keydown", (e) => {
    if (e.shiftKey && e.key === "Delete") {
        e.preventDefault();
        resetAll();
    }
});

document.addEventListener("dblclick", (e) => {
    e.preventDefault();
    resetAll();
});
/* ------------------------------
   出題候補プール取得
------------------------------ */
function getStoryPool() {

    let pool = [];

    const genres = Object.keys(ALL_GENRES).filter(
        g => g !== "template" && g !== "テンプレート"
    );

    // --------------------------
    // 全ジャンル
    // --------------------------
    if (currentGenre === "すべて") {

        genres.forEach(g => {

            if (rankSelect.value === "randomstory") {

                for (let r = 1; r <= 5; r++) {
                    pool.push(
                        ...(ALL_GENRES[g].story[r] || [])
                    );
                }

            } else {

                const r = rankSelect.value.replace("story", "");

                pool.push(
                    ...(ALL_GENRES[g].story[r] || [])
                );

            }

        });

        return pool;
    }

    // --------------------------
    // 単一ジャンル
    // --------------------------
    if (rankSelect.value === "randomstory") {

        for (let r = 1; r <= 5; r++) {

            pool.push(
                ...(ALL_GENRES[currentGenre].story[r] || [])
            );

        }

        return pool;
    }

    const r = rankSelect.value.replace("story", "");

    return ALL_GENRES[currentGenre].story[r] || [];
}

function getSentencePool() {

    let pool = [];

    const genres = Object.keys(ALL_GENRES).filter(
        g => g !== "template" && g !== "テンプレート"
    );

    // --------------------------
    // 全ジャンル
    // --------------------------
    if (currentGenre === "すべて") {

        genres.forEach(g => {

            if (rankSelect.value === "random") {

                for (let r = 1; r <= 5; r++) {
                    pool.push(...(ALL_GENRES[g][r] || []));
                }

            } else {

                pool.push(
                    ...(ALL_GENRES[g][rankSelect.value] || [])
                );

            }

        });

        return pool;
    }

    // --------------------------
    // 単一ジャンル
    // --------------------------
    if (rankSelect.value === "random") {

        for (let r = 1; r <= 5; r++) {
            pool.push(
                ...(ALL_GENRES[currentGenre][r] || [])
            );
        }

        return pool;
    }

    return ALL_GENRES[currentGenre][rankSelect.value] || [];
}

/* ------------------------------
   物語読み込み（text + kana 対応版）
   ※ フリガナは表示しない
------------------------------ */
function loadStorySentence() {

    // ★ storyParts が空なら最初の物語をロード
    if (storyParts.length === 0) {
        
        const list = getStoryPool();

        if (!Array.isArray(list) || list.length === 0) {
            originalText.innerText = "（このランクの物語がありません）";
            currentText = "";
            currentKana = "";
            typingArea.disabled = true;
            updateStoryProgress();
            return;
        }

        const storyObj = list[Math.floor(Math.random() * list.length)];

        const textParts = storyObj.text.split("／→／").map(s => s.trim()).filter(s => s.length > 0);
        const kanaParts = storyObj.kana.split("／→／").map(s => s.trim()).filter(s => s.length > 0);

        storyParts = textParts.map((t, i) => ({
            text: t,
            kana: kanaParts[i] || ""
        }));

        storyIndex = 0;
        storyRequired = 0;
        storyActual = 0;
        storyChars = 0;
        storyMatched = 0;
    }

    // ★ 物語終了
    if (storyIndex >= storyParts.length) {
        originalKana.innerText = "";
        originalText.innerText =
        "物語はここで終了です。";
        currentText = "";
        currentKana = "";
        nextStorySentence = null;
        typingArea.disabled = true;
        updateStoryProgress();
        return;
    }

    // ★ 現在の文
    const part = storyParts[storyIndex];
    currentText = part.text;
    currentKana = part.kana;

    // ★ 次の文（プレビュー用）
    nextStorySentence = storyParts[storyIndex + 1] || null;

    // ★ 表示
    originalKana.innerText = currentKana;
    originalText.innerText = currentText;

    // ★ 次の文（プレビュー）
    if (nextStorySentence) {
        nextTextPreview.innerText = "次の文：" + nextStorySentence.text;
        nextTextPreview.style.display = "block";   // ★ これが必要！
    } else {
        nextTextPreview.innerText = "";
        nextTextPreview.style.display = "none";    // ★ 最終文なら非表示
    }

    typingArea.value = "";
    result.innerHTML = "";
    actualKeyCount = 0;

    updateStoryProgress();

    if (rankSelect.value.endsWith("story")) {
        remainingTime.innerText = `経過時間: 0.000 秒`;
    }
}


/* ------------------------------
   ランダム出題（text + kana 対応版）
   ※ フリガナは表示しない
------------------------------ */
function loadRandomSentence() {

    // 物語ランクなら物語側へ
    if (rankSelect.value.endsWith("story")) {
        loadStorySentence();
        return;
    }

    const list = getSentencePool();

    if (list.length === 0) {
        originalKana.innerText = "";
        originalText.innerText = "（このランクの文章がありません）";
        currentText = "";
        currentKana = "";
        nextSentence = null;
        return;
    }

    // ★ 次の文が既にある場合 → それを出題文にする
    if (nextSentence) {
        currentText = nextSentence.text;
        currentKana = nextSentence.kana;
    } else {
        // ★ 初回 or nextSentence が無い場合 → ランダムで決定
        const idx = Math.floor(Math.random() * list.length);
        const sentence = list[idx];
        currentText = sentence.text;
        currentKana = sentence.kana;
    }

    // ★ 次の次の文を決める（プレビュー用）
    const nextIdx = Math.floor(Math.random() * list.length);
    nextSentence = list[nextIdx];

    // ★ 表示
    originalKana.innerText = currentKana;
    originalText.innerText = currentText;
    // ★ プレビュー表示（必要なら）
    if (modeSelect.value === "continuous") {
        nextTextPreview.innerText = "次の文：" + nextSentence.text;
    } else {
        nextTextPreview.innerText = "";
    }
// ★ 一文モードなら次の文枠ごと非表示
if (modeSelect.value === "single") {
    nextTextPreview.style.display = "none";
} else {
    nextTextPreview.style.display = "block";
}

    // ★ 入力欄リセット
    typingArea.value = "";
    result.innerHTML = "";
    actualKeyCount = 0;
}
function updateLayoutMode() {
    const spacer = document.getElementById("storySpacer");

    if (rankSelect.value.endsWith("story")) {
        spacer.style.display = "block";   // ★ 物語モード → スペーサー表示
    } else {
        spacer.style.display = "none";    // ★ 一文／連続 → スペーサー非表示
    }
}

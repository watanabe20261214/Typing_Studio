// typing_core4_history.js（core1〜3同期版・テーマ統一最終修正版）

// ★ ここに追加するのが安全
function cpmRank(cpm) {
    if (cpm < 150) return "★1（初心者：タイピング人口全体の約40〜50％。ゆっくりでOK）";
    if (cpm < 250) return "★2（初級：タイピング人口全体の約30％。中間層。日常入力は問題なし）";
    if (cpm < 350) return "★3（中級：タイピング人口全体の約15％。一般的に速い部類）";
    if (cpm < 450) return "★4（上級：タイピング人口全体の約4～5％。上級者。タイピングが趣味？）";
    return "★5（超上級：タイピング人口全体の1％未満。競技勢クラス）";
}

// SHA-256 計算（ブラウザ標準 API）
async function sha256(str) {
    const buf = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest("SHA-256", buf);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ------------------------------
   リセット
------------------------------ */
function resetAll() {
    currentText = "";

    typingArea.readOnly = false;   // ★ 追加：Firefox対策
    typingArea.disabled = false;   // 既存のままでもOK
    typingArea.value = "";
    result.innerHTML = "";
    timerStarted = false;
    startTime = null;
    clearInterval(timerInterval);
    actualKeyCount = 0;
    comboCount = 0;
    
    elapsedSec = 0;

    continuousCount = 0;
    continuousRequired = 0;
    continuousActual = 0;
    continuousChars = 0;

    storyParts = [];
    storyIndex = 0;
    storyRequired = 0;
    storyActual = 0;
    storyChars = 0;

    nextSentence = null;
    nextStorySentence = null;

    storyProgress.innerText = "";
    
    refreshAllFilters();
    updateLayoutMode()

    const bar = document.getElementById("storyBarFill");
    if (bar) bar.style.width = "0%";

    if (rankSelect.value.endsWith("story")) {
        remainingTime.innerText = "経過時間: 0 秒";
    } else {
        const limit = Number(timerSetting.value);
        remainingTime.innerText =
            "残り時間: " + limit.toFixed(3) + " 秒";
    }

    // ★ テーマ別の初期背景色
    if (document.body.classList.contains("theme-glass")) {
        typingArea.style.backgroundColor = "rgba(255, 255, 255, 0.25)";
    } else if (document.body.classList.contains("theme-material")) {
        typingArea.style.backgroundColor = "rgba(255, 255, 255, 1)";
    } else if (document.body.classList.contains("theme-game")) {
        typingArea.style.backgroundColor = "rgba(0,0,0,0.5)";
    } else if (document.body.classList.contains("theme-minimal")) {
        typingArea.style.backgroundColor = "rgba(255, 255, 255, 1)";
    }

    if (document.body.classList.contains("theme-game")) {
        typingArea.style.backgroundColor = "rgba(0,0,0,0.6)";
    } else {
        typingArea.style.backgroundColor = "rgba(255, 255, 255, 0.5)";
    }

    typingArea.placeholder = "ここに入力してください";
    typingArea.classList.add("waiting");

    // ★ テーマ別の初期文字色
    if (document.body.classList.contains("theme-game")) {
        typingArea.style.color = "rgba(255,255,255,0.5)";
        typingArea.style.webkitTextFillColor = "rgba(255,255,255,0.5)";
    } else {
        typingArea.style.color = "rgba(0,0,0,0.5)";
        typingArea.style.webkitTextFillColor = "rgba(0,0,0,0.5)";
    }

    loadRandomSentence();

    // ★ 物語モード時は進行表示を初期化
    if (rankSelect.value.endsWith("story")) {
        updateStoryProgress();
    }
}

resetBtn.addEventListener("click", resetAll);
rankSelect.addEventListener("change", resetAll);
modeSelect.addEventListener("change", resetAll);
timerSetting.addEventListener("change", resetAll);
result.innerHTML = "";

function safeLoadHistory() {
    const raw = localStorage.getItem("typing_history");

    // ★ 初回は空配列を返す（ここが重要）
    if (!raw) return [];

    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];  // 壊れていても初期化はしない
    }
}

function refreshAllFilters() {
    rebuildFilterGenreOptions();
    rebuildFilterModeOptions();
    rebuildFilterRankOptions();
    rebuildDateOptions();
    rebuildFilterReasonOptions()
    renderHistory();
}

/* ------------------------------
   履歴保存（最大10000件）
------------------------------ */
function saveHistory(entry) {
    let historyData = safeLoadHistory();  // ← 必ず配列が返る

    entry.text = entry.text || "(文章なし)";
    entry.reason = entry.reason || failReason || "clear";

    historyData.unshift(entry);
    if (historyData.length > 10000) historyData = historyData.slice(0, 10000);

    localStorage.setItem("typing_history", JSON.stringify(historyData));

    rebuildDateOptions();
    renderHistory();
}

/* ------------------------------
   ★ 履歴に存在する日付だけを選択肢にする
------------------------------ */
function rebuildDateOptions() {
    const prev = filterDate.value;
    const filtered = getFilteredHistory();

    const dates = new Set();

    filtered.forEach(h => {
        const d = new Date(h.date);
        if (!isNaN(d)) {
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            const dd = String(d.getDate()).padStart(2, "0");
            dates.add(`${yyyy}-${mm}-${dd}`);
        }
    });

    filterDate.innerHTML = `
        <option value="">すべて</option>
        <option value="today">今日</option>
        <option value="7days">過去7日</option>
        <option value="30days">過去30日</option>
    `;

    [...dates].sort().forEach(d => {
        const opt = document.createElement("option");
        opt.value = d;
        opt.textContent = d;
        filterDate.appendChild(opt);
    });

    if ([...filterDate.options].some(o => o.value === prev)) {
        filterDate.value = prev;
    }
}


/* ------------------------------
   履歴フィルタ適用（終了理由フィルタ統合）
------------------------------ */
function applyFilters(historyData) {
    const rank = filterRank.value;
    const mode = filterMode.value;
    const genre = filterGenre.value;
    const date = filterDate.value;
    const reason = filterReason.value;   // ★ 終了理由フィルタ

    return historyData.filter(h => {
        if (rank !== "all" && String(h.rank) !== String(rank)) return false;
        if (mode !== "all" && h.mode !== mode) return false;
        if (genre !== "all" && h.genre !== genre) return false;
        if (reason !== "all" && h.reason !== reason) return false;

        if (date) {
            const d = new Date(h.date);
            if (isNaN(d)) return false;

            const now = new Date();

            if (date === "today") {
                return d.toDateString() === now.toDateString();
            }

            if (date === "7days") {
                return now - d <= 7 * 86400000;
            }

            if (date === "30days") {
                return now - d <= 30 * 86400000;
            }

            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            const dd = String(d.getDate()).padStart(2, "0");
            const formatted = `${yyyy}-${mm}-${dd}`;

            if (formatted !== date) return false;
        }

        return true;
    });
}

/* ------------------------------
   現在表示履歴を取得する関数
------------------------------ */
function getFilteredHistory() {
    const historyData = safeLoadHistory() || [];
    return applyFilters(historyData);
}

/* ------------------------------
   平均CPM
------------------------------ */
function calcAverageCpm(list) {
    if (list.length === 0) return 0;
    const sum = list.reduce((a, b) => a + (b.cpm || 0), 0);
    return Math.round(sum / list.length);
}

/* ------------------------------
   最高CPM
------------------------------ */
function calcMaxCpm(list) {
    if (list.length === 0) return 0;
    return Math.max(...list.map(h => h.cpm || 0));
}

/* ------------------------------
   総タイプ数
------------------------------ */
function calcTotalChars(list) {
    if (list.length === 0) return 0;
    return list.reduce((a, b) => a + (b.chars || 0), 0);
}
/* ------------------------------
   平均変換負荷
------------------------------ */
function calcAverageAdjCpm(list) {
    if (list.length === 0) return 0;

    const sum = list.reduce((a, b) => a + b.load, 0);

    return +(sum / list.length).toFixed(3);
}

/* ------------------------------
   最高変換負荷
------------------------------ */
function calcMaxAdjCpm(list) {
    if (list.length === 0) return 0;

    return +Math.max(...list.map(h => h.load)).toFixed(3);
}

/* ------------------------------
   履歴表示（終了理由表示＋色分け対応）
------------------------------ */
function renderHistory() {
    let historyData = safeLoadHistory() || [];
    let filtered = applyFilters(historyData);

    if (filtered.length === 0) {
        avgCpmBox.innerHTML = "";
        historyContainer.innerHTML = "<p>履歴はありません。</p>";
        return;
    }

    const avg = calcAverageCpm(filtered);
    const max = calcMaxCpm(filtered);
    const totalChars = calcTotalChars(filtered);

    const avgAdj = calcAverageAdjCpm(filtered);
    const maxAdj = calcMaxAdjCpm(filtered);

    avgCpmBox.innerHTML = `
        <strong>平均CPM: ${avg}</strong>　
        <strong>最高CPM: ${max}</strong>　
        <strong>平均変換負荷: ${avgAdj}</strong>　
        <strong>最高変換負荷: ${maxAdj}</strong>　
        <strong>総タイプ数: ${totalChars}</strong></n>
    `;

    historyContainer.innerHTML = filtered
        .map((h, index) => {

            /* ★ rank 表示（既存） */
            let rankLabel = "";
            if (String(h.rank).endsWith("story")) {
                rankLabel = "★" + String(h.rank).replace("story", " 物語");
            } else {
                rankLabel = "★" + h.rank;
            }

            /* ★ 終了理由（既存） */
            let reasonLabel = "";
            if (h.reason === "clear") reasonLabel = "クリア";
            else if (h.reason === "mistype") reasonLabel = "タイプミス";
            else if (h.reason === "timeout") reasonLabel = "時間切れ";

            let reasonClass = "";
            if (h.reason === "clear") reasonClass = "history-clear";
            else if (h.reason === "mistype") reasonClass = "history-mistype";
            else if (h.reason === "timeout") reasonClass = "history-timeout";

            /* ★★★ モード名を日本語化（新規追加） ★★★ */
            let modeLabel = "";
            if (h.mode === "single") modeLabel = "一文モード";
            else if (h.mode === "continuous") modeLabel = "連続モード";
            else if (h.mode === "story") modeLabel = "物語モード";
            else modeLabel = h.mode;   // 万一未知の値が来ても安全

            return `
        <div class="history-item ${reasonClass}">
            <div class="history-text">
                <div><strong>${h.date}</strong>（${rankLabel} / ${modeLabel} / ${h.genre}）</div>
                <div>文章: ${h.text}</div>
                <div>
                    経過秒数: ${h.elapsed}　
                    出題字数: ${h.totalText}　
                    一致字数: ${h.chars}　
                    変換負荷: ${h.load ? h.load.toFixed(3) : "-"}　
                    負荷補正CPM: ${h.adjCPM ?? "-"}
                </div>
                <div>
                    CPM: ${h.cpm}　${cpmRank(h.cpm)}
                </div>
                <div>
                    終了理由: ${reasonLabel}
                </div>
            </div>
            <button onclick="deleteHistory(${index})">削除</button>
        </div>
        `;
        }).join("");
}
/* ------------------------------
                    最短打数: ${h.required}　
                    実測打数: ${h.actual}　
                    打鍵効率: ${h.efficiency}　
------------------------------ */
/* ------------------------------
   履歴削除
------------------------------ */
function deleteHistory(index) {
    let historyData = safeLoadHistory();
    if (!historyData) return;  // ★ 読み込み失敗時は削除しない

    historyData.splice(index, 1);
    localStorage.setItem("typing_history", JSON.stringify(historyData));

    refreshAllFilters();

    rebuildDateOptions();
    renderHistory();
}


/* ------------------------------
   履歴全削除
------------------------------ */
clearHistoryBtn.addEventListener("click", () => {
    if (confirm("履歴をすべて削除しますか？")) {
        localStorage.removeItem("typing_history");

        refreshAllFilters();

        rebuildDateOptions();
        renderHistory();
    }
});
/* ------------------------------
   TXT ダウンロード（新ファイル名仕様）
------------------------------ */
downloadCsvBtn.addEventListener("click", async () => {
    let historyData = safeLoadHistory() || [];

    if (historyData.length === 0) {
        alert("履歴がありません。");
        return;
    }

    let filtered = applyFilters(historyData);

    if (filtered.length === 0) {
        alert("フィルタ条件に一致する履歴がありません。");
        return;
    }

    const avg = calcAverageCpm(filtered);
    const max = calcMaxCpm(filtered);
    const totalChars = calcTotalChars(filtered);

    let txt = "";
    txt += `平均CPM: ${avg}  `;
    txt += `最高CPM: ${max}  `;
    txt += `総タイプ数: ${totalChars}\n`;
    txt += `------------------------------------------------------------\n`;

    filtered.forEach(h => {

        // ★ 終了理由を日本語化
        let reasonLabel = "";
        if (h.reason === "clear") reasonLabel = "クリア";
        else if (h.reason === "mistype") reasonLabel = "タイプミス";
        else if (h.reason === "timeout") reasonLabel = "時間切れ";
        else reasonLabel = h.reason;

        txt += `${h.date}（★${h.rank} / ${h.mode} / ${h.genre}）\n`;
        txt += `文章: ${h.text}\n`;
        txt += `経過秒数: ${h.elapsed}　出題字数: ${h.totalText}　一致字数: ${h.chars}  変換負荷: ${h.load ? h.load.toFixed(3) : "-"}　負荷補正CPM: ${h.adjCPM ?? "-"}\n`;
        txt += `CPM: ${h.cpm}　${cpmRank(h.cpm)}\n`;
        txt += `終了理由: ${reasonLabel}\n`;
        txt += `------------------------------------------------------------\n`;
    });

/* ------------------------------

        txt += `${h.date}（★${h.rank} / ${h.mode} / ${h.genre}）\n`;
        txt += `文章: ${h.text}\n`;
        txt += `経過秒数: ${h.elapsed}　最短打数: ${h.required}　実測打数: ${h.actual}　打鍵効率: ${h.efficiency}\n`;
        txt += `出題字数: ${h.totalText}　一致字数: ${h.chars}\n`;
        txt += `終了理由: ${reasonLabel}\n`;
        txt += `CPM: ${h.cpm}　${cpmRank(h.cpm)}\n`;
        txt += `------------------------------------------------------------\n`;
------------------------------ */

    // ★ SHA-256 ハッシュ値を追記
    const hash = await sha256(txt);
    txt += `SHA256: ${hash}\n`;

    // ★ ファイル名生成（既存仕様）
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");

    const timestamp = `${yyyy}${mm}${dd}${hh}${mi}${ss}`;

    let rankLabel = "";
if (filterRank.value !== "all") {
    if (filterRank.value.endsWith("story")) {
        rankLabel = "★" + filterRank.value.replace("story", "物語");
    } else {
        rankLabel = "★" + filterRank.value;
    }
}

    let modeLabel = "";
    if (filterMode.value !== "all") {
        modeLabel = (filterMode.value === "single" ? "一文" :
                     filterMode.value === "continuous" ? "連続" : "");
    }

    let genreLabel = "";
    if (filterGenre.value !== "all") genreLabel = filterGenre.value;

    let dateLabel = "";
    if (filterDate.value) {
        if (filterDate.value === "today") {
            dateLabel = `${yyyy}${mm}${dd}`;
        } else if (filterDate.value === "7days") {
            const start = new Date(now - 7 * 86400000);
            const sY = start.getFullYear();
            const sM = String(start.getMonth() + 1).padStart(2, "0");
            const sD = String(start.getDate()).padStart(2, "0");
            dateLabel = `${sY}${sM}${sD}~${yyyy}${mm}${dd}`;
        } else if (filterDate.value === "30days") {
            const start = new Date(now - 30 * 86400000);
            const sY = start.getFullYear();
            const sM = String(start.getMonth() + 1).padStart(2, "0");
            const sD = String(start.getDate()).padStart(2, "0");
            dateLabel = `${sY}${sM}${sD}~${yyyy}${mm}${dd}`;
        } else {
            dateLabel = filterDate.value.replace(/-/g, "");
        }
    }

    let parts = [timestamp];
    if (rankLabel) parts.push(rankLabel);
    if (modeLabel) parts.push(modeLabel);
    if (genreLabel) parts.push(genreLabel);
    if (dateLabel) parts.push(dateLabel);

    const filename = "TH" + parts.join("_") + ".txt";

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);

});

/* ------------------------------
   フィルタ全解除ボタン
------------------------------ */
clearAllFiltersBtn.addEventListener("click", () => {

    // ★ 全フィルタを初期状態に戻す
    filterGenre.value = "all";
    filterMode.value = "all";
    filterRank.value = "all";
    filterDate.value = "";
    filterReason.value = "all";

    // ★ 選択肢を最新状態に再生成
    refreshAllFilters()
});

/* ------------------------------
   右クリック2連続でフィルタ全解除
------------------------------ */
let rightClickTimer = null;
let rightClickCount = 0;

document.addEventListener("contextmenu", (e) => {
    e.preventDefault(); // ★ 右クリックメニューを出さない（必要なら）

    rightClickCount++;

    if (rightClickCount === 1) {
        // ★ 1回目の右クリック → 300ms以内にもう1回あれば発動
        rightClickTimer = setTimeout(() => {
            rightClickCount = 0;
        }, 300);
    } else if (rightClickCount === 2) {
        clearTimeout(rightClickTimer);
        rightClickCount = 0;

        // ★ フィルタ全解除を発動
        clearAllFiltersBtn.click();
    }
});

/* ------------------------------
   ★ 選択肢の再生成
------------------------------ */
function rebuildFilterGenreOptions() {
    const prev = filterGenre.value;   // ★ 現在の選択値を保存
    const filtered = getFilteredHistory();

    filterGenre.innerHTML = `<option value="all">すべて</option>`;

    const usedGenres = new Set(filtered.map(h => h.genre));

    for (const g of usedGenres) {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        filterGenre.appendChild(opt);
    }

    // ★ 選択肢が存在するなら復元、なければ all のまま
    if ([...filterGenre.options].some(o => o.value === prev)) {
        filterGenre.value = prev;
    }
}

function rebuildFilterModeOptions() {
    const prev = filterMode.value;
    const filtered = getFilteredHistory();

    filterMode.innerHTML = `<option value="all">すべて</option>`;

    const usedModes = new Set(filtered.map(h => h.mode));

    if (usedModes.has("single")) {
        filterMode.innerHTML += `<option value="single">一文</option>`;
    }
    if (usedModes.has("continuous")) {
        filterMode.innerHTML += `<option value="continuous">連続</option>`;
    }
    if (usedModes.has("story")) {
        filterMode.innerHTML += `<option value="story">物語</option>`;
    }

    if ([...filterMode.options].some(o => o.value === prev)) {
        filterMode.value = prev;
    }
}

function rebuildFilterRankOptions() {
    const prev = filterRank.value;
    const filtered = getFilteredHistory();

    filterRank.innerHTML = `<option value="all">すべて</option>`;

    const usedRanksNormal = new Set();
    const usedRanksStory  = new Set();

    filtered.forEach(h => {
        if (String(h.rank).endsWith("story")) {
            usedRanksStory.add(h.rank);
        } else {
            usedRanksNormal.add(h.rank);
        }
    });

    const selectedMode = filterMode.value;

    if (selectedMode === "story") {
        [...usedRanksStory].sort().forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = `★${r.replace("story", " 物語")}`;
            filterRank.appendChild(opt);
        });

    } else if (selectedMode === "single" || selectedMode === "continuous") {
        [...usedRanksNormal].sort().forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = `★${r}`;
            filterRank.appendChild(opt);
        });

    } else {
        [...usedRanksNormal].sort().forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = `★${r}`;
            filterRank.appendChild(opt);
        });

        [...usedRanksStory].sort().forEach(r => {
            const opt = document.createElement("option");
            opt.value = r;
            opt.textContent = `★${r.replace("story", " 物語")}`;
            filterRank.appendChild(opt);
        });
    }

    if ([...filterRank.options].some(o => o.value === prev)) {
        filterRank.value = prev;
    }
}

function rebuildFilterReasonOptions() {
    const prev = filterReason.value;
    const filtered = getFilteredHistory();

    filterReason.innerHTML = `<option value="all">すべて</option>`;

    const usedReasons = new Set(filtered.map(h => h.reason));

    usedReasons.forEach(r => {
        const opt = document.createElement("option");
        opt.value = r;
        opt.textContent =
            r === "mistype" ? "タイプミス" :
            r === "timeout" ? "時間切れ" :
            "クリア";
        filterReason.appendChild(opt);
    });

    if ([...filterReason.options].some(o => o.value === prev)) {
        filterReason.value = prev;
    }
}

/* ------------------------------
   フィルタ変更イベント
------------------------------ */
filterGenre.addEventListener("change", () => {
    refreshAllFilters()
});

filterRank.addEventListener("change", () => {
    refreshAllFilters()
});

filterMode.addEventListener("change", () => {
    refreshAllFilters()
});

filterDate.addEventListener("change", () => {
    refreshAllFilters()
});

/* ★ 終了理由フィルタイベント */
filterReason.addEventListener("change", () => {
    refreshAllFilters()
});

/* ------------------------------
   初期表示
------------------------------ */
window.addEventListener("DOMContentLoaded", () => {
    resetAll();

    rebuildFilterGenreOptions();
    rebuildFilterModeOptions();
    rebuildFilterRankOptions();
    rebuildFilterReasonOptions()
    rebuildDateOptions();

    filterGenre.value = "all";
    filterRank.value = "all";
    filterMode.value = "all";
    filterReason.value = "all";
    filterDate.value = "";

    renderHistory();
});

/* ============================================================
   ジャンル管理（新仕様：story は配列）
============================================================ */
var ALL_GENRES = {};   // { genreName: {1:[],..5:[], story:{1:[],..5:[]}, __fileNumber:"001"} }
var currentGenre = null;
var sentences = null;
/* ============================================================
   折り畳み状態の保存領域
============================================================ */
let rankFoldState = JSON.parse(localStorage.getItem("rankFoldState")) || {
    normal: {1:true,2:true,3:true,4:true,5:true},
    story:  {1:true,2:true,3:true,4:true,5:true}
};

function saveFoldState() {
    localStorage.setItem("rankFoldState", JSON.stringify(rankFoldState));
}

/* ============================================================
   registerSentenceSet（ファイル側から呼ばれる）
============================================================ */
function registerSentenceSet(genreName, sentencesObj) {
    const data = JSON.parse(JSON.stringify(sentencesObj));
    const fileNumber = window.__CURRENT_FILE_NUMBER__ || null;

    // ★ text/kana 形式に統一（旧形式は互換不要なので強制変換）
    for (let r = 1; r <= 5; r++) {
        data[r] = (data[r] || []).map(item => {
            if (typeof item === "string") {
                return { text: item, kana: "" };
            }
            return item;
        });
    }

    if (!data.story) {
        data.story = { "1": [], "2": [], "3": [], "4": [], "5": [] };
    }

    for (let r = 1; r <= 5; r++) {
        data.story[r] = (data.story[r] || []).map(item => {
            if (typeof item === "string") {
                return { text: item, kana: "" };
            }
            return item;
        });
    }

    data.__fileNumber = fileNumber;
    ALL_GENRES[genreName] = data;

    window.__CURRENT_FILE_NUMBER__ = null;
}
/* ============================================================
   初期化：ジャンル一覧を UI に反映
============================================================ */
window.addEventListener("DOMContentLoaded", () => {

    /* ============================================================
       ① UI 要素の取得
       ------------------------------------------------------------
       - ジャンル選択
       - 一括フリガナ変換ボタン
       - 物語モード関連ボタン
    ============================================================ */
    const genreSelect = document.getElementById("genreSelect");

    const btnConvertAllNormal = document.getElementById("convertAllNormalKana");
    const btnConvertAllStory  = document.getElementById("convertAllStoryKana");

    if (btnConvertAllNormal) btnConvertAllNormal.addEventListener("click", convertAllNormalKana);
    if (btnConvertAllStory)  btnConvertAllStory.addEventListener("click", convertAllStoryKana);


    /* ============================================================
       ② データファイルの有無判定
       ------------------------------------------------------------
       - __fileNumber が "000" のものはテンプレート扱い
       - 実データがある場合はテンプレートを除外
       - 実データが無い場合はテンプレートを除外
       → つまり「テンプレートと実データのどちらか一方だけ残す」
    ============================================================ */
    const hasRealDataFile = Object.values(ALL_GENRES).some(
        g => g.__fileNumber && g.__fileNumber !== "000"
    );

    if (!hasRealDataFile) {
        // 実データが無い → テンプレート以外を削除
        for (let g in ALL_GENRES) {
            if (ALL_GENRES[g].__fileNumber !== "000") delete ALL_GENRES[g];
        }
    } else {
        // 実データがある → テンプレートを削除
        for (let g in ALL_GENRES) {
            if (ALL_GENRES[g].__fileNumber === "000") delete ALL_GENRES[g];
        }
    }


    /* ============================================================
       ③ localStorage の文章データ復元
       ------------------------------------------------------------
       - sentences_data_XXX を読み込む
       - text/kana 形式に統一
       - story の有無を補完
       - ALL_GENRES に反映
    ============================================================ */
    for (let key in localStorage) {
        if (!key.startsWith("sentences_data_")) continue;

        const genre = key.replace("sentences_data_", "");
        try {
            const stored = JSON.parse(localStorage.getItem(key));
            if (!stored) continue;

            // ジャンルが存在しない場合は新規作成
            if (!ALL_GENRES[genre]) {
                ALL_GENRES[genre] = {
                    "1": [], "2": [], "3": [], "4": [], "5": [],
                    "story": { "1": [], "2": [], "3": [], "4": [], "5": [] },
                    "__fileNumber": null
                };
            }

            // text/kana 形式に統一
            for (let r = 1; r <= 5; r++) {
                stored[r] = (stored[r] || []).map(item =>
                    typeof item === "string" ? { text: item, kana: "" } : item
                );
            }

            if (!stored.story) {
                stored.story = { "1": [], "2": [], "3": [], "4": [], "5": [] };
            }

            for (let r = 1; r <= 5; r++) {
                stored.story[r] = (stored.story[r] || []).map(item =>
                    typeof item === "string" ? { text: item, kana: "" } : item
                );
            }

            // fileNumber を維持して反映
            stored.__fileNumber = ALL_GENRES[genre].__fileNumber;
            ALL_GENRES[genre] = stored;

        } catch (e) {}
    }


    /* ============================================================
       ④ ジャンル一覧を UI に反映
       ------------------------------------------------------------
       - option を追加
       - 前回選択ジャンルを復元
       - sentences に現在ジャンルのデータをセット
    ============================================================ */
    if (Object.keys(ALL_GENRES).length === 0) {
        alert("テンプレートもデータファイルも読み込めませんでした。");
        return;
    }

    for (let g in ALL_GENRES) {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        genreSelect.appendChild(opt);
    }

    const last = localStorage.getItem("sentence_manager_lastGenre");
    if (last && ALL_GENRES[last]) genreSelect.value = last;

    currentGenre = genreSelect.value;
    sentences = ALL_GENRES[currentGenre];


    /* ============================================================
       この時点で w_length / w_story_length / b1〜sb4 が
       DOM 上に存在しているため、localStorage の復元が可能。
       また、この後に refreshSentenceList() が呼ばれるので、
       復元した値が初期表示に反映される。
    ============================================================ */

    const settingInputs = [
        "w_length",
        "w_story_length",
        "b1","b2","b3","b4",
        "sb1","sb2","sb3","sb4"
    ];

    // ★ 起動時：localStorage から復元
    settingInputs.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        const saved = localStorage.getItem("score_setting_" + id);
        if (saved !== null) {
            el.value = saved;
        }
    });

    // ★ 入力変更時に保存
    settingInputs.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        el.addEventListener("input", () => {
            localStorage.setItem("score_setting_" + id, el.value);

            refreshSentenceList();
            refreshStoryList();
            updateOutputJS();
        });
    });

    /* ============================================================
       ⑤ 初期表示更新
       ------------------------------------------------------------
       - 通常文リスト
       - 物語文リスト
       - JS 出力欄
       - 文章追加欄のスコア表示
    ============================================================ */
    refreshSentenceList();
    refreshStoryList();
    updateOutputJS();
    updateAddScoreDisplay();


    /* ============================================================
       ⑥ 文章追加欄の区切りボタン表示制御
       ------------------------------------------------------------
       - storyMode の ON/OFF に応じて区切りボタンを表示
       - addText / addKana の split 状態をチェック
    ============================================================ */
    const storyMode = document.getElementById("storyMode");
    const addSplitBtn = document.getElementById("addSplitBtn");
    const addText = document.getElementById("addText");
    const addKana = document.getElementById("addKana");
    const convertDotsBtn = document.getElementById("convertDotsBtn");

    addText.addEventListener("keydown", preventEnter);
    addKana.addEventListener("keydown", preventEnter);

    addText.addEventListener("input", () => checkSplit(addText));
    addKana.addEventListener("input", () => checkSplit(addKana));

    checkSplit(addText);
    checkSplit(addKana);

    storyMode.addEventListener("change", () => {
        const show = storyMode.checked ? "inline-block" : "none";
        addSplitBtn.style.display = show;
        convertDotsBtn.style.display = show;

        checkSplit(addText);
        checkSplit(addKana);
    });

    {
        const show = storyMode.checked ? "inline-block" : "none";
        addSplitBtn.style.display = show;
        convertDotsBtn.style.display = show;

        checkSplit(addText);
        checkSplit(addKana);
    }


    /* ============================================================
       ⑦ 区切り追加・削除・変換ボタンのイベント登録
       ------------------------------------------------------------
       - addSplitBtn（キャレット位置に区切り挿入）
       - removeAllSplitsBtn（全削除）
       - convertDotsBtn（「。」を区切り化）
    ============================================================ */
    addSplitBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        let ta = null;

        if (document.activeElement === addText) ta = addText;
        else if (document.activeElement === addKana) ta = addKana;
        else return;

        const pos = ta.selectionStart;
        const v = ta.value;

        if (isCaretInsideSplit(v, pos)) return;

        ta.value = v.slice(0, pos) + "／→／" + v.slice(pos);
        checkSplit(ta);
    });

    const removeAllSplitsBtn = document.getElementById("removeAllSplitsBtn");
    removeAllSplitsBtn.addEventListener("click", () => {
        addText.value = addText.value.replace(/／→／/g, "");
        addKana.value = addKana.value.replace(/／→／/g, "");
        checkSplit(addText);
        checkSplit(addKana);
    });

    convertDotsBtn.addEventListener("click", () => {
        addText.value = addText.value.replace(/／→／/g, "");
        addKana.value = addKana.value.replace(/／→／/g, "");

        checkSplit(addText);
        checkSplit(addKana);

        // addText の「。」変換
        {
            let v = addText.value;
            const endsWithDot = v.endsWith("。");
            const core = endsWithDot ? v.slice(0, -1) : v;
            const converted = core.replace(/。/g, "。／→／");
            addText.value = endsWithDot ? converted + "。" : converted;
        }

        // addKana の「。」変換
        {
            let v = addKana.value;
            const endsWithDot = v.endsWith("。");
            const core = endsWithDot ? v.slice(0, -1) : v;
            const converted = core.replace(/。/g, "。／→／");
            addKana.value = endsWithDot ? converted + "。" : converted;
        }

        checkSplit(addText);
        checkSplit(addKana);
    });

function normalizeSplits(text) {

    let prev = null;
    let cur = text;

    // ★ 変化がなくなるまでループ
    while (prev !== cur) {
        prev = cur;

        // 先頭区切り削除
        cur = cur.replace(/^／→／\s*/, "");

        // 末尾区切り削除
        cur = cur.replace(/／→／\s*$/, "");

        // 連続区切りを1つに統一
        cur = cur.replace(/(／→／\s*){2,}/g, "／→／");
    }

    return cur;
}

    /* ============================================================
       ⑧ 区切り正常化ボタン
       ------------------------------------------------------------
       - 通常文：区切り全削除
       - 物語文：先頭・末尾・連続区切りを正常化
       - 保存 → 表示更新
    ============================================================ */
    document.getElementById("normalizeSplitsAll").addEventListener("click", () => {

        // 通常文
        for (let r = 1; r <= 5; r++) {
            if (!Array.isArray(sentences[r])) continue;
            sentences[r].forEach(item => {
                item.text = normalizeSplits(item.text);
                item.kana = normalizeSplits(item.kana);

            });
        }

        // 物語文
        for (let r = 1; r <= 5; r++) {
            const row = sentences.story[r];
            if (!Array.isArray(row)) continue;

            row.forEach(item => {
                let t = item.text;
                item.text = normalizeSplits(item.text);
                item.kana = normalizeSplits(item.kana);

                item.text = t;

                let k = item.kana;
                item.text = normalizeSplits(item.text);
                item.kana = normalizeSplits(item.kana);
                item.kana = k;
            });
        }

        saveLocal();
        refreshSentenceList();
        refreshStoryList();
        updateAddScoreDisplay();
    });


    /* ============================================================
       ⑨ ランク再判定ボタン（通常文・物語）
       ------------------------------------------------------------
       - calcScore / calcStoryScore を使ってランクを再判定
       - sentences を再構築
       - 保存 → 表示更新
    ============================================================ */
    const btnRecalcAll = document.getElementById("recalcAll");
    const btnRecalcStory = document.getElementById("recalcStory");

    if (btnRecalcAll) {
        btnRecalcAll.addEventListener("click", () => {

            let newData = {
                "1": [], "2": [], "3": [], "4": [], "5": [],
                "story": sentences.story,
                "__fileNumber": sentences.__fileNumber || null
            };

            for (let r = 1; r <= 5; r++) {
                sentences[r].forEach(obj => {
                    const sc = calcScore(obj.text);
                    const rank = judgeRank(sc.total);
                    newData[rank].push({ text: obj.text, kana: obj.kana });
                });
            }

            sentences = newData;
            ALL_GENRES[currentGenre] = newData;

            saveLocal();
            refreshSentenceList();
            refreshStoryList();
            updateOutputJS();

            setTimeout(() => {
                alert("通常文のランクを全て再判定しました。");
            }, 10);
        });
    }

    if (btnRecalcStory) {
        btnRecalcStory.addEventListener("click", () => {

            let newStory = { "1": [], "2": [], "3": [], "4": [], "5": [] };

            for (let r = 1; r <= 5; r++) {
                sentences.story[r].forEach(obj => {
                    const score = calcStoryScore(obj.text);
                    const rank = judgeStoryRank(score);
                    newStory[rank].push({ text: obj.text, kana: obj.kana });
                });
            }

            sentences.story = newStory;

            saveLocal();
            refreshStoryList();
            updateOutputJS();

            setTimeout(() => {
                alert("物語文のランクを全て再判定しました。");
            }, 10);
        });
    }

});
//DOMContentLoadedここまで

    /* ============================================================
       キャレットが区切りの中にあるか判定する
    ============================================================ */
function isCaretInsideSplit(text, pos) {
    // 区切りの開始位置をすべて取得
    let idx = text.indexOf("／→／");
    while (idx !== -1) {
        const start = idx;
        const end = idx + 3; // ／→／ の長さは 3

        if (pos > start && pos < end) {
            return true; // ★ 区切り内部
        }

        idx = text.indexOf("／→／", idx + 1);
    }
    return false;
}

    /* ============================================================
       区切り状態を判定してクラス付けする関数
    ============================================================ */
function checkSplit(textarea) {
    const v = textarea.value.trim();

// ★ 不正区切り（区切り内部に区切りがある）
if (/／→／(?=→／)/.test(v)) {
    textarea.classList.remove("no-split", "end-split", "start-split", "double-split");
    textarea.classList.add("normal-error"); // ★ 赤扱いでOK（通常文・物語共通のエラー）
    return;
}

    // ★ 通常文（normal-edit / normal-kana-edit）は常に通常モード扱い
    const isNormal =
        textarea.classList.contains("normal-edit") ||
        textarea.classList.contains("normal-kana-edit");

    // ★ 物語編集（story-edit / story-kana-edit）は常に物語モード扱い
    const isStoryEdit =
        textarea.classList.contains("story-edit") ||
        textarea.classList.contains("story-kana-edit");

    // ★ 文章追加画面は storyMode のチェック状態で判定
    const isAddTextOrKana =
        textarea.id === "addText" ||
        textarea.id === "addKana";

    const isStory =
        isStoryEdit ||
        (isAddTextOrKana && storyMode.checked);

    /* ============================================================
       通常文モード（normal-edit / normal-kana-edit）
    ============================================================ */
    if (isNormal) {

        // 区切りが含まれている → 赤
        if (v.includes("／→／")) {
            textarea.classList.remove("no-split", "end-split", "start-split", "double-split");
            textarea.classList.add("normal-error");
            return;
        }

        // 通常（区切りなし）
        textarea.classList.remove("no-split", "end-split", "start-split", "double-split", "normal-error");
        return;
    }

    /* ============================================================
       物語モード（story-edit / story-kana-edit）
       または文章追加で storyMode.checked = true
    ============================================================ */
    if (isStory) {

        // 連続区切り（紫）
        if (/／→／\s*／→／/.test(v)) {
            textarea.classList.remove("no-split", "end-split", "start-split", "normal-error");
            textarea.classList.add("double-split");
            return;
        }

        // 先頭区切り（黄緑）
        if (v.startsWith("／→／")) {
            textarea.classList.remove("no-split", "end-split", "normal-error", "double-split");
            textarea.classList.add("start-split");
            return;
        }

        // 末尾区切り（水色）
        if (v.endsWith("／→／")) {
            textarea.classList.remove("no-split", "start-split", "normal-error", "double-split");
            textarea.classList.add("end-split");
            return;
        }

        // 区切りなし（黄色）
        if (!v.includes("／→／")) {
            textarea.classList.remove("end-split", "start-split", "normal-error", "double-split");
            textarea.classList.add("no-split");
            return;
        }

        // 通常（区切りあり・先頭でも末尾でも連続でもない）
        textarea.classList.remove("no-split", "end-split", "start-split", "normal-error", "double-split");
        return;
    }

    /* ============================================================
       文章追加（通常モード）
    ============================================================ */
    else {

        // 区切りが含まれている → 赤
        if (v.includes("／→／")) {
            textarea.classList.remove("no-split", "end-split", "start-split", "double-split");
            textarea.classList.add("normal-error");
            return;
        }

        // 通常（区切りなし）
        textarea.classList.remove("no-split", "end-split", "start-split", "normal-error", "double-split");
    }
}

    /* ============================================================
       一括自動変換（通常文）
    ============================================================ */

function convertAllNormalKana() {

    for (let r = 1; r <= 5; r++) {
        sentences[r].forEach(obj => {

            let text = obj.text || "";

            // ★ 区切り記号「／→／」はフリガナに含めない
            text = text.replace(/／→／/g, "");

            let kana = "";

            for (let ch of text) {
                if (/[一-龯々〆〇]/.test(ch)) kana += "●";
                else if (/[ァ-ヶ]/.test(ch)) kana += String.fromCharCode(ch.charCodeAt(0) - 0x60);
                else kana += ch;
            }

            obj.kana = kana;
        });
    }

    saveLocal();
    refreshSentenceList();
    updateOutputJS();

    setTimeout(() => {
        alert("通常文のフリガナを一括変換しました。");
    }, 10);
}

/* ============================================================
   一括自動変換（物語）
============================================================ */

function convertAllStoryKana() {

    for (let r = 1; r <= 5; r++) {
        sentences.story[r].forEach(obj => {

            let text = obj.text || "";

            // ★ text を区切りで分割
            const parts = text.split("／→／").map(s => s.trim());

            const kanaParts = parts.map(tp => {
                let kp = "";
                for (let ch of tp.replace(/／→／/g, "")) {
                    if (/[一-龯々〆〇]/.test(ch)) kp += "●";
                    else if (/[ァ-ヶ]/.test(ch)) kp += String.fromCharCode(ch.charCodeAt(0) - 0x60);
                    else kp += ch;
                }
                return kp;
            });

            // ★ 区切りを維持して再結合
            obj.kana = kanaParts.join("／→／");
        });
    }

    saveLocal();
    refreshStoryList();
    updateOutputJS();

    setTimeout(() => {
        alert("物語文のフリガナを一括変換しました。");
    }, 10);
}


/* ============================================================
   新規ジャンル作成
============================================================ */
document.getElementById("newGenreBtn").addEventListener("click", () => {
    const name = prompt("新しいジャンル名を入力してください：");
    if (!name) return;

    if (ALL_GENRES[name]) {
        alert("そのジャンル名はすでに存在します。");
        return;
    }

    ALL_GENRES[name] = {
        "1": [], "2": [], "3": [], "4": [], "5": [],
        "story": { "1": [], "2": [], "3": [], "4": [], "5": [] },
        "__fileNumber": null
    };

    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    document.getElementById("genreSelect").appendChild(opt);

    document.getElementById("genreSelect").value = name;
    currentGenre = name;
    sentences = ALL_GENRES[currentGenre];

    refreshSentenceList();
    refreshStoryList();
    updateOutputJS();
});

/* ============================================================
   ジャンル切り替え
============================================================ */
document.getElementById("genreSelect").addEventListener("change", () => {
    saveLocal();

    currentGenre = genreSelect.value;
    // ★ 前回選択ジャンルを保存
    localStorage.setItem("sentence_manager_lastGenre", currentGenre);
    sentences = ALL_GENRES[currentGenre];

    refreshSentenceList();
    refreshStoryList();
    updateOutputJS();
});

/* ============================================================
   ★ 半角モード切り替えコスト検出
   - 半角英字 a〜z
   - 半角記号 [ ] , . /
   - これらが連続する区間ごとに +1
============================================================ */
function calcHalfwidthSwitchCost(text) {

    // ★ 区切り記号は無視
    text = text.replace(/／→／/g, "");

    // ★ 半角モード必須文字の判定
    const needHalf = ch => {
        // 半角英字
        if (/[a-z]/.test(ch)) return true;

        // 半角記号（全角日本語入力では出ない）
        if ("[]/,.".includes(ch)) return true;

        return false;
    };

    let cost = 0;
    let inHalfBlock = false;

    for (let ch of text) {

        if (needHalf(ch)) {
            // ★ 半角必須文字の「新しい区間」が始まった
            if (!inHalfBlock) {
                cost += 1;      // 切り替えコスト +1
                inHalfBlock = true;
            }
        } else {
            // ★ 半角必須文字以外 → 区間終了
            inHalfBlock = false;
        }
    }

    return cost;
}

/* ============================================================
   スコア計算（通常文）★方式A：字種補正を廃止し量のみで加算
============================================================ */
/* ============================================================
   ★ スコア計算（通常文）
   方式A：字種補正を廃止し、量ベースで構造難度を算出
   ＋ core3 新方式：構造難度 + 打鍵数
============================================================ */
function calcScore(text) {

    /* ------------------------------------------------------------
       ★ 区切り記号「／→／」は評価に含めない
    ------------------------------------------------------------ */
    text = text.replace(/／→／/g, "");

    /* ------------------------------------------------------------
       ★ UI が存在すれば UI の値、無ければ固定値 1.0
    ------------------------------------------------------------ */
    const wType  = (typeof w_type  === "object" && w_type.value  !== undefined) ? Number(w_type.value)  : 1;
    const wLen   = (typeof w_length === "object" && w_length.value !== undefined) ? Number(w_length.value) : 1;
    const wRoma  = (typeof w_romaji === "object" && w_romaji.value !== undefined) ? Number(w_romaji.value) : 1;
    const wAlpha = (typeof w_alpha  === "object" && w_alpha.value  !== undefined) ? Number(w_alpha.value)  : 1;
    const wMix   = (typeof w_mix    === "object" && w_mix.value    !== undefined) ? Number(w_mix.value)    : 1;
    const wSym   = (typeof w_symbol === "object" && w_symbol.value !== undefined) ? Number(w_symbol.value) : 1;

    /* ------------------------------------------------------------
       ★ IME不要記号（キー数）辞書
    ------------------------------------------------------------ */
    const symbolKeyCost = {
        "-":1,"^":1,"\\":1,"@":1,"[":1,";":1,":":1,"]":1,",":1,".":1,"/":1,
        "ー":1,"＾":1,"￥":1,"＠":1,"「":1,"；":1,"：":1,"」":1,"、":1,"。":1,"・":1,

        "!":2,"\"":2,"#":2,"$":2,"%":2,"&":2,"'":2,"(":2,")":2,
        "=":2,"~":2,"|":2,"`":2,"{":2,"+":2,"*":2,"}":2,"<":2,">":2,"?":2,"_":2,

        "！":2,"”":2,"＃":2,"＄":2,"％":2,"＆":2,"’":2,"（":2,"）":2,
        "＝":2,"～":2,"｜":2,"‘":2,"｛":2,"＋":2,"＊":2,"｝":2,"＜":2,"＞":2,"？":2,"＿":2,

        "ｰ":2,"｢":2,"｣":2,"､":2,"｡":2,"･":2
    };

    /* ------------------------------------------------------------
       ★ 字種カウント（方式A：量ベース）
    ------------------------------------------------------------ */
    let countKata = 0;
    let countKanji = 0;
    let countNum = 0;
    let countAlpha = 0;
    let countSymbol = 0;

    let romajiScore = 0;
    let symbolScore = 0;

    let maxAlphaRun = 0;
    let currentAlphaRun = 0;

    let hasFullAlpha = false, hasHalfAlpha = false;
    let hasFullNum = false, hasHalfNum = false;
    let hasFullSym = false, hasHalfSym = false;

    let fullAlphaCount = 0, halfAlphaCount = 0;
    let fullNumCount = 0, halfNumCount = 0;
    let fullSymCount = 0, halfSymCount = 0;

    /* ------------------------------------------------------------
       ★ 文字ごとの処理
    ------------------------------------------------------------ */
    for (let ch of text) {

        // ★ 字種カウント
        if (/[ァ-ン]/.test(ch)) countKata++;
        else if (/[一-龠々]/.test(ch)) countKanji++;
        else if (/[0-9]/.test(ch)) countNum++;
        else if (/[A-Za-z]/.test(ch)) countAlpha++;
        else if (/[\uFF21-\uFF3A\uFF41-\uFF5A]/.test(ch)) countAlpha++;
        else if (/[^ぁ-んァ-ン一-龠々A-Za-z0-9]/.test(ch)) {

            // ★ IME不要記号
            if (symbolKeyCost[ch] !== undefined) {
                symbolScore += (symbolKeyCost[ch] === 1 ? 0.05 : 0.15);
            }
            // ★ IME必須記号
            else {
                symbolScore += 0.6;
                countSymbol++;
            }
        }

        // ★ 英字連続スコア
        if (/[A-Za-z\uFF21-\uFF3A\uFF41-\uFF5A]/.test(ch)) {
            currentAlphaRun++;
            maxAlphaRun = Math.max(maxAlphaRun, currentAlphaRun);
        } else {
            currentAlphaRun = 0;
        }

        // ★ ローマ字難スコア
        if (ch === "ゃ" || ch === "ゅ" || ch === "ょ") romajiScore += 0.5;
        if (ch === "っ") romajiScore += 1;
        if (ch === "ん") romajiScore += 0.2;
        if (ch === "ー") romajiScore += 0.2;
        if (ch === "じ" || ch === "ぢ" || ch === "づ") romajiScore += 0.5;

        // ★ 全角混在判定
        if (/[\uFF21-\uFF3A\uFF41-\uFF5A]/.test(ch)) { hasFullAlpha = true; fullAlphaCount++; }
        if (/[A-Za-z]/.test(ch)) { hasHalfAlpha = true; halfAlphaCount++; }

        if (/[\uFF10-\uFF19]/.test(ch)) { hasFullNum = true; fullNumCount++; }
        if (/[0-9]/.test(ch)) { hasHalfNum = true; halfNumCount++; }

        if (/[\uFF01-\uFF5E]/.test(ch)) { hasFullSym = true; fullSymCount++; }
        if (/[^ぁ-んァ-ン一-龠々A-Za-z0-9]/.test(ch)) { hasHalfSym = true; halfSymCount++; }
    }

    /* ------------------------------------------------------------
       ★ 混在スコア（量ベース）
    ------------------------------------------------------------ */
    let mixScore = 0;
    if (hasFullAlpha && hasHalfAlpha) mixScore += (fullAlphaCount + halfAlphaCount) * 0.1;
    if (hasFullNum && hasHalfNum)     mixScore += (fullNumCount + halfNumCount) * 0.1;
    if (hasFullSym && hasHalfSym)     mixScore += (fullSymCount + halfSymCount) * 0.1;

    /* ------------------------------------------------------------
       ★ 種類スコア（量ベース）
    ------------------------------------------------------------ */
    let typeCount =
        countKata * 0.05 +
        countKanji * 0.5 +
        countNum  * 0.05 +
        countAlpha * 0.35 +
        countSymbol * 1;

    /* ------------------------------------------------------------
       ★ 文章長スコア（core3 と同じ二次関数）
    ------------------------------------------------------------ */
    let lengthScore = text.length * text.length / 100;

    /* ------------------------------------------------------------
       ★ 英字連続スコア
    ------------------------------------------------------------ */
    let alphaScore = 0;
    if (maxAlphaRun > 2) {
        alphaScore = Math.pow(maxAlphaRun - 2, 2) / 10;
    }

    /* ------------------------------------------------------------
       ★ 構造難度（方式A）
    ------------------------------------------------------------ */
    let struct =
        typeCount * wType +
        lengthScore * wLen +
        romajiScore * wRoma +
        alphaScore * wAlpha +
        mixScore * wMix +
        symbolScore * wSym +
        calcHalfwidthSwitchCost(text);

    /* ------------------------------------------------------------
       ★ 新方式：構造難度 + 打鍵数（core3 と完全一致）
    ------------------------------------------------------------ */
    const keyCount = countMinKeys(text);
    const total = struct + keyCount;

    /* ------------------------------------------------------------
       ★ 結果返却（core3 と同じ detail 構造）
    ------------------------------------------------------------ */
    return {
        total,
        detail: {
            typeCount,
            lengthScore,
            romajiScore,
            alphaScore,
            mixScore,
            symbolScore,
            keyCount,
            struct
        }
    };
}

/* ============================================================
   物語用スコア計算（文章長の重みを軽減）
============================================================ */
function calcStoryScore(text) {

    text = text.replace(/／→／/g, "");

    const base = calcScore(text);

    const storyLenWeight =
        (typeof w_story_length === "object" && w_story_length.value !== undefined)
            ? Number(w_story_length.value)
            : 0.33;

    const adjustedLength = base.detail.lengthScore * storyLenWeight;

    let struct =
        base.detail.typeCount   * 1 +
        adjustedLength           * 1 +
        base.detail.romajiScore * 1 +
        base.detail.alphaScore  * 1 +
        base.detail.mixScore    * 1 +
        base.detail.symbolScore * 1 +
        calcHalfwidthSwitchCost(text);

    const keyCount = countMinKeys(text);
    const total = struct + keyCount;

    return total;
}

/* ============================================================
   ランク判定（通常文）
============================================================ */
function judgeRank(score) {
    let b1v = Number(b1.value);
    let b2v = Number(b2.value);
    let b3v = Number(b3.value);
    let b4v = Number(b4.value);

    if (score <= b1v) return 1;
    if (score <= b2v) return 2;
    if (score <= b3v) return 3;
    if (score <= b4v) return 4;
    return 5;
}

/* ============================================================
   ランク判定（物語用）
============================================================ */
function judgeStoryRank(score) {
    let s1 = Number(sb1.value);
    let s2 = Number(sb2.value);
    let s3 = Number(sb3.value);
    let s4 = Number(sb4.value);

    if (score <= s1) return 1;
    if (score <= s2) return 2;
    if (score <= s3) return 3;
    if (score <= s4) return 4;
    return 5;
}
/* ============================================================
   ★ 自動フリガナ変換（漢字→●）＋区切り対応
============================================================ */
document.getElementById("autoKanaBtn").addEventListener("click", () => {
    let src = document.getElementById("addText").value;

    // text を区切りで分割
    const parts = src.split("／→／").map(s => s.trim());

    const kanaParts = parts.map(tp => {
        let kp = "";
        for (let ch of tp.replace(/／→／/g, "")) {
            if (/[一-龯々〆〇]/.test(ch)) kp += "●";
            else if (/[ァ-ヶ]/.test(ch)) kp += String.fromCharCode(ch.charCodeAt(0) - 0x60);
            else kp += ch;
        }
        return kp;
    });

    document.getElementById("addKana").value = kanaParts.join("／→／");
});

/* ============================================================
   文章追加（通常文 or 物語）
============================================================ */
document.getElementById("addBtn").addEventListener("click", () => {
    const text = addText.value.trim();
    const kana = addKana.value.trim();

    if (!text) return;

    const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(p => p);

    const isStory = document.getElementById("storyMode").checked;

    paragraphs.forEach(p => {

        // ★ 物語の場合は text/kana を／→／で同期分割する
        if (isStory) {

            // 文章を分割
            const textParts = p
                .split("／→／")
                .map(s => s.trim())
                .filter(s => s.length > 0);

            // フリガナも分割
            let kanaParts = kana
                .split("／→／")
                .map(s => s.trim())
                .filter(s => s.length > 0);

            // ★ フリガナが区切られていない場合は自動分割
            if (kanaParts.length !== textParts.length) {

                const rawKana = kana.replace(/／→／/g, "");
                let pos = 0;
                const autoKanaParts = [];

                textParts.forEach(tp => {
                    const len = tp.length;
                    autoKanaParts.push(rawKana.slice(pos, pos + len));
                    pos += len;
                });

                kanaParts = autoKanaParts;
            }

            // ★ text/kana を再結合して登録
            const mergedText = textParts.join("／→／");
            const mergedKana = kanaParts.join("／→／");

            const score = calcStoryScore(mergedText);
            const rank = judgeStoryRank(score);
            rankFoldState.story[rank] = false;
            saveFoldState();

            sentences.story[rank].push({
                text: mergedText,
                kana: mergedKana
            });

        } else {
            // ★ 通常文は従来通り
            const sc = calcScore(p);
            const rank = judgeRank(sc.total);
            sentences[rank].push({ text: p, kana: kana || "" });
            rankFoldState.normal[rank] = false;
            saveFoldState();

        }
    });

    addText.value = "";
    addKana.value = "";
    saveLocal();
    refreshSentenceList();
    refreshStoryList();
    updateOutputJS();
});

// 追加出題文のスコア表示
function updateAddScoreDisplay() {
    const text = addText.value.trim();
    const isStory = storyMode.checked;

    let score = 0;
    let rank = 1;

    if (text) {
        if (isStory) {
            score = calcStoryScore(text);
            rank = judgeStoryRank(score);
            addScoreDisplay.textContent =
                `物語スコア: ${score.toFixed(2)}（★${rank}）`;
        } else {
            const sc = calcScore(text);
            score = sc.total;
            rank = judgeRank(score);
            addScoreDisplay.textContent =
                `通常文スコア: ${score.toFixed(2)}（★${rank}）`;
        }
    } else {
        // ★ 空欄でも常時表示（0.00 に統一）
        if (isStory) {
            addScoreDisplay.textContent = `物語スコア: 0.00（★1）`;
        } else {
            addScoreDisplay.textContent = `通常文スコア: 0.00（★1）`;
        }
    }
}

addText.addEventListener("input", updateAddScoreDisplay);
storyMode.addEventListener("change", updateAddScoreDisplay);

/* ============================================================
   文章一覧の更新（通常文）
============================================================ */
function refreshSentenceList() {
    const container = document.getElementById("sentenceList");
    container.innerHTML = "";

    for (let r = 1; r <= 5; r++) {
        const block = document.createElement("div");
        block.className = "rank-block";

        // ★ 折り畳みヘッダー
        const header = document.createElement("h3");
        header.innerText = `★${r}（クリックで折り畳み開閉）`;
        header.classList.add("rank-header");
        block.appendChild(header);

        // ★ 折り畳み対象コンテンツ（必ず header の直後）
        const content = document.createElement("div");
        content.className = "rank-content";

        sentences[r].forEach((obj, idx) => {
            const txt = obj.text;
            const kana = obj.kana;

            const sc = calcScore(txt);
            const rank = judgeRank(sc.total);

            const div = document.createElement("div");
            div.className = "sentence-item";

            div.innerHTML = `
                <textarea data-r="${r}" data-i="${idx}" class="normal-edit" rows="3">${txt}</textarea>
                <textarea data-r="${r}" data-i="${idx}" class="normal-kana-edit" rows="3">${kana}</textarea>
                <button data-r="${r}" data-i="${idx}" class="normal-auto-kana" tabindex="-1">フリガナ自動生成（漢字→●）</button>
                <button data-r="${r}" data-i="${idx}" class="del-normal" tabindex="-1">削除</button>
                <div class="score-detail normal-score" data-r="${r}" data-i="${idx}">
                    スコア: ${sc.total.toFixed(2)} → ★${rank}
                </div>
            `;

            content.appendChild(div);
        });

        // ★ 中身がないランクは非表示
        if (sentences[r].length === 0) {
            block.style.display = "none";
        }

        // ★ content を最後に追加（header の直後に確定配置）
        block.appendChild(content);
        container.appendChild(block);
        // ★ 折り畳み状態を反映
document.querySelectorAll("#sentenceList .rank-block").forEach((block, idx) => {
    const r = idx + 1;
    const content = block.querySelector(".rank-content");
    if (!content) return;

    content.style.display = rankFoldState.normal[r] ? "none" : "block";
    // ★ Enter 禁止（通常文）

    document.querySelectorAll(".normal-edit, .normal-kana-edit").forEach(ta => {
        ta.addEventListener("keydown", preventEnter);
    });

});

    }

/* --- 通常文全体：／→／ 全削除 --- */
document.getElementById("removeAllSplitsNormal").addEventListener("click", () => {

    for (let r = 1; r <= 5; r++) {
        sentences[r].forEach(obj => {
            obj.text = obj.text.replace(/／→／/g, "");
            obj.kana = obj.kana.replace(/／→／/g, "");
        });
    }

    saveLocal();
    refreshSentenceList();
    updateOutputJS();
});

/* --- 編集イベント（text） --- */
document.querySelectorAll(".normal-edit").forEach(ta => {

    // ★ 初期描画時に色判定する（これがないと赤くならない）
    checkSplit(ta);

    ta.addEventListener("input", () => {
        const r = ta.dataset.r;
        const i = ta.dataset.i;

        sentences[r][i].text = ta.value;
        saveLocal();

        const sc = calcScore(ta.value);
        const rank = judgeRank(sc.total);

        const scoreDiv = document.querySelector(
            `.normal-score[data-r="${r}"][data-i="${i}"]`
        );
        if (scoreDiv) {
            scoreDiv.textContent = `スコア: ${sc.total.toFixed(2)} → ★${rank}`;
        }

        updateOutputJS();
    });
});


    /* --- 編集イベント（kana） --- */
    document.querySelectorAll(".normal-kana-edit").forEach(ta => {

    // ★ 初期描画時に色判定する（これがないと赤くならない）
    checkSplit(ta);

        ta.addEventListener("input", () => {
            const r = ta.dataset.r;
            const i = ta.dataset.i;

            sentences[r][i].kana = ta.value;
            saveLocal();
            updateOutputJS();
        });
    });
    
document.addEventListener("input", (e) => {
    const ta = e.target;
    if (!ta || ta.tagName !== "TEXTAREA") return;

    if (ta.classList.contains("normal-edit") ||
        ta.classList.contains("normal-kana-edit")) {
        checkSplit(ta);
    }
});

    /* --- 削除イベント --- */
    document.querySelectorAll(".del-normal").forEach(btn => {
        btn.addEventListener("click", () => {
            const r = btn.dataset.r;
            const i = btn.dataset.i;

            sentences[r].splice(i, 1);
            saveLocal();

            refreshSentenceList();
            refreshStoryList();
            updateOutputJS();
        });
    });

    /* --- 自動変換イベント（通常文） --- */
    document.querySelectorAll(".normal-auto-kana").forEach(btn => {
        btn.addEventListener("click", () => {
            const r = btn.dataset.r;
            const i = btn.dataset.i;

            let text = sentences[r][i].text || "";

            // ★ 区切り記号「／→／」はフリガナに含めない
            text = text.replace(/／→／/g, "");

            let kana = "";

            for (let ch of text) {
                if (/[一-龯々〆〇]/.test(ch)) kana += "●";
                else if (/[ァ-ヶ]/.test(ch)) kana += String.fromCharCode(ch.charCodeAt(0) - 0x60);
                else kana += ch;
            }

            sentences[r][i].kana = kana;
            saveLocal();
            refreshSentenceList();
            updateOutputJS();
        });
    });
}

/* ============================================================
   ★ 物語一覧の更新
============================================================ */
function refreshStoryList() {
    const box = document.getElementById("storyEditor");
    box.innerHTML = "";

    for (let r = 1; r <= 5; r++) {
        const wrap = document.createElement("div");
        wrap.className = "rank-block";

        // ★ 折り畳みヘッダー
        const header = document.createElement("h3");
        header.innerText = `★${r} 物語（クリックで折り畳み開閉）`;
        header.classList.add("rank-header");
        wrap.appendChild(header);

        // ★ 折り畳み対象コンテンツ
        const content = document.createElement("div");
        content.className = "rank-content";

        const list = sentences.story[r];

        list.forEach((obj, idx) => {
            const text = obj.text.trim();
            const kana = obj.kana.trim();
            const score = calcStoryScore(text);
            const rank = judgeStoryRank(score);

            const div = document.createElement("div");
            div.className = "sentence-item";

            div.innerHTML = `
                <textarea data-sr="${r}" data-i="${idx}" class="story-edit" rows="5">${text}</textarea>
                <textarea data-sr="${r}" data-i="${idx}" class="story-kana-edit" rows="5">${kana}</textarea>
                <br>
                <button data-sr="${r}" data-i="${idx}" class="story-auto-kana" tabindex="-1">フリガナ自動生成（漢字→●）</button>
                <button data-sr="${r}" data-i="${idx}" class="story-del" tabindex="-1">削除</button>
                <button data-sr="${r}" data-i="${idx}" class="story-insert-split" tabindex="-1">指定箇所に区切り（／→／）挿入</button>
                <button data-sr="${r}" data-i="${idx}" class="story-remove-split" tabindex="-1">／→／ 全削除</button>
                <button data-sr="${r}" data-i="${idx}" class="story-convert-dots" tabindex="-1">末尾以外の「。」を「。／→／」に置換</button>
                <div class="score-detail story-score" data-sr="${r}" data-i="${idx}">
                    スコア: ${score.toFixed(2)} → ★${rank}
                </div>
                <hr>
            `;

            content.appendChild(div);
        });

        // ★ 中身がないランクは非表示
        if (list.length === 0) {
            wrap.style.display = "none";
        }

        wrap.appendChild(content);
        box.appendChild(wrap);
        
// ★ 折り畳み状態を反映
document.querySelectorAll("#storyEditor .rank-block").forEach((block, idx) => {
    const r = idx + 1;
    const content = block.querySelector(".rank-content");
    if (!content) return;

    content.style.display = rankFoldState.story[r] ? "none" : "block";

    // ★ Enter 禁止（物語）
    document.querySelectorAll(".story-edit, .story-kana-edit").forEach(ta => {
        ta.addEventListener("keydown", preventEnter);
    });

});

    }

/* --- 物語全体：／→／ 全削除 --- */
document.getElementById("removeAllSplitsStory").addEventListener("click", () => {

    for (let r = 1; r <= 5; r++) {
        sentences.story[r].forEach(obj => {
            obj.text = obj.text.replace(/／→／/g, "");
            obj.kana = obj.kana.replace(/／→／/g, "");
        });
    }

    saveLocal();
    refreshStoryList();
    updateOutputJS();
});

/* --- 物語全体：末尾以外の「。」→「。／→／」置換 --- */
document.getElementById("convertDotsStory").addEventListener("click", () => {

    for (let r = 1; r <= 5; r++) {
        sentences.story[r].forEach(obj => {

            // text
            {
                let v = obj.text.replace(/／→／/g, "");
                const endsWithDot = v.endsWith("。");
                const core = endsWithDot ? v.slice(0, -1) : v;
                obj.text = endsWithDot ? core.replace(/。/g, "。／→／") + "。" : core.replace(/。/g, "。／→／");
            }

            // kana
            {
                let v = obj.kana.replace(/／→／/g, "");
                const endsWithDot = v.endsWith("。");
                const core = endsWithDot ? v.slice(0, -1) : v;
                obj.kana = endsWithDot ? core.replace(/。/g, "。／→／") + "。" : core.replace(/。/g, "。／→／");
            }
        });
    }

    saveLocal();
    refreshStoryList();
    updateOutputJS();
});

    /* --- 編集イベント --- */
document.querySelectorAll(".story-edit").forEach(ta => {
    ta.addEventListener("input", () => {
        const r = ta.dataset.sr;
        const i = ta.dataset.i;
        sentences.story[r][i].text = ta.value;
        saveLocal();
        updateStoryScoreDisplay(r, i, ta.value);
        updateOutputJS();

        checkSplit(ta); // ★ 区切りチェック
    });

    checkSplit(ta); // ★ 初期反映
});

document.querySelectorAll(".story-kana-edit").forEach(ta => {
    ta.addEventListener("input", () => {
        const r = ta.dataset.sr;
        const i = ta.dataset.i;
        sentences.story[r][i].kana = ta.value;
        saveLocal();
        updateOutputJS();

        checkSplit(ta); // ★ 区切りチェック
    });

    checkSplit(ta); // ★ 初期反映
});
    /* --- 削除イベント --- */
    document.querySelectorAll(".story-del").forEach(btn => {
        btn.addEventListener("click", () => {
            const r = btn.dataset.sr;
            const i = btn.dataset.i;
            sentences.story[r].splice(i, 1);
            saveLocal();
            refreshStoryList();
            updateOutputJS();
        });
    });
    
    /* --- 区切り追加イベント --- */
document.querySelectorAll(".story-insert-split").forEach(btn => {
    btn.addEventListener("mousedown", (e) => {
        e.preventDefault(); // ★ ボタンにフォーカスが移るのを防ぐ

        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        const taText = document.querySelector(`textarea.story-edit[data-sr="${r}"][data-i="${i}"]`);
        const taKana = document.querySelector(`textarea.story-kana-edit[data-sr="${r}"][data-i="${i}"]`);

        let ta = null;

        if (document.activeElement === taText) ta = taText;
        else if (document.activeElement === taKana) ta = taKana;
        else return;

        const pos = ta.selectionStart;
        const v = ta.value;

        // ★ 追加：キャレットが区切り内部なら挿入禁止
        if (isCaretInsideSplit(v, pos)) {
            return;
        }
        
        ta.value = v.slice(0, pos) + "／→／" + v.slice(pos);

        if (ta === taText) sentences.story[r][i].text = ta.value;
        else sentences.story[r][i].kana = ta.value;

        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});

// ★ ／→／全削除
document.querySelectorAll(".story-remove-split").forEach(btn => {
    btn.addEventListener("click", () => {

        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        const taText = document.querySelector(`textarea.story-edit[data-sr="${r}"][data-i="${i}"]`);
        const taKana = document.querySelector(`textarea.story-kana-edit[data-sr="${r}"][data-i="${i}"]`);

        // ★ text と kana を同時に処理（文章追加と同じ）
        taText.value = taText.value.replace(/／→／/g, "");
        taKana.value = taKana.value.replace(/／→／/g, "");

        checkSplit(taText);
        checkSplit(taKana);

        // ★ 保存
        sentences.story[r][i].text = taText.value;
        sentences.story[r][i].kana = taKana.value;

        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});

// ★ 末尾以外の「。」→「。／→／」置換
document.querySelectorAll(".story-convert-dots").forEach(btn => {
    btn.addEventListener("click", () => {

        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        const taText = document.querySelector(`textarea.story-edit[data-sr="${r}"][data-i="${i}"]`);
        const taKana = document.querySelector(`textarea.story-kana-edit[data-sr="${r}"][data-i="${i}"]`);

        // ★ まず区切り全削除
        taText.value = taText.value.replace(/／→／/g, "");
        taKana.value = taKana.value.replace(/／→／/g, "");

        // ★ 文章追加側と同じ処理
        const process = (ta) => {
            let v = ta.value;
            const endsWithDot = v.endsWith("。");
            const core = endsWithDot ? v.slice(0, -1) : v;
            const converted = core.replace(/。/g, "。／→／");
            ta.value = endsWithDot ? converted + "。" : converted;
            checkSplit(ta);
        };

        process(taText);
        process(taKana);

        // ★ 保存
        sentences.story[r][i].text = taText.value;
        sentences.story[r][i].kana = taKana.value;

        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});

    /* --- 旧区切り追加イベント --- */
    document.querySelectorAll(".story-split").forEach(btn => {
        btn.addEventListener("click", () => {
            const r = btn.dataset.sr;
            const i = btn.dataset.i;
            let t = sentences.story[r][i].text || "";
            t = t.trim() + "／→／";
            sentences.story[r][i].text = t;
            saveLocal();
            refreshStoryList();
            updateOutputJS();
        });
    });
    
/* --- 旧フリガナ区切り追加イベント（改行なし） --- */
document.querySelectorAll(".story-kana-split").forEach(btn => {
    btn.addEventListener("click", () => {
        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        let k = sentences.story[r][i].kana || "";
        k = k.trim() + "／→／";   // ★ 改行なし

        sentences.story[r][i].kana = k;

        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});

document.addEventListener("click", (e) => {


});

    /* --- 自動変換イベント（物語）区切り対応 --- */
document.querySelectorAll(".story-auto-kana").forEach(btn => {
    btn.addEventListener("click", () => {
        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        let text = sentences.story[r][i].text || "";

        const parts = text.split("／→／").map(s => s.trim());
        const kanaParts = parts.map(tp => {
            let kp = "";
            for (let ch of tp.replace(/／→／/g, "")) {
                if (/[一-龯々〆〇]/.test(ch)) kp += "●";
                else if (/[ァ-ヶ]/.test(ch)) kp += String.fromCharCode(ch.charCodeAt(0) - 0x60);
                else kp += ch;
            }
            return kp;
        });

        sentences.story[r][i].kana = kanaParts.join("／→／");
        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});

document.querySelectorAll(".rank-header").forEach(h => {
    h.addEventListener("click", () => {
        const content = h.nextElementSibling;
        if (!content) return;

        // ★ 折り畳みトグル
        content.style.display =
            content.style.display === "none" ? "block" : "none";
    });
});
}

document.querySelectorAll(".rank-header").forEach(h => {
    h.addEventListener("click", () => {
        const content = h.nextElementSibling;
        if (!content) return;

        // ★ 折り畳みトグル
        content.style.display =
            content.style.display === "none" ? "block" : "none";
    });
});

/* ============================================================
   ★ 物語のスコア表示だけ更新
============================================================ */
function updateStoryScoreDisplay(r, i, text) {
    const score = calcStoryScore(text.trim());
    const rank = judgeStoryRank(score);

    const scoreDiv = document.querySelector(
        `.story-score[data-sr="${r}"][data-i="${i}"]`
    );

    if (scoreDiv) {
        scoreDiv.textContent = `スコア: ${score.toFixed(2)} → ★${rank}`;
    }
}

/* ============================================================
   localStorage 保存
============================================================ */
function saveLocal() {
    localStorage.setItem(
        "sentences_data_" + currentGenre,
        JSON.stringify(ALL_GENRES[currentGenre])
    );
}

/* ============================================================
   JS 出力（text/kana 形式）
============================================================ */
function updateOutputJS() {
    const out = {
        "1": sentences["1"].map(o => ({ text: o.text, kana: o.kana })),
        "2": sentences["2"].map(o => ({ text: o.text, kana: o.kana })),
        "3": sentences["3"].map(o => ({ text: o.text, kana: o.kana })),
        "4": sentences["4"].map(o => ({ text: o.text, kana: o.kana })),
        "5": sentences["5"].map(o => ({ text: o.text, kana: o.kana })),
        "story": {
            "1": sentences.story["1"].map(o => ({ text: o.text, kana: o.kana })),
            "2": sentences.story["2"].map(o => ({ text: o.text, kana: o.kana })),
            "3": sentences.story["3"].map(o => ({ text: o.text, kana: o.kana })),
            "4": sentences.story["4"].map(o => ({ text: o.text, kana: o.kana })),
            "5": sentences.story["5"].map(o => ({ text: o.text, kana: o.kana }))
        }
    };

    const jsText =
`window.__CURRENT_FILE_NUMBER__ = "${sentences.__fileNumber || "XXX"}";

registerSentenceSet("${currentGenre}", ${JSON.stringify(out, null, 2)});`;

    document.getElementById("outputJS").innerText = jsText;
}

/* ============================================================
   ダウンロード機能（story 配列対応）
============================================================ */
document.getElementById("downloadBtn").addEventListener("click", () => {

    let assignedNumber = null;

    const existing = ALL_GENRES[currentGenre]?.__fileNumber;
    if (existing) {
        assignedNumber = existing;
    } else {
        const usedNumbers = new Set();
        for (const genreName in ALL_GENRES) {
            const num = ALL_GENRES[genreName].__fileNumber;
            if (num) usedNumbers.add(num);
        }

        for (let i = 1; i <= 50; i++) {
            const num = String(i).padStart(3, "0");
            if (!usedNumbers.has(num)) {
                assignedNumber = num;
                break;
            }
        }

        if (!assignedNumber) assignedNumber = "999";
    }

    const out = {
        "1": sentences["1"].map(o => ({ text: o.text, kana: o.kana })),
        "2": sentences["2"].map(o => ({ text: o.text, kana: o.kana })),
        "3": sentences["3"].map(o => ({ text: o.text, kana: o.kana })),
        "4": sentences["4"].map(o => ({ text: o.text, kana: o.kana })),
        "5": sentences["5"].map(o => ({ text: o.text, kana: o.kana })),
        "story": {
            "1": sentences.story["1"].map(o => ({ text: o.text, kana: o.kana })),
            "2": sentences.story["2"].map(o => ({ text: o.text, kana: o.kana })),
            "3": sentences.story["3"].map(o => ({ text: o.text, kana: o.kana })),
            "4": sentences.story["4"].map(o => ({ text: o.text, kana: o.kana })),
            "5": sentences.story["5"].map(o => ({ text: o.text, kana: o.kana }))
        }
    };

    const content =
`window.__CURRENT_FILE_NUMBER__ = "${assignedNumber}";

registerSentenceSet("${currentGenre}", ${JSON.stringify(out, null, 2)});`;

    const blob = new Blob([content], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `sentences_data_${assignedNumber}.js`;
    a.click();

    URL.revokeObjectURL(url);
});

/* ============================================================
   修正時の「自動変換（漢字→●）」ボタン表示（HTML側のボタン対応）
============================================================ */

/* --- 通常文：自動変換（漢字→●） --- */
document.querySelectorAll(".normal-auto-kana").forEach(btn => {
    btn.addEventListener("click", () => {
        const r = btn.dataset.r;
        const i = btn.dataset.i;

        const text = sentences[r][i].text;
        let kana = "";

        for (let ch of text) {
            if (/[一-龯々〆〇]/.test(ch)) kana += "●";
            else if (/[ァ-ヶ]/.test(ch)) kana += String.fromCharCode(ch.charCodeAt(0) - 0x60);
            else kana += ch;
        }

        sentences[r][i].kana = kana;
        saveLocal();
        refreshSentenceList();
        updateOutputJS();
    });
});

/* --- 物語文：自動変換（漢字→●） --- */
document.querySelectorAll(".story-auto-kana").forEach(btn => {
    btn.addEventListener("click", () => {
        const r = btn.dataset.sr;
        const i = btn.dataset.i;

        const text = sentences.story[r][i].text;
        let kana = "";

        for (let ch of text) {
            if (/[一-龯々〆〇]/.test(ch)) kana += "●";
            else if (/[ァ-ヶ]/.test(ch)) kana += String.fromCharCode(ch.charCodeAt(0) - 0x60);
            else kana += ch;
        }

        sentences.story[r][i].kana = kana;
        saveLocal();
        refreshStoryList();
        updateOutputJS();
    });
});


/* ============================================================
   sentence_manager のキーだけ削除して再読み込み
============================================================ */
document.getElementById("reloadFromFiles").addEventListener("click", () => {

    if (!confirm("LocalStorage内にあるsentence_managerのジャンルデータを消去し、Typing_Studioフォルダ内のジャンルファイルを読み込みます。よろしいですか？")) {
        return;
    }

    // ★ まず削除対象キーを全部集める
    const keysToDelete = [];

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith("sentences_data_")) {
            keysToDelete.push(key);
        }
    }

    // ★ 集めたキーを削除（ズレが起きない）
    keysToDelete.forEach(key => localStorage.removeItem(key));

    // ★ typing_history や設定は消えない
    location.reload();
});

/* ============================================================
   設定初期化（通常文 + 物語）
============================================================ */
document.getElementById("resetSetting").addEventListener("click", () => {

    // ★ 通常文の文章長スコア重み
    w_length.value = 1.0;

    // ★ 物語文の文章長スコア重み
    w_story_length.value = 0.33;

    // ★ ランク境界値（通常文）
    b1.value = 10;
    b2.value = 20;
    b3.value = 35;
    b4.value = 55;

    // ★ ランク境界値（物語）
    sb1.value = 40;
    sb2.value = 70;
    sb3.value = 110;
    sb4.value = 160;

    // ★ localStorage 初期化（存在する ID のみ）
    [
        "w_length",
        "w_story_length",
        "b1","b2","b3","b4",
        "sb1","sb2","sb3","sb4"
    ].forEach(id => {
        localStorage.removeItem("score_setting_" + id);
    });

    // ★ 再計算
    refreshSentenceList();
    refreshStoryList();
    updateOutputJS();
});


/* ============================================================
   ★ 折り畳みイベント（共通）
============================================================ */
document.addEventListener("click", (e) => {
    if (!e.target.classList.contains("rank-header")) return;

    const block = e.target.closest(".rank-block");
    const content = block.querySelector(".rank-content");
    if (!content) return;

    const parentId = block.parentElement.id;
    const isNormal = parentId === "sentenceList";

    const r = [...block.parentElement.children].indexOf(block) + 1;

    // ★ display ではなく foldState を使う
    const folded = isNormal
        ? rankFoldState.normal[r]
        : rankFoldState.story[r];

    // ★ トグル
    const newFold = !folded;

    content.style.display = newFold ? "none" : "block";

    // ★ 状態保存
    if (isNormal) rankFoldState.normal[r] = newFold;
    else          rankFoldState.story[r]  = newFold;

    saveFoldState();
});

/* ============================================================
   ★ 一括開閉ボタン
============================================================ */
document.getElementById("openAllNormal").addEventListener("click", () => {
    for (let r = 1; r <= 5; r++) rankFoldState.normal[r] = false;
    saveFoldState();
    refreshSentenceList();
});

document.getElementById("closeAllNormal").addEventListener("click", () => {
    for (let r = 1; r <= 5; r++) rankFoldState.normal[r] = true;
    saveFoldState();
    refreshSentenceList();
});

document.getElementById("openAllStory").addEventListener("click", () => {
    for (let r = 1; r <= 5; r++) rankFoldState.story[r] = false;
    saveFoldState();
    refreshStoryList();
});

document.getElementById("closeAllStory").addEventListener("click", () => {
    for (let r = 1; r <= 5; r++) rankFoldState.story[r] = true;
    saveFoldState();
    refreshStoryList();
});


/* ============================================================
   ★ 改行禁止
============================================================ */
function preventEnter(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        return false;
    }
}

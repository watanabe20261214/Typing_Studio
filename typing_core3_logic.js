// typing_core3_logic.js（core1同期版・テーマ別バー対応・最終修正版）

/* ------------------------------
   要約関数（履歴用）
------------------------------ */
function summarizeText(text, max = 20) {
    if (!text) return "";
    return text.length > max ? text.slice(0, max) + "…" : text;
}
/* ------------------------------
   Firefox向け：IMEセッションを安全に終了させてから入力欄をロック
------------------------------ */
function lockTypingArea() {
    typingArea.blur();
    typingArea.value = typingArea.value;
    typingArea.readOnly = true;
}

// ★ ロック解除＋フォーカス復帰
function unlockTypingArea() {
    typingArea.readOnly = false;
    setTimeout(() => typingArea.focus(), 0);
}

/* ------------------------------
   経過秒数
------------------------------ */
function getElapsedSec() {
    if (!startTime) return 0;
    return (Date.now() - startTime) / 1000;
}

/* ------------------------------
   テーマ別バー色
------------------------------ */
function getBarColors() {
    if (document.body.classList.contains("theme-game")) {
        return { blue: "rgba(77,163,255,1)", red: "rgba(255,80,80,1)" };
    }
    if (document.body.classList.contains("theme-minimal")) {
        return { blue: "rgba(80,80,80,1)", red: "rgba(120,120,120,1)" };
    }
    if (document.body.classList.contains("theme-glass")) {
        return { blue: "rgba(77,163,255,0.4)", red: "rgba(255,80,80,0.4)" };
    }
    if (document.body.classList.contains("theme-material")) {
        return { blue: "rgba(77,163,255,0.7)", red: "rgba(255,80,80,0.7)" };
    }
    return { blue: "rgba(77,163,255,0.7)", red: "rgba(255,77,77,0.7)" };
}

/* ------------------------------
   ★ バーフラッシュ（赤バー対応）
------------------------------ */
let barIsRed = false;

function flashBar() {
    storyBarFill.classList.remove("bar-flash-blue", "bar-flash-red");

    if (barIsRed) {
        storyBarFill.classList.add("bar-flash-red");
    } else {
        storyBarFill.classList.add("bar-flash-blue");
    }

    setTimeout(() => {
        storyBarFill.classList.remove("bar-flash-blue", "bar-flash-red");
        updateBarNeon();
    }, 400);
}

/* -------------------------------------
   ★ game用常時バーネオン（赤バー対応）
------------------------------------- */
function updateBarNeon() {
    if (!document.body.classList.contains("theme-game")) {
        storyBarFill.classList.remove("game-neon-blue", "game-neon-red");
        return;
    }

    if (barIsRed) {
        storyBarFill.classList.add("game-neon-red");
        storyBarFill.classList.remove("game-neon-blue");
    } else {
        storyBarFill.classList.add("game-neon-blue");
        storyBarFill.classList.remove("game-neon-red");
    }
}

/* ------------------------------
   タイマー
------------------------------ */
function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        const elapsed = getElapsedSec();
        const colors = getBarColors();
        updateBarNeon();

        if (rankSelect.value.endsWith("story")) {

            storyBarFill.style.background = colors.blue;
            barIsRed = false;

            remainingTime.innerText = "経過時間: " + elapsed.toFixed(3) + " 秒";
            elapsedSec = elapsed.toFixed(3);
            updateStoryProgress();

        } else {

            const limit = Number(timerSetting.value);
            const remaining = limit - elapsed;

            const displayRemaining = Math.max(0, remaining);

            remainingTime.innerText = "残り時間: " + displayRemaining.toFixed(3) + " 秒";
            elapsedSec = elapsed.toFixed(3);

            const percent = Math.max(0, (remaining / limit) * 100);
            storyBarFill.style.width = percent + "%";

            if (percent <= 10) {
                storyBarFill.style.background = colors.red;
                barIsRed = true;
            } else {
                storyBarFill.style.background = colors.blue;
                barIsRed = false;
            }

            if (remaining <= 0) {
                failReason = "timeout";
                clearInterval(timerInterval);
                timerStarted = false;

                if (modeSelect.value === "single") {
                    endSingleMode(false);
                } else if (modeSelect.value === "continuous") {
                    endContinuousMode();
                }
            }
        }

    }, 100);
}

/* ------------------------------
複数文の最小変換数＝表示中の文ごとに１回
------------------------------ */
function calcRequiredKeysForNormal(text) {
    if (!text) return 0;
    return calcRequiredKeys(text);
}

function calcRequiredKeysForStory(text) {
    if (!text) return 0;

    const parts = text.split("／→／").map(s => s.trim()).filter(s => s.length > 0);

    let total = 0;
    parts.forEach(part => {
        total += calcRequiredKeys(part);
    });

    return total;
}

/* ------------------------------
   全角英字セット判定（F7/F9）
------------------------------ */
function countFullwidthLowerSets(text) {
    let count = 0;
    let inSet = false;
    let hasVowel = false;

    const isFullLower = ch => ch >= "ａ" && ch <= "ｚ";
    const isFullLowerVowel = ch =>
        ch === "ａ" || ch === "ｉ" || ch === "ｕ" || ch === "ｅ" || ch === "ｏ";

    for (let ch of text) {
        if (isFullLower(ch)) {
            if (!inSet) {
                inSet = true;
                hasVowel = false;
            }
            if (isFullLowerVowel(ch)) {
                hasVowel = true;
            }
        } else {
            if (inSet && hasVowel) count++;
            inSet = false;
        }
    }

    if (inSet && hasVowel) count++;

    return count;
}

function countFullwidthUpperSets(text) {
    let count = 0;
    let inSet = false;

    const isFullUpper = ch => ch >= "Ａ" && ch <= "Ｚ";

    for (let ch of text) {
        if (isFullUpper(ch)) {
            if (!inSet) inSet = true;
        } else {
            if (inSet) count++;
            inSet = false;
        }
    }

    if (inSet) count++;

    return count;
}

/* ------------------------------
   最短打数（最短ローマ字）
------------------------------ */
function calcRequiredKeys(text) {
    if (!text) return 0;

    const base = countMinKeys(text);
    const fullLowerSets = countFullwidthLowerSets(text);
    const fullUpperSets = countFullwidthUpperSets(text);
    const needConvert = hasKanjiOrSymbol(text) ? 1 : 0;
    const enterKey = 1;

    return base + fullLowerSets + fullUpperSets + needConvert + enterKey;
}

/* ------------------------------
   一致文字数
------------------------------ */
function countMatchedChars(target, input) {
    let count = 0;
    for (let i = 0; i < Math.min(target.length, input.length); i++) {
        if (target[i] === input[i]) count++;
        else break;
    }
    return count;
}

/* ------------------------------
   一致字数ぶんの最短打数
------------------------------ */
function calcRequiredKeysPartial(text, matchedCount) {
    if (!text || matchedCount <= 0) return 0;

    const partial = text.slice(0, matchedCount);

    const base = countMinKeys(partial);
    const fullLowerSets = countFullwidthLowerSets(partial);
    const fullUpperSets = countFullwidthUpperSets(partial);

    return base + fullLowerSets + fullUpperSets;
}

/* ------------------------------
   CPM ランク
------------------------------ */
function cpmRank(cpm) {
    if (cpm < 150) return "★1（初心者：タイピング人口全体の約40〜50％。ゆっくりでOK）";
    if (cpm < 250) return "★2（初級：タイピング人口全体の約30％。中間層。日常入力は問題なし）";
    if (cpm < 350) return "★3（中級：タイピング人口全体の約15％。一般的に速い部類）";
    if (cpm < 450) return "★4（上級：タイピング人口全体の約4～5％。上級者。タイピングが趣味？）";
    return "★5（超上級：タイピング人口全体の1％未満。競技勢クラス）";
}

/* ------------------------------
   確定済みF9ブロック数（一致部分から計算）
   ・全角英字セットの直後が「ひらがな or 漢字」なら Enter 必要
   ・カタカナの場合は Enter 不要（F7変換で確定扱い）
------------------------------ */
function countConfirmedF9Blocks(matchedText) {

    let blocks = 0;
    let inSet = false;
    let hasVowel = false;

    const isFullLower = ch => ch >= "ａ" && ch <= "ｚ";
    const isFullLowerVowel = ch =>
        ch === "ａ" || ch === "ｉ" || ch === "ｕ" || ch === "ｅ" || ch === "ｏ";

    const isFullUpper = ch => ch >= "Ａ" && ch <= "Ｚ";

    const isHiraganaOrKanji = ch =>
        /[ぁ-ん一-龯々〆〇]/.test(ch);   // ★ Enter必要境界

    const isKatakana = ch =>
        /[ァ-ヶ]/.test(ch);              // ★ Enter不要境界（F7確定扱い）

    for (let i = 0; i < matchedText.length; i++) {
        const ch = matchedText[i];

        // 全角小文字セット
        if (isFullLower(ch)) {
            if (!inSet) {
                inSet = true;
                hasVowel = false;
            }
            if (isFullLowerVowel(ch)) {
                hasVowel = true;
            }
            continue;
        }

        // 全角大文字セット
        if (isFullUpper(ch)) {
            if (!inSet) {
                inSet = true;
                hasVowel = true; // 大文字は母音判定不要
            }
            continue;
        }

        // ★ セット終了 → 次の文字で境界判定
        if (inSet && hasVowel) {

            const next = ch; // 今の ch が境界文字

            if (isHiraganaOrKanji(next)) {
                blocks++;        // ★ Enter必要
            }
            // カタカナは Enter不要なので何もしない
        }

        inSet = false;
        hasVowel = false;
    }

    return blocks;
}

/* ============================================================
   ★ 新方式：総合負荷スコア（打鍵数＋構造難度）
============================================================ */
function calcLoadScore(text) {

    // 区切り記号は除去
    text = text.replace(/／→／/g, "");

    // ① 打鍵数（物理負荷）
    const keyCount = countMinKeys(text);

    // ② 構造難度（方式Aの total）
    const struct = calcScore(text).total;

    // ③ 総合負荷
    const totalLoad = keyCount + struct;

    // ④ 1文字あたり負荷（負荷指数）
    const loadIndex = totalLoad / text.length;

    return {
        keyCount,
        struct,
        totalLoad,
        loadIndex
    };
}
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
   ★ スコア計算（通常文）
   方式A：字種補正を廃止し、量ベースで構造難度を算出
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

            if (symbolKeyCost[ch] !== undefined) {
                symbolScore += (symbolKeyCost[ch] === 1 ? 0.05 : 0.15);
            } else {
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
       ★ 合計（構造難度）
    ------------------------------------------------------------ */
    let total =
        typeCount * wType +
        lengthScore * wLen +
        romajiScore * wRoma +
        alphaScore * wAlpha +
        mixScore * wMix +
        symbolScore * wSym +
        calcHalfwidthSwitchCost(text);

    /* ------------------------------------------------------------
       ★ 結果返却（core3 は構造難度のみ返す）
    ------------------------------------------------------------ */
    return {
        total,
        detail: {
            typeCount,
            lengthScore,
            romajiScore,
            alphaScore,
            mixScore,
            symbolScore
        }
    };
}

/* ============================================================
   物語用スコア計算（文章長の重みを軽減）
============================================================ */
function calcStoryScore(text) {

    text = text.replace(/／→／/g, "");

    const base = calcScore(text);

    // ★ 文章長スコア重みだけ UI から読む
    const storyLenWeight =
        (typeof w_story_length === "object" && w_story_length.value !== undefined)
            ? Number(w_story_length.value)
            : 0.33;

    const adjustedLength = base.detail.lengthScore * storyLenWeight;

    const total =
        base.detail.typeCount   * 1 +
        adjustedLength           * 1 +
        base.detail.romajiScore * 1 +
        base.detail.alphaScore  * 1 +
        base.detail.mixScore    * 1 +
        base.detail.symbolScore * 1 +
        calcHalfwidthSwitchCost(text);

    return total;
}

/* ============================================================
   変換負荷（Conversion Load Index）
============================================================ */
function calcConversionLoad(text) {

    if (!text) return 1;

    // 区切り除去
    const clean = text.replace(/／→／/g, "");

    // 文字種カウント（core3_calcScore と同じ方式A）
    let countKata = 0;
    let countKanji = 0;
    let countNum = 0;
    let countAlpha = 0;
    let countSymbol = 0;

    for (let ch of clean) {

        if (/[ァ-ン]/.test(ch)) countKata++;
        else if (/[一-龠々]/.test(ch)) countKanji++;
        else if (/[0-9]/.test(ch)) countNum++;
        else if (/[A-Za-z]/.test(ch)) countAlpha++;
        else if (/[\uFF21-\uFF3A\uFF41-\uFF5A]/.test(ch)) countAlpha++;
        else if (/[^ぁ-んァ-ン一-龠々A-Za-z0-9]/.test(ch)) countSymbol++;
    }

    const typeCount =
        countKata * 0.05 +
        countKanji * 0.5 +
        countNum  * 0.05 +
        countAlpha * 0.35 +
        countSymbol * 1;

    const length = clean.length || 1;

    return typeCount / length;
}

/* ============================================================
   負荷補正CPM（Adjusted CPM）
============================================================ */
function calcAdjustedCPM(cpm, load) {
    if (!load || load <= 0) return cpm;
    return Math.floor(cpm * load);
}

/* ------------------------------
   一文モード終了
------------------------------ */
function endSingleMode(completed) {

    if (typingArea.disabled || typingArea.readOnly) return;

    flashBar();
    lockTypingArea();

    if (completed) {
        typingArea.classList.add("flash-blue");
        if (document.body.classList.contains("theme-game")) {
            TSGameEffects.showClearEffect();
        }
        setTimeout(() => typingArea.classList.remove("flash-blue"), 400);
    } else {
        typingArea.classList.add("flash-red");
        if (document.body.classList.contains("theme-game")) {
            TSGameEffects.showGameOverEffect();
        }
        setTimeout(() => typingArea.classList.remove("flash-red"), 400);
    }

    const limit = Number(timerSetting.value);
    const elapsedRaw = Number(elapsedSec);
    const elapsed = Math.min(elapsedRaw, limit).toFixed(3);

    const matched = countMatchedChars(currentText, typingArea.value);
    const chars = matched;

    const matchedText = currentText.slice(0, matched);

    let required = calcRequiredKeysPartial(currentText, matched);

    if (matched > 0 && hasKanjiOrSymbol(currentText.slice(0, matched))) {
        required += 1;
    }

    // ★ 一致部分から確定済みF9ブロック数を加算
    const f9Blocks = countConfirmedF9Blocks(matchedText);
    if (f9Blocks > 0) {
        required += f9Blocks;
    }

    if (typingArea.value.length > 0) {
        actualKeyCount += 1;
    }

    if (failReason === "mistype" || completed) {
        required += 1;
    }

    const actual = actualKeyCount;
    const totalText = currentText.length;
    const efficiency = actual > 0 ? (required / actual).toFixed(2) : "0.00";
    const cpm = Math.floor((chars / elapsed) * 60);
        // ★ 変換負荷と負荷補正CPM
    const load = calcLoadScore(currentText).loadIndex;
    const adjCPM = calcAdjustedCPM(cpm, load);

    const reasonText =
        completed ? "（クリア）"
        : (failReason === "mistype" ? "（タイプミス）" : "（時間切れ）");

    result.innerHTML = `
        <div><br>一文モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            出題字数: ${totalText}　
            一致字数: ${chars}　
            変換負荷: ${load.toFixed(3)}　
            負荷補正CPM: ${adjCPM}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;

/* ------------------------------

    result.innerHTML = `
        <div><br>一文モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            最短打数: ${required}　
            実測打数: ${actual}　
            打鍵効率: ${efficiency}　
            出題字数: ${totalText}　
            一致字数: ${chars}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;
------------------------------ */

    saveHistory({
        date: new Date().toLocaleString(),
        mode: "single",
        rank: rankSelect.value,
        genre: currentGenre,
        text: summarizeText(currentText),
        elapsed: elapsed,
        required: required,
        actual: actual,
        efficiency: efficiency,
        cpm: cpm,
        chars: chars,
        totalText: totalText,
        load: load,
        adjCPM: adjCPM
    });

    refreshAllFilters();

    failReason = null;

    lastValue = ""; // ★ core2 と同期

    if (autoResetToggle.checked) {
        const delay = Number(autoResetDelay.value) || 0;
        lockTypingArea();
        setTimeout(() => {
            resetAll();
            unlockTypingArea();
        }, delay);
    }
}

/* ------------------------------
   連続モード終了
------------------------------ */
function endContinuousMode() {

    if (typingArea.disabled || typingArea.readOnly) return;

    flashBar();
    lockTypingArea();

    typingArea.classList.add("flash-red");
    if (document.body.classList.contains("theme-game")) {
        TSGameEffects.showGameOverEffect();
    }
    setTimeout(() => typingArea.classList.remove("flash-red"), 400);

    const limit = Number(timerSetting.value);
    const elapsedRaw = Number(elapsedSec);
    const elapsed = Math.min(elapsedRaw, limit).toFixed(3);

    let required  = continuousRequired;
    let actual    = continuousActual;
    let totalText = continuousChars;
    let chars     = continuousMatched;

    if (currentText) {

        const matched = countMatchedChars(currentText, typingArea.value);
        chars += matched;

        const matchedText = currentText.slice(0, matched);

        let requiredPartial = calcRequiredKeysPartial(currentText, matched);

        if (typingArea.value.length > 0) {
            actualKeyCount += continuousCount + 1;
        } else {
            actualKeyCount += continuousCount;
        }

        if (matched > 0 && hasKanjiOrSymbol(currentText.slice(0, matched))) {
            requiredPartial += 1;
        }

        // ★ 一致部分から確定済みF9ブロック数を加算
        const f9Blocks = countConfirmedF9Blocks(matchedText);
        if (f9Blocks > 0) {
            requiredPartial += f9Blocks;
        }

        if (failReason === "mistype") {
            requiredPartial += 1;
        }

        required += requiredPartial;

        actual    += actualKeyCount || 0;
        totalText += currentText.length;
    }
    

    const efficiency = actual > 0 ? (required / actual).toFixed(2) : "0.00";
    const cpm = Math.floor((chars / elapsed) * 60);

    const reasonText =
        failReason === "mistype" ? "（タイプミス）" : "（時間切れ）";
    const load = calcLoadScore(currentText).loadIndex;
    const adjCPM = calcAdjustedCPM(cpm, load);

    result.innerHTML = `
        <div><br>連続モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            出題字数: ${totalText}　
            一致字数: ${chars}　
            変換負荷: ${load.toFixed(3)}　
            負荷補正CPM: ${adjCPM}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;

/* ------------------------------

    result.innerHTML = `
        <div><br>連続モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            最短打数: ${required}　
            実測打数: ${actual}　
            打鍵効率: ${efficiency}　
            出題字数: ${totalText}　
            一致字数: ${chars}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;

------------------------------ */

    saveHistory({
        date: new Date().toLocaleString(),
        mode: "continuous",
        rank: rankSelect.value,
        genre: currentGenre,
        text: `${continuousCount}文完了 + 1文途中`,
        elapsed: elapsed,
        required: required,
        actual: actual,
        efficiency: efficiency,
        cpm: cpm,
        chars: chars,
        totalText: totalText,
        load: load,
        adjCPM: adjCPM
    });

    refreshAllFilters();

    continuousCount = 0;
    continuousRequired = 0;
    continuousActual = 0;
    continuousChars = 0;
    continuousMatched = 0;
    failReason = null;

    lastValue = ""; // ★ core2 と同期

    if (autoResetToggle.checked) {
        const delay = Number(autoResetDelay.value) || 0;
        lockTypingArea();
        setTimeout(() => {
            resetAll();
            unlockTypingArea();
        }, delay);
    }
}

/* ------------------------------
   物語モード終了
------------------------------ */
function endStoryMode(isSuccess = true) {

    if (typingArea.disabled) return;

    flashBar();
    typingArea.disabled = true;

    if (isSuccess) {
        typingArea.classList.add("flash-blue");
        if (document.body.classList.contains("theme-game")) {
            TSGameEffects.showClearEffect();
        }
        setTimeout(() => typingArea.classList.remove("flash-blue"), 400);
    } else {
        typingArea.classList.add("flash-red");
        if (document.body.classList.contains("theme-game")) {
            TSGameEffects.showGameOverEffect();
        }
        setTimeout(() => typingArea.classList.remove("flash-red"), 400);
    }

    let required  = storyRequired;
    let actual    = storyActual;
    let totalText = storyChars;
    let chars     = storyMatched;

    actualKeyCount += storyCount;

    if (typingArea.value !== currentText) {
        actualKeyCount += 1;
    }

    actual += actualKeyCount || 0;

    if (!isSuccess && currentText) {

        const matched = countMatchedChars(currentText, typingArea.value);
        chars += matched;

        const matchedText = currentText.slice(0, matched);

        let requiredPartial = calcRequiredKeysPartial(currentText, matched);

        if (matched > 0 && hasKanjiOrSymbol(currentText.slice(0, matched))) {
            requiredPartial += 1;
        }

        // ★ 一致部分から確定済みF9ブロック数を加算
        const f9Blocks = countConfirmedF9Blocks(matchedText);
        if (f9Blocks > 0) {
            requiredPartial += f9Blocks;
        }

        if (failReason === "mistype" || isSuccess) {
            requiredPartial += 1;
        }
        
        required += requiredPartial;

        totalText += currentText.length;
    }

    const elapsed = elapsedSec;
    const efficiency = actual > 0 ? (required / actual).toFixed(2) : "0.00";
    const cpm = Math.floor((chars / elapsed) * 60);

    const reasonText =
        failReason === "mistype" ? "（タイプミス）" : "（クリア）";
    const load = calcLoadScore(currentText).loadIndex;
    const adjCPM = calcAdjustedCPM(cpm, load);

    result.innerHTML = `
        <div><br>物語モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            出題字数: ${totalText}　
            一致字数: ${chars}　
            変換負荷: ${load.toFixed(3)}　
            負荷補正CPM: ${adjCPM}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;

/* ------------------------------

    result.innerHTML = `
        <div><br>物語モード ${reasonText}</div>
        <div>
            経過秒数: ${elapsed}　
            最短打数: ${required}　
            実測打数: ${actual}　
            打鍵効率: ${efficiency}　
            出題字数: ${totalText}　
            一致字数: ${chars}
        </div>
        <div>
            CPM: ${cpm}　${cpmRank(cpm)}
        </div>
    `;

------------------------------ */

    saveHistory({
        date: new Date().toLocaleString(),
        mode: "story",
        rank: rankSelect.value,
        genre: currentGenre,
        text: summarizeText(currentText),
        elapsed: elapsed,
        required: required,
        actual: actual,
        efficiency: efficiency,
        cpm: cpm,
        chars: chars,
        totalText: totalText,
        load: load,
        adjCPM: adjCPM
    });

    refreshAllFilters();

    storyCount = 0;
    storyRequired = 0;
    storyActual = 0;
    storyChars = 0;
    storyMatched = 0;
    failReason = null;

    if (autoResetToggle.checked) {
        const delay = Number(autoResetDelay.value) || 0;
        typingArea.disabled = true;
        setTimeout(() => {
            resetAll();
            typingArea.disabled = false;
            typingArea.focus();
        }, delay);
    }
}

// typing_loader.js（text + kana 新仕様対応版）

var ALL_GENRES = {};

/* ---------------------------------------------------------
   registerSentenceSet
   - 通常文（rank 1〜5）は {text, kana} の配列として保持
   - story[r] も {text, kana} の配列として保持
   - story が未定義なら空の構造を作る
--------------------------------------------------------- */
function registerSentenceSet(genreName, sentencesObj) {

    const data = {};

    /* ------------------------------
       通常文（rank 1〜5）
    ------------------------------ */
    for (let r = 1; r <= 5; r++) {
        const list = sentencesObj[r];

        if (!Array.isArray(list)) {
            data[r] = [];
            continue;
        }

        // ★ text/kana のペアをそのままコピー
        data[r] = list.map(item => ({
            text: item.text || "",
            kana: item.kana || ""
        }));
    }

    /* ------------------------------
       物語（story）
    ------------------------------ */
    data.story = {};

    if (!sentencesObj.story) {
        // ★ story が無い場合は空の構造を作る
        for (let r = 1; r <= 5; r++) {
            data.story[r] = [];
        }
    } else {
        for (let r = 1; r <= 5; r++) {

            const list = sentencesObj.story[r];

            if (!Array.isArray(list)) {
                data.story[r] = [];
                continue;
            }

            // ★ story も text/kana のペアをそのままコピー
            data.story[r] = list.map(item => ({
                text: item.text || "",
                kana: item.kana || ""
            }));
        }
    }

    /* ------------------------------
       登録
    ------------------------------ */
    ALL_GENRES[genreName] = data;
}

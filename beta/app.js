const $ = (id) => document.getElementById(id);
const fmt = (x) => Math.round(x).toLocaleString("ja-JP");
const letter = (i) => "AB"[i];
const icon = (i) =>
  '<img draggable="false" alt="" src="' + (location.pathname.includes("/beta/") ? "../" : "") + 'img/' + skills[i][1] + '">';
const blank = () => ({
  stats: [...defaults],
  seq: [],
  buffs: effects.map(() => [false, 0]),
});
let plans = [blank(), blank()],
  tab = 0,
  drag = null;
const stack = [],
  key = "pct-beta-1";
const current = () => plans[tab];
const msg = (t) => ($("notice").textContent = t);
const fields = [
  "武器性能",
  "INT",
  "意思力",
  "クリ",
  "ダイレクト",
  "SS",
  "PT (%)",
  "敵数",
  "薬のINT",
];
const min = [1, 440, 440, 420, 420, 420, 0, 1, 0],
  max = [500, 20000, 10000, 10000, 10000, 10000, 5, 10, 3000];
const short = [
  "ファイア",
  "エアロ",
  "ウォータ",
  "ホーリー",
  "ブリザド",
  "ストーン",
  "サンダー",
  "コメット",
  "プリズム",
  "虹・即時",
  "虹・詠唱",
  "パレット",
  "ファイラ",
  "エアロラ",
  "ウォタラ",
  "ブリザラ",
  "ストンラ",
  "サンダラ",
  "モーグリ",
  "マディーン",
  "ポンポン",
  "ウィング",
  "クロー",
  "ファング",
  "ポンポン",
  "ウィング",
  "ハンマー",
  "スカイ",
  "クロー",
  "ファング",
  "ハンマー",
  "スカイ",
  "スタンプ",
  "ブラッシュ",
  "ポリッシュ",
];
const groups = [
  ["色魔法", [0, 1, 2, 3, 4, 5, 6, 7]],
  ["特殊・ハンマー", [8, 9, 10, 11, 30, 32, 33, 34]],
  ["イマジン・アビリティ", [20, 21, 22, 23, 18, 19, 31]],
  ["ピクト", [24, 25, 28, 29, 26, 27]],
  ["範囲魔法", [12, 13, 14, 15, 16, 17]],
];
$("palette").innerHTML = groups
  .map(
    ([name, ids]) =>
      "<h3>" +
      name +
      '</h3><div class="group">' +
      ids
        .map(
          (i) =>
            '<button data-id="' +
            i +
            '" title="' +
            skills[i][0] +
            "　威力 " +
            skills[i][2] +
            '" aria-label="' +
            skills[i][0] +
            '">' +
            icon(i) +
            short[i] +
            "</button>",
        )
        .join("") +
      "</div>",
  )
  .join("");
function remember() {
  stack.push(structuredClone({ plans, tab }));
  if (stack.length > 80) stack.shift();
}
function edit(fn, tail = false) {
  remember();
  fn();
  draw();
  if (tail)
    for (const el of [$("strip"), document.querySelector(".scroll")])
      el.scrollTop = el.scrollHeight;
}
function add(...ids) {
  if (current().seq.length + ids.length > 300) return msg("各案300手までです");
  edit(() => current().seq.push(...ids), true);
}
$("palette").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) add(+b.dataset.id);
};
$("combo").onclick = () => add(0, 1, 2, 0, 1, 2, 11, 4, 5, 6, 7);
$("hammer").onclick = () => add(32, 33, 34);
$("clear").onclick = () => edit(() => (current().seq = []));
$("undo").onclick = () => {
  if (stack.length) {
    ({ plans, tab } = stack.pop());
    draw();
  }
};
$("copy").onclick = () =>
  edit(() => {
    plans[1 - tab] = structuredClone(current());
    tab = 1 - tab;
  });
$("cards").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) {
    tab = +b.dataset.tab;
    draw();
  }
};
function input(i, v, lo, hi) {
  return (
    '<input type="number" data-i="' +
    i +
    '" min="' +
    lo +
    '" max="' +
    hi +
    '" value="' +
    v +
    '" step="' +
    (i >= 9 ? 0.01 : 1) +
    '">'
  );
}
$("settings").onchange = (e) => {
  const el = e.target,
    i = +el.dataset.i;
  if (!el.validity.valid || el.value === "") {
    draw();
    return msg("入力範囲を確認してください");
  }
  remember();
  if (i < 9) current().stats[i] = +el.value;
  else
    current().buffs[i - 9][el.type === "checkbox" ? 0 : 1] =
      el.type === "checkbox" ? el.checked : +el.value;
  draw(false);
};
function draw(forms = true) {
  msg("");
  $("url").hidden = true;
  const results = plans.map(simulate),
    r = results[tab],
    { stats, seq, buffs } = current();
  $("cards").innerHTML = results
    .map(
      (v, i) =>
        '<button data-tab="' +
        i +
        '" aria-pressed="' +
        (i === tab) +
        '"><strong>' +
        letter(i) +
        "</strong>" +
        ["合計威力", "時間 (秒)", "期待ダメージ", "期待DPS"]
          .map(
            (k, j) =>
              "<span>" +
              k +
              "<em>" +
              [fmt(v.power), v.seconds.toFixed(2), fmt(v.total), fmt(v.dps)][
                j
              ] +
              "</em></span>",
          )
          .join("") +
        "</button>",
    )
    .join("");
  const delta = results[1].dps - results[0].dps;
  $("diff").textContent = results.every((v) => v.seconds)
    ? "B − A　" +
      (delta > 0 ? "+" : "") +
      fmt(delta) +
      " DPS" +
      (results[0].dps
        ? "（" + ((100 * delta) / results[0].dps).toFixed(2) + "%）"
        : "")
    : "A・Bを選んで編集";
  $("copy").textContent =
    letter(tab) + " を " + letter(1 - tab) + " に上書きコピー";
  $("undo").disabled = !stack.length;
  $("clear").disabled = !seq.length;
  const base = damage(
    490,
    stats,
    false,
    effects.map(() => false),
  );
  $("caption").textContent =
    letter(tab) +
    " の設定　敵 " +
    stats[7] +
    "体　GCD " +
    (speed(2500, stats[5]) / 100).toFixed(2) +
    "秒　クリ " +
    (100 * base.c).toFixed(1) +
    "%　DH " +
    (100 * base.d).toFixed(1) +
    "%　外部バフ " +
    buffs.filter((b) => b[0]).length +
    "件";
  if (forms) {
    $("stats").innerHTML = fields
      .map(
        (f, i) =>
          "<label>" + f + input(i, stats[i], min[i], max[i]) + "</label>",
      )
      .join("");
    $("buffs").innerHTML = buffs
      .map(
        ([on, t], i) =>
          '<label><input data-i="' +
          (9 + i) +
          '" type="checkbox" ' +
          (on ? "checked" : "") +
          ">" +
          effects[i] +
          "</label>",
      )
      .map(
        (html, i) =>
          "<div>" +
          html +
          "<label>" +
          input(i + 9, buffs[i][1], -30, 3600) +
          "秒〜</label></div>",
      )
      .join("");
  }
  $("title").textContent = "回し " + letter(tab) + "　" + seq.length + "手";
  $("strip").innerHTML =
    seq
      .map(
        (id, i) =>
          '<button draggable="true" data-pos="' +
          i +
          '" title="' +
          (i + 1) +
          "．" +
          skills[id][0] +
          '">' +
          icon(id) +
          "</button>",
      )
      .join("") || "スキルを選択するとここに並びます";
  $("rows").innerHTML = r.rows
    .map(
      (
        { id, start, at, duration, labels, pot, mean, primary: v, boost },
        i,
      ) => {
        const action = (op, name, sym, off = false) =>
          '<button data-op="' +
          op +
          '" aria-label="' +
          (i + 1) +
          "手目を" +
          name +
          '" ' +
          (off ? "disabled" : "") +
          ">" +
          sym +
          "</button>";
        return (
          '<tr draggable="true" data-pos="' +
          i +
          '"><td>' +
          (start / 100).toFixed(2) +
          '</td><td><button class="name" data-op="info" aria-expanded="false">' +
          icon(id) +
          skills[id][0] +
          "</button><small>" +
          labels.join("・") +
          "</small></td><td>" +
          fmt(pot) +
          "</td><td><b>" +
          fmt(mean) +
          "</b></td><td>" +
          action("up", "上へ", "↑", !i) +
          action("down", "下へ", "↓", i === seq.length - 1) +
          action("del", "削除", "×") +
          '</td></tr><tr hidden><td colspan="5">判定 ' +
          (at / 100).toFixed(2) +
          "秒　GCD " +
          (duration / 100).toFixed(2) +
          "秒" +
          (pot
            ? "　主対象・乱数中央　" +
              (id >= 32
                ? ""
                : "通常 " +
                  fmt(v.base * (boost ? 1.05 : 1)) +
                  "　クリ " +
                  fmt(v.hit * (boost ? 1.05 : 1)) +
                  "　DH " +
                  fmt(floor(v.base * 1.25) * (boost ? 1.05 : 1)) +
                  "　") +
              "クリDH " +
              fmt(v.both * (boost ? 1.05 : 1)) +
              "　発動率 " +
              (100 * v.c).toFixed(1) +
              "% / " +
              (100 * v.d).toFixed(1) +
              "%"
            : "") +
          "</td></tr>"
        );
      },
    )
    .join("");
}
function move(i, j) {
  if (i !== j)
    edit(() => {
      const a = current().seq;
      a.splice(j, 0, a.splice(i, 1)[0]);
    });
}
for (const box of [$("strip"), $("rows")]) {
  const item = (e) => e.target.closest("[data-pos]");
  box.ondragstart = (e) => {
    drag = +item(e).dataset.pos;
    e.dataTransfer.setData("text/plain", String(drag));
  };
  box.ondragover = (e) => {
    if (item(e) && drag !== null) {
      e.preventDefault();
      item(e).classList.add("over");
    }
  };
  box.ondragleave = (e) => item(e)?.classList.remove("over");
  box.ondragend = () => {
    drag = null;
    document
      .querySelectorAll(".over")
      .forEach((el) => el.classList.remove("over"));
  };
  box.ondrop = (e) => {
    e.preventDefault();
    if (item(e) && drag !== null) move(drag, +item(e).dataset.pos);
    box.ondragend();
  };
  box.oncontextmenu = (e) => {
    if (item(e)) {
      e.preventDefault();
      const i = +item(e).dataset.pos;
      edit(() => current().seq.splice(i, 1));
    }
  };
  box.onclick = (e) => {
    const row = item(e);
    if (!row) return;
    const i = +row.dataset.pos,
      op = e.target.closest("button")?.dataset.op;
    if (box === $("strip"))
      return $("rows")
        .querySelectorAll(".name")
        [i].scrollIntoView({ block: "nearest" });
    if (op === "info") {
      const info = row.nextElementSibling;
      info.hidden = !info.hidden;
      e.target.closest("button").setAttribute("aria-expanded", !info.hidden);
    }
    if (op === "del") edit(() => current().seq.splice(i, 1));
    if (op === "up" || op === "down") move(i, i + (op === "up" ? -1 : 1));
  };
}
function pack() {
  return btoa(
    JSON.stringify([
      tab,
      ...plans.map((p) => [
        p.stats,
        p.seq.map((v) => v.toString(36)).join(""),
        p.buffs,
      ]),
    ]),
  );
}
function load(code) {
  if (!code || code.length > 4000) throw Error();
  const [idx, ...data] = JSON.parse(atob(code));
  if (![0, 1].includes(idx) || data.length !== 2) throw Error();
  const next = data.map(([stats, str, buffs]) => {
    if (
      !Array.isArray(stats) ||
      stats.length !== 9 ||
      stats.some((n, i) => !Number.isInteger(n) || n < min[i] || n > max[i]) ||
      typeof str !== "string" ||
      !/^[0-9a-y]{0,300}$/.test(str) ||
      !Array.isArray(buffs) ||
      buffs.length !== 5 ||
      buffs.some(
        (b) =>
          !Array.isArray(b) ||
          b.length !== 2 ||
          typeof b[0] !== "boolean" ||
          !Number.isFinite(b[1]) ||
          b[1] < -30 ||
          b[1] > 3600,
      )
    )
      throw Error();
    return { stats, seq: [...str].map((c) => parseInt(c, 36)), buffs };
  });
  plans = next;
  tab = idx;
  draw();
}
$("save").onclick = () => {
  try {
    localStorage.setItem(key, pack());
    msg("A・Bを保存しました");
  } catch {
    msg("保存できません。共有URLをご利用ください");
  }
};
$("restore").onclick = () => {
  try {
    const code = localStorage.getItem(key);
    if (!code) return msg("まだ保存されていません");
    remember();
    load(code);
    msg("復元しました");
  } catch {
    msg("復元できませんでした");
  }
};
$("share").onclick = async () => {
  const url = location.href.split("#")[0] + "#v1=" + pack();
  try {
    await navigator.clipboard.writeText(url);
    msg("共有URLをコピーしました");
  } catch {
    $("url").value = url;
    $("url").hidden = false;
    $("url").select();
    msg("URLを選択してコピーしてください");
  }
};
draw();
function shared() {
  if (location.hash.startsWith("#v1="))
    try {
      load(location.hash.slice(4));
      msg("共有データを読み込みました");
    } catch {
      msg("共有URLが正しくありません");
    }
}
shared();
window.onhashchange = shared;

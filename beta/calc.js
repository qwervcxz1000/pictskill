const floor = (x) => Math.floor(x + 1e-8);
const effects = [
  "バトルリタニー",
  "連環計",
  "バトルボイス",
  "攻めのタンゴ",
  "薬",
];
const defaults = [152, 5646, 2350, 3399, 1872, 550, 0, 1, 0];
function speed(ms, ss, haste = 0) {
  return floor(
    (floor((ms * (1000 - floor((130 * (ss - 420)) / 2780))) / 1000) *
      (100 - haste)) /
      1000,
  );
}
function damage(p, s, hammer, active) {
  const [wd, int, det, crit, dh, , pt, , med] = s;
  const main = floor((int * (100 + pt)) / 100) + (active[4] ? med : 0);
  const ap = 100 + floor((237 * (main - 440)) / 440);
  const determination =
    1000 +
    floor((140 * (det - 440)) / 2780) +
    (hammer ? floor((140 * (dh - 420)) / 2780) : 0);
  const base = floor(
    floor(
      (floor(((wd + 50) * p) / 100) * floor((ap * determination) / 1000)) / 100,
    ) * 1.3,
  );
  const step = floor((200 * (crit - 420)) / 2780);
  const cm = (1400 + step) / 1000;
  const cb = (+active[0] + +active[1] + 2 * active[3]) / 10,
    db = (+active[2] + +active[3]) / 5;
  const c = hammer ? 1 : Math.min(1, (50 + step) / 1000 + cb);
  const d = hammer
    ? 1
    : Math.min(1, floor((550 * (dh - 420)) / 2780) / 1000 + db);
  let hit = floor(base * cm);
  if (hammer) hit = floor((hit * floor(1000 * (1 + cb * (cm - 1)))) / 1000);
  let both = floor(hit * 1.25);
  if (hammer) both = floor((both * floor(1000 * (1 + 0.25 * db))) / 1000);
  return {
    base,
    c,
    d,
    cm,
    hit,
    both,
    mean:
      (1 - c) * ((1 - d) * base + d * floor(base * 1.25)) +
      c * ((1 - d) * hit + d * both),
  };
}
function simulate({ stats: s, seq, buffs }) {
  let gcd = 0,
    free = 0,
    sky = -1,
    stacks = 0,
    total = 0,
    power = 0;
  const rows = seq.map((id) => {
    const weave = id === 11 || (id >= 18 && id <= 23) || id === 30 || id === 31;
    const sub = (id >= 4 && id <= 7) || (id >= 15 && id <= 17);
    const motif = id >= 24 && id <= 29;
    const start = weave ? free : Math.max(free, gcd);
    if (id === 31) {
      sky = start;
      stacks = 5;
    }
    const fast =
      stacks > 0 && start < sky + 3000 && (id <= 8 || (id >= 12 && id <= 17));
    if (fast) stacks--;
    const duration = weave
      ? 0
      : speed(
          motif ? 4000 : id === 10 ? 6000 : sub ? 3300 : 2500,
          s[5],
          fast ? 25 : 0,
        );
    const cast = motif
      ? 3000
      : id === 10
        ? 4000
        : id <= 2 || (id >= 12 && id <= 14)
          ? 1500
          : (id >= 4 && id <= 6) || (id >= 15 && id <= 17)
            ? 2300
            : 0;
    const at = start + speed(cast, s[5], fast ? 25 : 0);
    free = at + (cast ? 0 : 60);
    if (!weave) gcd = start + duration;
    const boost = sky >= 0 && at < sky + 2000;
    const active = buffs.map(
      ([on, t], i) =>
        !!on && at >= t * 100 && at < t * 100 + (i === 4 ? 3000 : 2000),
    );
    const labels = effects.filter((_, i) => active[i]);
    if (boost) labels.unshift("スカイ");
    if (fast) labels.push("短縮");
    const p = skills[id][2];
    const rate =
      id === 3 || id === 7
        ? 0.35
        : id === 9 || id === 10
          ? 0.15
          : id >= 12 && id <= 17
            ? 1
            : id === 8 || id >= 18
              ? 0.3
              : 0;
    const secondary = floor(p * rate);
    const n = s[7] - 1;
    const pot = p + n * secondary;
    const primary = damage(p, s, id >= 32, active);
    const mean =
      (primary.mean + n * damage(secondary, s, id >= 32, active).mean) *
      (boost ? 1.05 : 1);
    total += mean;
    power += pot;
    return { id, start, at, duration, labels, pot, mean, primary, boost };
  });
  const seconds = Math.max(free, gcd) / 100;
  return { rows, seconds, total, power, dps: seconds ? total / seconds : 0 };
}

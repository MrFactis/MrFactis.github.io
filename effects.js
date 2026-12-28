/* ═══════════ ЭФФЕКТЫ СПЕКТРОВ ═══════════
   Номер слева = номер спектра. Цвет берётся из SPECTRA (characters.js).
   motion: "stars" созвездия, "waves" волны, "sides" символы по бокам,
           "rings" орбиты, "halo" сияние, "rays" лучи, "none" без эффекта
   frame : "spin" бегущий свет, "pulse" дыхание, "none"
   shade : оттенок. 0 = цвет спектра, 40 = светлее, -40 = темнее
   count : сколько элементов;  seconds : больше = медленнее
   symbol, size : только для "sides"                                   */
const EFFECTS = {
  1: { motion: "stars", frame: "spin", shade: 0, count: 34, seconds: 4 },
  2: { motion: "waves", frame: "pulse", shade: 0, count: 3, seconds: 4.5 },
  3: { motion: "sides", frame: "spin", shade: 0, count: 12, seconds: 9, symbol: "❧", size: 22 },
  4: { motion: "rings", frame: "spin", shade: 0, count: 3, seconds: 16 },
  5: { motion: "halo", frame: "pulse", shade: 0, count: 2, seconds: 6 },
  6: { motion: "rays", frame: "spin", shade: 0, count: 16, seconds: 40 },
  7: { motion: "factory", frame: "void", shade: 0, count: 4, seconds: 5 }, // клоны
};
const DEFAULT_EFFECT = { motion: "none", frame: "pulse", shade: 0, count: 8, seconds: 8 };

/* ═══ Дальше механика, менять не нужно ═══ */
const rand = (from, to) => from + Math.random() * (to - from);
const beside = (i) => (i % 2 ? rand(102, 116) : rand(-18, -4)); // слева или справа от карточки

function addPart(card, kind, style = {}, text = "") {
  const el = document.createElement("span");
  el.className = `p ${kind}`;
  el.textContent = text;
  for (const [key, value] of Object.entries(style)) el.style.setProperty(key, value);
  card.append(el);
  return el;
}

// Звёзды богов: сияние, два созвездия и россыпь мерцающих звёзд
function addStars(card, e) {
  addPart(card, "glow");
  const points = [0, 1].map((side) =>
    [0, 1, 2, 3, 4].map((i) => [beside(side), 4 + i * 22 + rand(-6, 6)]),
  );
  addPart(card, "lines").innerHTML =
    `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${points.map((p) => `<polyline points="${p.join(" ")}"/>`).join("")}</svg>`;
  const star = (x, y, size) =>
    addPart(card, "star", {
      left: `${x}%`,
      top: `${y}%`,
      width: `${size}px`,
      "--d": `${rand(0.7, 1.6) * e.seconds}s`,
      "--w": `${-rand(0, e.seconds)}s`,
    });
  points.flat().forEach(([x, y]) => star(x, y, rand(16, 28)));
  for (let i = 0; i < e.count; i++)
    i % 5
      ? star(beside(i), rand(-4, 102), rand(5, 13))
      : star(rand(0, 100), rand(-6, -2), rand(8, 16));
}

// Клоны: чёрная бездна, шестерни завода и копии, отделяющиеся от карточки
function addFactory(card, e) {
  addPart(card, "abyss");
  [
    [-24, 3, 36, 14],
    [86, 16, 28, -10],
    [-18, 70, 28, -12],
    [80, 66, 40, 18],
  ].forEach(([x, y, size, time]) =>
    addPart(card, "gear", {
      left: `${x}%`,
      top: `${y}%`,
      width: `${size}%`,
      "--d": `${Math.abs(time)}s`,
      "animation-direction": time < 0 ? "reverse" : "normal",
    }),
  );
  for (let i = 0; i < e.count; i++)
    addPart(card, "clone", {
      "--dx": i % 2 ? "38%" : "-38%",
      "--d": `${e.seconds}s`,
      "--w": `${-(Math.floor(i / 2) / Math.ceil(e.count / 2)) * e.seconds}s`,
    });
}

function applyEffect(card, person) {
  document.querySelectorAll(".p").forEach((el) => el.remove());
  const e = { ...DEFAULT_EFFECT, ...EFFECTS[person.spectrum] };
  const base = SPECTRA[person.spectrum]?.color || "#c9bfe0";
  const tint = e.shade > 0 ? "white" : "black";
  card.style.setProperty("--fx", `color-mix(in srgb, ${base}, ${tint} ${Math.abs(e.shade)}%)`);
  card.dataset.frame = e.frame;
  if (e.motion === "none") return;
  if (e.motion === "stars") return addStars(card, e);
  if (e.motion === "factory") return addFactory(card, e);
  const total = e.motion === "rays" ? 1 : e.count;
  for (let i = 0; i < total; i++) {
    const style = {
      "--d": `${e.seconds}s`,
      "--w": `${-(i / total) * e.seconds}s`,
      "--step": `${360 / e.count}deg`,
    };
    if (e.motion === "sides")
      Object.assign(style, {
        left: `${beside(i)}%`,
        top: `${rand(50, 95)}%`,
        "font-size": `${e.size * rand(0.6, 1.3)}px`,
      });
    addPart(card, e.motion, style, e.motion === "sides" ? e.symbol : "");
  }
}

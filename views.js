/* ═══════════ «ВСЕ КАРТОЧКИ» И «ДРЕВО СЕМЬИ» ═══════════ */

/* ═══ РОДСТВО (всё считается по mother, father и необязательному partner) ═══ */
const byName = (name) => CHARACTERS.find((p) => p.name === name);
const parentsOf = (p) => [p.mother, p.father].map(byName).filter(Boolean);
const childrenOf = (p) => CHARACTERS.filter((c) => parentsOf(c).includes(p));
const partnersOf = (p) =>
  [
    ...new Set([
      ...childrenOf(p).flatMap(parentsOf),
      byName(p.partner),
      ...CHARACTERS.filter((x) => x.partner === p.name),
    ]),
  ].filter((x) => x && x !== p);
const siblingsOf = (p) =>
  CHARACTERS.filter((c) => c !== p && parentsOf(c).some((x) => parentsOf(p).includes(x)));
const inFamily = (p) => parentsOf(p).length + childrenOf(p).length + partnersOf(p).length > 0;
const spectrumName = (p) => SPECTRA[p.spectrum]?.name || "Без спектра";

/* ═══ ОБЗОР КАРТОЧЕК ═══ */
const view = { spec: "", shown: [], open: null };

function gallery() {
  const q = $("search").value.trim().toLowerCase();
  const sort = $("sort").value;
  view.shown = CHARACTERS.filter(
    (p) =>
      (!view.spec || p.spectrum == view.spec) &&
      `${p.name} ${p.alias || ""}`.toLowerCase().includes(q),
  );
  if (sort === "name") view.shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "age") view.shown.sort((a, b) => (+b.age || -1) - (+a.age || -1));
  $("total").textContent = `${view.shown.length} из ${CHARACTERS.length}`;
  $("chips").innerHTML = [["", { name: "Все", color: "#c9bfe0" }], ...Object.entries(SPECTRA)]
    .map(
      ([k, s]) =>
        `<button class="chip" data-f="${k}" aria-pressed="${k === view.spec}" style="--c:${s.color}">${esc(s.name)}</button>`,
    )
    .join("");
  $("tiles").innerHTML =
    view.shown
      .map(
        (p, i) =>
          `<button class="tile" data-name="${esc(p.name)}" style="--c:${color(p)};--i:${Math.min(i, 20)}"><img src="${picture(p)}" alt="" loading="lazy"><b>${esc(p.name)}</b><small>${esc(spectrumName(p))}${p.age ? `, ${esc(p.age)}` : ""}</small></button>`,
      )
      .join("") || "<p>Никого не нашлось. Попробуй другое имя или спектр.</p>";
}

function peek(p) {
  view.open = p;
  const box = $("peek");
  box.hidden = !p;
  if (!p) return;
  box.style.setProperty("--c", color(p));
  box.innerHTML = `<button class="x" data-do="close" aria-label="Закрыть предпросмотр">×</button>
    <img src="${picture(p)}" alt="Карточка: ${esc(p.name)}">
    <h3>${esc(p.name)}</h3>
    <p>${esc(spectrumName(p))}. ${esc(p.attribute)}</p>
    <div class="acts"><button data-do="prev" aria-label="Предыдущий">‹</button><button data-do="go">Открыть в реестре</button>${inFamily(p) ? '<button data-do="tree">В древе</button>' : ""}<button data-do="next" aria-label="Следующий">›</button></div>`;
}
const stepPeek = (s) => {
  const list = view.shown;
  if (list.length) peek(list[mod(list.indexOf(view.open) + s, list.length)]);
};

$("all").onclick = () => {
  $("search").value = "";
  view.spec = "";
  peek(null);
  gallery();
  openBox("grid");
};
$("search").oninput = $("sort").onchange = gallery;
$("chips").onclick = (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  view.spec = b.dataset.f;
  gallery();
};
$("tiles").onclick = (e) => {
  const b = e.target.closest("[data-name]");
  if (b) peek(byName(b.dataset.name));
};
$("tiles").onpointermove = (e) => {
  const t = e.target.closest(".tile");
  if (!t || calm || e.pointerType !== "mouse") return;
  const r = t.getBoundingClientRect();
  t.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`);
  t.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
};
$("peek").onclick = (e) => {
  const act = e.target.closest("[data-do]")?.dataset.do;
  const p = view.open;
  if (act === "close") peek(null);
  if (act === "prev") stepPeek(-1);
  if (act === "next") stepPeek(1);
  if (act === "go") {
    $("grid").close();
    goTo(p.name);
  }
  if (act === "tree") {
    $("grid").close();
    openTree(p);
  }
};
$("grid").onkeydown = (e) => {
  if (!view.open || e.target.matches("input, select")) return;
  if (e.key === "ArrowLeft") stepPeek(-1);
  if (e.key === "ArrowRight") stepPeek(1);
};

/* ═══ ДРЕВО: расстановка ═══ */
const STEP_X = 140,
  STEP_Y = 230;
const spots = new Map(); // персонаж -> { x, y }

function layout() {
  spots.clear();
  const linked = CHARACTERS.filter(inFamily);
  const level = new Map(linked.map((p) => [p, 0]));
  // пара стоит на одной ступени, дети ниже родителей
  linked.forEach(() =>
    linked.forEach((p) => {
      const pair = [p, ...partnersOf(p)];
      const top = Math.max(
        ...pair.map((x) => level.get(x)),
        ...parentsOf(p).map((x) => level.get(x) + 1),
      );
      pair.forEach((x) => level.set(x, top));
    }),
  );
  const steps = [...new Set(level.values())].sort((a, b) => a - b);
  steps.forEach((step, row) => {
    const done = new Set();
    const units = [];
    linked
      .filter((p) => level.get(p) === step)
      .forEach((p) => {
        if (done.has(p)) return;
        const members = [p, ...partnersOf(p).filter((x) => level.get(x) === step && !done.has(x))];
        members.forEach((x) => done.add(x));
        const above = members
          .flatMap(parentsOf)
          .map((x) => spots.get(x)?.x)
          .filter((x) => x !== undefined);
        units.push({
          members,
          wish: above.length ? above.reduce((a, b) => a + b) / above.length : null,
        });
      });
    units.sort((a, b) => (a.wish ?? Infinity) - (b.wish ?? Infinity));
    let edge = -Infinity;
    for (let i = 0; i < units.length; ) {
      const wish = units[i].wish;
      const group = units.filter((u) => u.wish === wish);
      const members = group.flatMap((u) => u.members);
      const free = Number.isFinite(edge) ? edge : 0;
      const start = wish === null ? free : Math.max(edge, wish - (members.length * STEP_X) / 2);
      members.forEach((p, n) =>
        spots.set(p, { x: start + n * STEP_X + STEP_X / 2, y: row * STEP_Y }),
      );
      edge = start + members.length * STEP_X + 50;
      i += group.length;
    }
  });
  const xs = [...spots.values()].map((s) => s.x);
  const middle = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
  const alone = CHARACTERS.filter((p) => !inFamily(p));
  const wide = Math.min(alone.length, 6);
  alone.forEach((p, i) =>
    spots.set(p, {
      x: middle + ((i % 6) - (wide - 1) / 2) * STEP_X,
      y: steps.length * STEP_Y + 60 + Math.floor(i / 6) * 170,
    }),
  );
  return { alone, middle, aloneY: steps.length * STEP_Y + 20 };
}

function drawTree() {
  const { alone, middle, aloneY } = layout();
  const paths = [];
  const path = (d, people, kind) =>
    paths.push(
      `<path class="${kind}" data-who="|${esc(people.map((p) => p.name).join("|"))}|" stroke="${color(people[0])}" d="${d}"/>`,
    );
  CHARACTERS.forEach((child) => {
    const mf = parentsOf(child);
    if (!mf.length) return;
    const x = mf.reduce((sum, p) => sum + spots.get(p).x, 0) / mf.length;
    const from = spots.get(mf[0]).y + (mf.length > 1 ? 46 : 132);
    const to = spots.get(child);
    path(`M${x} ${from}V${to.y - 34}H${to.x}V${to.y - 4}`, [child, ...mf], "line");
  });
  CHARACTERS.forEach((p) =>
    partnersOf(p).forEach((q) => {
      if (CHARACTERS.indexOf(q) < CHARACTERS.indexOf(p)) return;
      const a = spots.get(p),
        b = spots.get(q);
      path(`M${a.x} ${a.y + 46}L${b.x} ${b.y + 46}`, [p, q], "bond");
    }),
  );
  const nodes = CHARACTERS.map((p) => {
    const s = spots.get(p);
    return `<button class="node" data-name="${esc(p.name)}" style="left:${s.x - 60}px;top:${s.y}px;--c:${color(p)}"><img src="${picture(p)}" alt="" draggable="false"><b>${esc(p.name)}</b><em></em></button>`;
  });
  const label = alone.length
    ? `<p class="apart" style="left:${middle}px;top:${aloneY}px">Вне семей</p>`
    : "";
  $("world").innerHTML = `<svg>${paths.join("")}</svg>${label}${nodes.join("")}`;
}

/* ═══ ДРЕВО: камера (перетаскивание и масштаб) ═══ */
const cam = { x: 0, y: 0, s: 1 };
const fingers = new Map();
let tap = null;
const clampZoom = (s) => Math.max(0.3, Math.min(2.5, s));
const moveCam = (smooth) => {
  $("world").classList.toggle("smooth", !!smooth && !calm);
  $("world").style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
};
function zoomAt(factor, x, y) {
  const s = clampZoom(cam.s * factor);
  cam.x = x - ((x - cam.x) * s) / cam.s;
  cam.y = y - ((y - cam.y) * s) / cam.s;
  cam.s = s;
  moveCam();
}
function fitTree() {
  const r = $("board").getBoundingClientRect();
  const all = [...spots.values()];
  if (!all.length) return;
  const left = Math.min(...all.map((p) => p.x)) - 70,
    right = Math.max(...all.map((p) => p.x)) + 70;
  const bottom = Math.max(...all.map((p) => p.y)) + 160;
  cam.s = clampZoom(Math.min(1.15, r.width / (right - left), r.height / (bottom + 20)));
  cam.x = r.width / 2 - ((left + right) / 2) * cam.s;
  cam.y = Math.max(12, (r.height - bottom * cam.s) / 2);
  moveCam(true);
}

const board = $("board");
const local = (e) => {
  const r = board.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
board.onpointerdown = (e) => {
  board.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, local(e));
  tap = fingers.size === 1 ? { ...local(e), node: e.target.closest(".node") } : null;
};
board.onpointermove = (e) => {
  const old = fingers.get(e.pointerId);
  if (!old) return;
  const now = local(e);
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, now);
  if (tap && Math.hypot(now.x - tap.x, now.y - tap.y) > 6) tap = null;
  if (other) {
    zoomAt(
      Math.hypot(now.x - other.x, now.y - other.y) /
        Math.max(1, Math.hypot(old.x - other.x, old.y - other.y)),
      (now.x + other.x) / 2,
      (now.y + other.y) / 2,
    );
  } else if (!tap) {
    cam.x += now.x - old.x;
    cam.y += now.y - old.y;
    moveCam();
  }
};
board.onpointerup = board.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  if (tap && e.type === "pointerup") select(tap.node && byName(tap.node.dataset.name));
  tap = null;
};
board.onclick = (e) => {
  const node = e.target.closest(".node");
  if (node && e.detail === 0) select(byName(node.dataset.name)); // выбор с клавиатуры
};
board.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const at = local(e);
    zoomAt(Math.exp(-e.deltaY * 0.0015), at.x, at.y);
  },
  { passive: false },
);
$("zoomer").onclick = (e) => {
  const z = e.target.dataset.z;
  const r = board.getBoundingClientRect();
  if (z === "fit") fitTree();
  else if (z) zoomAt(z === "in" ? 1.25 : 0.8, r.width / 2, r.height / 2);
};

/* ═══ ДРЕВО: выбор героя и подписи родства ═══ */
function select(p) {
  const roles = new Map();
  if (p) {
    siblingsOf(p).forEach((x) => roles.set(x, "брат или сестра"));
    partnersOf(p).forEach((x) => roles.set(x, "пара"));
    childrenOf(p).forEach((x) => roles.set(x, "ребёнок"));
    [
      ["mother", "мать"],
      ["father", "отец"],
    ].forEach(([key, word]) => byName(p[key]) && roles.set(byName(p[key]), word));
  }
  $("world")
    .querySelectorAll(".node")
    .forEach((el) => {
      const x = byName(el.dataset.name);
      el.classList.toggle("sel", x === p);
      el.classList.toggle("dim", !!p && x !== p && !roles.has(x));
      el.querySelector("em").textContent = roles.get(x) || "";
    });
  $("world")
    .querySelectorAll("path")
    .forEach((el) => {
      const mine = !!p && el.dataset.who.includes(`|${p.name}|`);
      el.classList.toggle("lit", mine);
      el.classList.toggle("dim", !!p && !mine);
    });
  const box = $("about");
  box.hidden = !p;
  if (!p) return;
  box.style.setProperty("--c", color(p));
  box.innerHTML = `<img src="${picture(p)}" alt="">
    <div><h3>${esc(p.name)}</h3><p>${p.age ? `Возраст ${esc(p.age)}. ` : ""}${esc(p.attribute)}</p>
    <div class="kin">${[...roles].map(([x, role]) => `<button data-name="${esc(x.name)}">${role}: ${esc(x.name)}</button>`).join("") || "Родственные связи не указаны"}</div></div>
    <button data-go="${esc(p.name)}">Открыть в реестре</button>`;
}
function focusOn(p) {
  const r = board.getBoundingClientRect(),
    s = spots.get(p);
  cam.s = clampZoom(Math.max(cam.s, 0.85));
  cam.x = r.width / 2 - s.x * cam.s;
  cam.y = r.height * 0.4 - (s.y + 60) * cam.s;
  moveCam(true);
  select(p);
}
function openTree(p) {
  drawTree();
  select(null);
  openBox("tree");
  fitTree();
  if (p) focusOn(p);
}
$("family").onclick = () => openTree();
$("about").onclick = (e) => {
  const b = e.target.closest("button");
  if (b?.dataset.name) focusOn(byName(b.dataset.name));
  if (b?.dataset.go) {
    $("tree").close();
    goTo(b.dataset.go);
  }
};

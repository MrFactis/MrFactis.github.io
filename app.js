/* ═══ ПОМОЩНИКИ И СОСТОЯНИЕ ═══ */
const $ = (id) => document.getElementById(id);
const stage = $("stage");
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const color = (p) => SPECTRA[p.spectrum]?.color || "#c9bfe0";
const picture = (p) => esc(p.image || `img/${p.name}.jpeg`);
const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mod = (n, m) => ((n % m) + m) % m;
const offset = (k) => mod(k - pos + list.length / 2, list.length) - list.length / 2;
let list,
  cards,
  raf,
  drag,
  active = -1,
  pos = 0,
  target = 0,
  spectrum = "",
  opened = 0;

/* ═══ КАРТОЧКИ ═══ */
function load(key = "") {
  spectrum = key;
  list = CHARACTERS.filter((p) => !key || p.spectrum == key);
  stage.innerHTML = list
    .map(
      (p, k) =>
        `<div class="card" data-k="${k}" style="--c:${color(p)}"><img src="${picture(p)}" alt="Карточка: ${esc(p.name)}" draggable="false" decoding="async"></div>`,
    )
    .join("");
  cards = [...stage.children];
  cards.forEach((el, k) => el.append(backSide(list[k])));
  $("dots").innerHTML = list
    .map(
      (p, k) =>
        `<button data-k="${k}" style="--c:${color(p)}" aria-label="${esc(p.name)}"></button>`,
    )
    .join("");
  cancelAnimationFrame(raf);
  pos = target = 0;
  active = -1;
  if (!list.length) {
    $("name").textContent = "Пока пусто";
    $("alias").textContent = "";
    document.body.classList.remove("void");
    $("facts").innerHTML = "";
    $("count").textContent = "0";
  }
  render();
}

/* ═══ ЦИЛИНДР ═══ */
function render() {
  if (!list.length) return;
  const R = cards[0].offsetWidth * 1.75;
  cards.forEach((el, k) => {
    const d = offset(k),
      m = Math.abs(d),
      near = Math.min(m, 2),
      r = (d * 34 * Math.PI) / 180;
    const seen = Math.max(0, Math.min(1, (2.7 - m) / 0.7));
    el.style.transform = `translateX(${R * Math.sin(r)}px) translateZ(${R * (Math.cos(r) - 1)}px) rotateY(${d * 34}deg)`;
    const blur = Math.round(near * 3) * 2;
    el.style.filter = near ? `blur(${blur}px) brightness(${1 - blur * 0.037})` : "none";
    el.style.opacity = seen;
    el.style.visibility = seen ? "visible" : "hidden";
    el.style.zIndex = 100 - Math.round(m * 10);
    el.style.setProperty("--fade", `${Math.round(Math.min(m, 1) * 11) * 2}%`);
  });
  $("sky").style.transform = `translateX(${Math.sin((pos * 2 * Math.PI) / list.length) * 18}px)`;
  const n = mod(Math.round(pos), list.length);
  if (n !== active) info(n);
}

/* ═══ ИМЯ И ФАКТЫ ═══ */
function info(n) {
  active = n;
  const p = list[n];
  cards.forEach((c, k) => c.classList.toggle("on", k === n));
  [...$("dots").children].forEach((d, k) => d.setAttribute("aria-current", k === n));
  applyEffect(cards[n], p);
  onActive(cards[n], p);
  document.body.classList.toggle("void", cards[n].dataset.frame === "void");
  $("alias").textContent = p.alias || "";
  document.documentElement.style.setProperty("--acc", color(p));
  $("name").textContent = p.name;
  $("count").textContent = `${n + 1} из ${list.length}`;
  const link = (name) =>
    CHARACTERS.some((x) => x.name === name)
      ? `<button data-go="${esc(name)}">${esc(name)}</button>`
      : esc(name) || "не указано";
  const kids = CHARACTERS.filter((c) => c.mother === p.name || c.father === p.name);
  const facts = [
    ["Возраст", esc(p.age) || "не указано", 120, 60],
    ["Мать", link(p.mother), -120, 60],
    ["Отец", link(p.father), 120, -60],
    ["Атрибут", esc(p.attribute) || "не указано", -120, -60],
  ];
  if (kids.length) facts.push(["Дети", kids.map((c) => link(c.name)).join(" "), 120, 0]);
  $("facts").innerHTML = facts
    .map(
      ([label, value, x, y]) =>
        `<div class="fact" style="--x:${x}px;--y:${y}px"><small>${label}</small><b>${value}</b></div>`,
    )
    .join("");
}

/* ═══ ВРАЩЕНИЕ ═══ */
function spin(to) {
  target = to;
  cancelAnimationFrame(raf);
  const step = () => {
    pos += (target - pos) * (calm ? 1 : 0.12);
    if (Math.abs(target - pos) < 0.002) pos = target;
    render();
    if (pos !== target) raf = requestAnimationFrame(step);
  };
  step();
}
const turnBy = (s) => spin(Math.round(target) + s);
const show = (k) => spin(Math.round(pos + offset(k)));
function goTo(name) {
  if (!list.some((p) => p.name === name)) load();
  show(list.findIndex((p) => p.name === name));
}

/* ═══ СВАЙП И НАКЛОН ═══ */
stage.onpointerdown = (e) => {
  if (!list.length) return;
  cancelAnimationFrame(raf);
  drag = {
    x: e.clientX,
    p: pos,
    lx: e.clientX,
    t: e.timeStamp,
    v: 0,
    card: e.target.closest(".card"),
  };
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (drag) {
    pos = drag.p - (e.clientX - drag.x) / (cards[0].offsetWidth * 0.9);
    drag.v = (e.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.t);
    drag.lx = e.clientX;
    drag.t = e.timeStamp;
    return render();
  }
  const el = cards[active];
  if (!el || calm || e.pointerType !== "mouse") return;
  const b = el.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width - 0.5,
    y = (e.clientY - b.top) / b.height - 0.5;
  const on = Math.abs(x) < 0.5 && Math.abs(y) < 0.5;
  el.style.setProperty("--ry", `${on ? x * 14 : 0}deg`);
  el.style.setProperty("--rx", `${on ? -y * 10 : 0}deg`);
  el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
  el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
};
stage.onpointerup = stage.onpointercancel = (e) => {
  if (!drag) return;
  const { card, x, t, v } = drag;
  drag = null;
  if (Math.abs(e.clientX - x) <= 6 && card) {
    const k = +card.dataset.k;
    if (e.type === "pointerup" && k === active) flip();
    return show(k);
  }
  const push = e.timeStamp - t < 80 ? Math.max(-2, Math.min(2, v)) * 0.6 : 0;
  spin(Math.round(pos - push));
};
stage.onpointerleave = () =>
  cards.forEach((c) => ["--rx", "--ry"].forEach((v) => c.style.removeProperty(v)));

/* ═══ ОКНА: общее закрытие ═══ */
document.querySelectorAll("dialog").forEach((box) => {
  box.addEventListener("click", (e) => {
    const outside =
      (e.target === box && !box.classList.contains("full")) || e.target.closest("[data-close]");
    // пауза, чтобы касание, открывшее окно, не закрыло его сразу
    if (outside && performance.now() - opened > 350) box.close();
  });
});
function openBox(id) {
  opened = performance.now();
  $(id).showModal();
}

/* ═══ КАРТОЧКА КРУПНО ═══ */
function openZoom() {
  if (!list.length) return;
  const img = cards[active].querySelector("img");
  $("big").src = img.src;
  $("big").alt = img.alt;
  openBox("zoom");
}

/* ═══ СПЕКТРЫ ═══ */
$("open").onclick = () => {
  const rows = [["", { name: "Все", color: "#c9bfe0" }], ...Object.entries(SPECTRA)];
  $("specs").innerHTML = rows
    .map(
      ([k, s]) =>
        `<button class="spec" data-f="${k}" aria-pressed="${k === spectrum}" style="--c:${s.color}"><i></i>${esc(s.name)}<span>${CHARACTERS.filter((p) => !k || p.spectrum == k).length}</span></button>`,
    )
    .join("");
  openBox("drawer");
};
$("specs").onclick = (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  load(b.dataset.f);
  $("drawer").close();
};

/* ═══ КНОПКИ, КЛАВИАТУРА, ЗАПУСК ═══ */
$("prev").onclick = () => turnBy(-1);
$("next").onclick = () => turnBy(1);
$("random").onclick = () => list.length > 1 && turnBy(2 + Math.floor(Math.random() * list.length));
$("dots").onclick = (e) => e.target.dataset.k && show(+e.target.dataset.k);
$("facts").onclick = (e) => {
  const b = e.target.closest("[data-go]");
  if (b) goTo(b.dataset.go);
};
addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "ArrowLeft") turnBy(-1);
  if (e.key === "ArrowRight") turnBy(1);
  if (e.key === "Enter" && e.target === stage) flip();
});
addEventListener("resize", render);
load();

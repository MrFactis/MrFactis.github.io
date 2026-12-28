/* ═══════════ ОБРАТНАЯ СТОРОНА И ССЫЛКИ ═══════════ */

/* ═══ ОБРАТНАЯ СТОРОНА (досье из поля back в characters.js) ═══ */
function backSide(p) {
  const box = document.createElement("div");
  // стандартные строки из DOSSIER есть у всех, свои строки из back добавляются следом
  const keys = new Set([...DOSSIER, ...Object.keys(p.back || {})]);
  const rows = [...keys].map((key) => [key, p.back?.[key] || "не указано"]);
  box.className = "back";
  box.innerHTML = `<i></i><h3>${esc(p.name)}</h3><small>${esc(SPECTRA[p.spectrum]?.name)}</small><dl>${rows.map(([key, value]) => `<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join("")}</dl>`;
  return box;
}
function flip() {
  cards[active]?.classList.toggle("flipped");
}

document.getElementById("expand").onclick = () => openZoom();

/* ═══ ССЫЛКИ НА ПЕРСОНАЖА: адрес вида #Lex ═══ */
const wanted = location.hash.slice(1);
const slug = (p) =>
  p.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || `n${CHARACTERS.indexOf(p) + 1}`;
function openLink(hash) {
  const p = CHARACTERS.find((x) => slug(x).toLowerCase() === hash.toLowerCase());
  if (p) goTo(p.name);
}
addEventListener("load", () => wanted && openLink(wanted));
addEventListener("hashchange", () => openLink(location.hash.slice(1)));

/* ═══ Вызывается, когда в центре новая карточка ═══ */
function onActive(card, p) {
  cards.forEach((c) => c.classList.remove("flipped"));
  playFor(p);
  try {
    history.replaceState(null, "", `#${slug(p)}`);
  } catch {}
}

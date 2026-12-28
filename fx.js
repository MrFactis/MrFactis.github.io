/* Живое небо: мерцающие звёзды, цветная пыль, падающие звёзды, искры по касанию */

/* ═══ НАСТРОЙКА ХОЛСТА И ЗВЁЗД (170 штук, из них 40 цветная пыль) ═══ */
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cv = document.createElement("canvas"),
  cx = cv.getContext("2d");
cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1";
document.getElementById("sky").after(cv);
const rnd = Math.random;
const dots = Array.from({ length: 170 }, (_, i) => ({
  x: rnd(),
  y: rnd(),
  r: rnd() * 1.4 + 0.3,
  p: rnd() * 6.3,
  dust: i < 40,
}));
let W,
  H,
  meteor,
  mx = 0,
  my = 0;
function size() {
  const d = Math.min(devicePixelRatio || 1, 1.5);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * d;
  cv.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener("resize", () => {
  size();
  if (still) draw(0);
});
addEventListener("pointermove", (e) => {
  mx = e.clientX / W - 0.5;
  my = e.clientY / H - 0.5;
});

/* ═══ КАДР: звёзды, пыль, метеор ═══ */
function draw(t) {
  if (!still && document.querySelector("#intro:not(.gone), dialog.full[open]"))
    return requestAnimationFrame(draw);
  cx.clearRect(0, 0, W, H);
  const acc = document.documentElement.style.getPropertyValue("--acc") || "#e3a3ad";
  for (const d of dots) {
    const x = d.x * W - mx * d.r * 14,
      y = ((((d.y * H - (d.dust ? t * 0.008 * d.r : 0)) % H) + H) % H) - my * d.r * 14;
    cx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t / 1400 + d.p));
    cx.fillStyle = d.dust ? acc : "#eee8f5";
    cx.beginPath();
    cx.arc(x, y, d.dust ? d.r * 1.5 : d.r, 0, 7);
    cx.fill();
  }
  if (!meteor && !still && rnd() < 0.004) meteor = { x: rnd() * W, y: rnd() * H * 0.4, a: 1 };
  if (meteor) {
    const m = meteor,
      g = cx.createLinearGradient(m.x, m.y, m.x - 110, m.y - 50);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "transparent");
    cx.globalAlpha = m.a;
    cx.strokeStyle = g;
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(m.x, m.y);
    cx.lineTo(m.x - 110, m.y - 50);
    cx.stroke();
    m.x += 9;
    m.y += 4;
    m.a -= 0.015;
    if (m.a <= 0) meteor = null;
  }
  if (!still) requestAnimationFrame(draw);
}

/* ═══ ИСКРЫ ПО НАЖАТИЮ ═══ */
function burst(x, y, color, symbol = "✦") {
  if (still) return;
  for (let i = 0; i < 22; i++) {
    const s = document.createElement("span"),
      a = rnd() * 6.3,
      v = 60 + rnd() * 130;
    s.className = "spark";
    s.textContent = symbol;
    s.style.cssText = `left:${x}px;top:${y}px;color:${color};font-size:${10 + rnd() * 16}px`;
    document.body.append(s);
    s.animate(
      [
        { transform: "translate(-50%,-50%)", opacity: 1 },
        {
          transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v}px) rotate(180deg) scale(.2)`,
          opacity: 0,
        },
      ],
      { duration: 700 + rnd() * 500, easing: "cubic-bezier(.2,.8,.4,1)" },
    ).onfinish = () => s.remove();
  }
}
addEventListener("click", (e) => {
  if (e.target === document.body || e.target === cv || e.target.id === "scene")
    burst(e.clientX, e.clientY, "#eee8f5");
});
size();
requestAnimationFrame(draw);

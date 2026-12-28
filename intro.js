/* ═══════════ ЗАСТАВКА: искра → взрыв → галактика → буквы из звёзд ═══════════ */
(() => {
  /* ═══ МОЖНО МЕНЯТЬ: слово из звёзд и строки (секунда появления, текст) ═══ */
  const WORD = "LFD";
  const LINES = [
    [0.2, "Сначала не было ничего"],
    [1.8, "Потом появились Создатели"],
    [3.6, "Они сотворили время и пространство"],
  ];
  const BANG = 1.5,
    GALAXY = 2.4,
    LETTERS = 5.4,
    DONE = 6.6;

  const box = document.getElementById("intro");
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const canvas = box.querySelector("canvas");
  const pen = canvas.getContext("2d");
  const line = document.getElementById("intro-line");
  const loud = document.getElementById("enter-music");
  const quiet = document.getElementById("enter-quiet");
  const COLORS = ["#ffffff", "#ffffff", "#e0c98f", "#e3a3ad", "#a9b9e0", "#c3a9e6"];
  const rnd = Math.random;
  const dots = Array.from({ length: innerWidth < 700 ? 1500 : 2600 }, (_, i) => ({
    x: innerWidth / 2,
    y: innerHeight / 2,
    r: Math.pow(rnd(), 0.7), // расстояние от центра
    arm: ((i % 3) * Math.PI * 2) / 3 + (rnd() - 0.5) * 0.8,
    angle: rnd() * Math.PI * 2,
    size: rnd() * 1.6 + 0.6,
    color: COLORS[i % COLORS.length],
  }));
  let W,
    H,
    letters,
    start = performance.now(),
    leaving = 0,
    finished = false;
  const pointer = { x: -999, y: -999 };

  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth;
    H = innerHeight;
    canvas.width = W * d;
    canvas.height = H * d;
    pen.setTransform(d, 0, 0, d, 0, 0);
    letters = null;
  }

  // Точки, из которых складывается слово
  function sample() {
    const hidden = document.createElement("canvas");
    hidden.width = W;
    hidden.height = H;
    const c = hidden.getContext("2d");
    c.font = `italic 700 ${Math.min(W * 0.36, H * 0.32)}px "Cormorant Garamond", Georgia, serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText(WORD, W / 2, H * 0.4);
    const data = c.getImageData(0, 0, W, H).data;
    const found = [];
    for (let y = 0; y < H; y += 4)
      for (let x = 0; x < W; x += 4) if (data[(y * W + x) * 4 + 3] > 128) found.push([x, y]);
    return found.sort(() => rnd() - 0.5);
  }

  // Место точки в спиральной галактике, наклонённой в пространстве
  function spiral(p, t) {
    const radius = p.r * Math.min(W, H) * 0.55;
    const a = p.arm + p.r * 4.5 + (t * 0.25) / (p.r + 0.3);
    const x = Math.cos(a) * radius,
      y = Math.sin(a) * radius * 0.42;
    return [W / 2 + x * 0.92 + y * 0.38, H * 0.45 - x * 0.38 + y * 0.92];
  }

  let last = 0,
    slow = 0;
  function frame(now) {
    if (!box.isConnected) return;
    slow = now - last > 30 ? slow + 1 : Math.max(0, slow - 1);
    last = now;
    if (slow > 20 && dots.length > 600) {
      dots.length >>= 1;
      slow = 0;
    }
    const t = still ? DONE : (now - start) / 1000;
    pen.globalAlpha = 1;
    pen.fillStyle = "rgba(8,6,15,.32)"; // след за звёздами
    pen.fillRect(0, 0, W, H);

    // свет в центре: искра перед взрывом, потом ядро галактики
    const flash = t < BANG ? 8 + t * 14 : Math.max(60, 420 - (t - BANG) * 400);
    const glow = pen.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, flash);
    glow.addColorStop(0, t < LETTERS ? "rgba(255,236,205,.55)" : "rgba(200,180,255,.1)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, W, H);

    if (t >= LETTERS && !letters) letters = sample();
    dots.forEach((p, i) => {
      let target,
        pull = 0.06;
      if (t < BANG) target = [W / 2 + (rnd() - 0.5) * 6, H * 0.45 + (rnd() - 0.5) * 6];
      else if (t < GALAXY)
        target = [W / 2 + Math.cos(p.angle) * p.r * W, H * 0.45 + Math.sin(p.angle) * p.r * H];
      else target = spiral(p, t);
      // три четверти звёзд складываются в слово, остальные кружат дальше
      if (letters?.length && i % 4) {
        const [x, y] = letters[i % letters.length];
        target = [x + Math.sin(t * 2 + i) * 1.2, y + Math.cos(t * 2 + i) * 1.2];
        pull = 0.075;
      }
      if (leaving) {
        target = [W / 2 + (p.x - W / 2) * 1.6, H / 2 + (p.y - H / 2) * 1.6];
        pull = 0.12;
      }
      const dx = p.x - pointer.x,
        dy = p.y - pointer.y,
        near = Math.hypot(dx, dy);
      if (near < 70 && near > 0) {
        p.x += (dx / near) * (70 - near) * 0.2; // звёзды расступаются перед пальцем
        p.y += (dy / near) * (70 - near) * 0.2;
      }
      p.x += (target[0] - p.x) * (still ? 1 : pull);
      p.y += (target[1] - p.y) * (still ? 1 : pull);
      pen.globalAlpha = 0.55 + 0.45 * Math.sin(now / 500 + i);
      pen.fillStyle = p.color;
      pen.fillRect(p.x, p.y, p.size, p.size);
    });

    const current = LINES.filter(([at]) => t >= at).pop();
    const text = t < LETTERS && current ? current[1] : "";
    if (line.dataset.text !== text) {
      line.dataset.text = line.textContent = text;
      line.classList.remove("show");
      void line.offsetWidth; // перезапуск появления
      if (text) line.classList.add("show");
    }
    if (t >= DONE && !finished) {
      finished = true;
      box.classList.add("ready");
      (loud.hidden ? quiet : loud).focus();
    }
    requestAnimationFrame(frame);
  }

  function enter(withMusic) {
    leaving = 1;
    box.classList.add("gone");
    if (withMusic) setSound(true);
    setTimeout(() => box.remove(), still ? 0 : 1200);
  }
  const skip = () => (start = Math.min(start, performance.now() - LETTERS * 1000));

  loud.hidden = !Object.values(SPECTRA).some((s) => s.music);
  loud.onclick = () => enter(true);
  quiet.onclick = () => enter(false);
  box.onclick = () => finished || skip();
  box.onkeydown = (e) => {
    if (e.key === "Escape") enter(false);
    else if (!finished) skip();
  };
  box.onpointermove = box.onpointerdown = (e) =>
    Object.assign(pointer, { x: e.clientX, y: e.clientY });
  box.onpointerup = box.onpointerleave = () => Object.assign(pointer, { x: -999, y: -999 });
  addEventListener("resize", () => box.isConnected && size());
  box.focus();
  size();
  requestAnimationFrame(frame);
})();

/* ═══════════ МУЗЫКА ═══════════
   Трек берётся из music у спектра карточки (characters.js). Старт всегда на 10%. */
const byId = (id) => document.getElementById(id);
const player = new Audio();
player.loop = true;
let soundOn = false;
let volume = 0.1; // громкость при каждом входе
let track = "",
  fade = 1,
  fader,
  audio,
  gain,
  paused = false,
  seeking = false;
const places = {}; // где остановился каждый трек

// Web Audio нужен, чтобы громкость работала и на iPhone. С диска (file:) он глушит звук.
function setupAudio() {
  const Engine = window.AudioContext || window.webkitAudioContext;
  const external = Object.values(SPECTRA).some((s) => /^https?:/.test(s.music || ""));
  if (audio || !Engine || external || location.protocol === "file:") return;
  audio = new Engine();
  gain = audio.createGain();
  gain.gain.value = 0;
  audio.createMediaElementSource(player).connect(gain).connect(audio.destination);
}
function applyVolume() {
  if (gain) gain.gain.value = volume * fade;
  player.volume = gain ? 1 : volume * fade;
}
function ramp(to, done) {
  const from = fade;
  let step = 0;
  clearInterval(fader);
  fader = setInterval(() => {
    step++;
    fade = from + ((to - from) * step) / 10;
    applyVolume();
    if (step < 10) return;
    clearInterval(fader);
    done?.();
  }, 50);
}
const play = () =>
  player
    .play()
    .catch(() => (byId("sound-note").textContent = "Трек не открылся, проверь путь к файлу"));
function startTrack() {
  if (!track) return player.pause();
  player.src = track;
  player.onloadedmetadata = () => {
    player.currentTime = places[track] || 0;
  };
  fade = 0;
  applyVolume();
  if (!paused) play();
  ramp(1);
}
function playFor(p) {
  const next = (soundOn && SPECTRA[p?.spectrum]?.music) || "";
  byId("sound-note").textContent = soundOn && !next ? "У этого спектра пока нет музыки" : "";
  if (next === track) return;
  if (track) places[track] = player.currentTime;
  track = next;
  byId("track-title").textContent = next
    ? SPECTRA[p.spectrum].title || SPECTRA[p.spectrum].name
    : "Тишина";
  if (player.paused) startTrack();
  else ramp(0, startTrack); // плавная смена
}
function setSound(on) {
  soundOn = on;
  if (on) {
    setupAudio();
    audio?.resume();
  }
  byId("sound").setAttribute("aria-pressed", on);
  byId("power").textContent = on ? "Выключить музыку" : "Включить музыку";
  playFor(list[active]);
}

/* ═══ ПЛЕЕР: перемотка, пауза, громкость ═══ */
byId("mixer").innerHTML = `<div id="track-title">Тишина</div>
  <input id="seek" class="cosmos" type="range" min="0" max="1000" value="0" aria-label="Перемотка">
  <div class="times"><span id="time-now">0:00</span><span id="time-all">0:00</span></div>
  <div class="keys"><button data-skip="-10">−10 с</button><button id="pause" aria-label="Пауза">❚❚</button><button data-skip="10">+10 с</button></div>
  <label><span>Громкость</span><input id="vol" class="cosmos" type="range" min="0" max="100" value="10" style="--p:10%"><output>10%</output></label>
  <button id="power">Включить музыку</button>`;
const clock = (s) =>
  `${Math.floor(s / 60) || 0}:${String(Math.floor(s % 60) || 0).padStart(2, "0")}`;
function showTime(seconds) {
  const share = player.duration ? seconds / player.duration : 0;
  byId("seek").value = share * 1000;
  byId("seek").style.setProperty("--p", `${share * 100}%`);
  byId("time-now").textContent = clock(seconds);
  byId("time-all").textContent = clock(player.duration);
}
player.ontimeupdate = player.ondurationchange = () => seeking || showTime(player.currentTime);
byId("seek").oninput = (e) => {
  seeking = true;
  showTime((e.target.value / 1000) * (player.duration || 0));
};
byId("seek").onchange = (e) => {
  if (player.duration) player.currentTime = (e.target.value / 1000) * player.duration;
  seeking = false;
};
byId("vol").oninput = (e) => {
  volume = e.target.value / 100;
  e.target.style.setProperty("--p", `${e.target.value}%`);
  e.target.nextElementSibling.textContent = `${e.target.value}%`;
  applyVolume();
};
byId("mixer").onclick = (e) => {
  if (e.target.id === "power") setSound(!soundOn);
  if (e.target.dataset.skip && player.duration) player.currentTime += Number(e.target.dataset.skip);
  if (e.target.id === "pause") {
    paused = !paused;
    e.target.textContent = paused ? "▶" : "❚❚";
    if (paused) player.pause();
    else if (track) play();
  }
};
byId("sound").onclick = () => (byId("mixer").hidden = !byId("mixer").hidden);
byId("mixer").onkeydown = (e) => e.stopPropagation(); // стрелки двигают ползунок, а не карточки

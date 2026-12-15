import { NOTE, VISITORS, MOM } from "./visitors.js";
import { drawVisitor } from "./draw.js";
import { createAudio } from "./audio.js";
import { loadVisitorClip, paintMonitor, paintStatic } from "./monitor.js";

const DECISION_MS = 10000;
const $ = (id) => document.getElementById(id);
const audio = createAudio();
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  index: 0,
  missed: [],
  rattled: [],
  phase: "title",
  locked: false,
  seq: 0,
  clip: null,
  glitches: [],
  visitor: null,
  paused: false,
  deadline: 0,
  remain: DECISION_MS,
  shownSec: -1,
  leanStart: 0,
  loopId: 0,
};

function show(id) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.hidden = screen.id !== id;
  });
  const wall = id === "screen-play" || id === "screen-over" || id === "screen-clear";
  document.body.classList.toggle("at-wall", wall);
}

function fillPaper(host) {
  host.replaceChildren();
  const to = document.createElement("p");
  to.className = "paper-to";
  to.textContent = NOTE.greeting;
  const lead = document.createElement("p");
  lead.className = "paper-lead";
  lead.textContent = NOTE.lead;
  host.append(to, lead);
  NOTE.groups.forEach((group) => {
    const title = document.createElement("h3");
    title.textContent = group.title;
    const list = document.createElement("ol");
    group.items.forEach((text, index) => {
      const li = document.createElement("li");
      li.textContent = text;
      if (index === group.emphasis) li.className = "em";
      list.appendChild(li);
    });
    host.append(title, list);
  });
  const closing = document.createElement("p");
  closing.className = "paper-close";
  closing.textContent = NOTE.closing;
  const sign = document.createElement("p");
  sign.className = "paper-sign";
  sign.textContent = NOTE.sign;
  host.append(closing, sign);
}

function setKeys(enabled) {
  for (const id of ["shut-btn", "open-btn", "talk-btn", "memo-btn"]) {
    const button = $(id);
    if (button) button.disabled = !enabled;
  }
}

function stopLoop() {
  cancelAnimationFrame(state.loopId);
  state.loopId = 0;
}

function elapsedMs(now) {
  const remain = state.paused ? state.remain : state.deadline - now;
  return DECISION_MS - remain;
}

function glitchingAt(elapsed) {
  return state.glitches.some((item) => elapsed >= item.at && elapsed < item.at + item.dur);
}

function frameImage(elapsed, glitchOn) {
  const clip = state.clip;
  if (!clip) return null;
  if (glitchOn && clip.flash.length) {
    return clip.flash[Math.floor(elapsed / 50) % clip.flash.length];
  }
  if (clip.frames.length) {
    const index = Math.floor(Math.max(0, elapsed) / 800) % clip.frames.length;
    return clip.frames[index];
  }
  return clip.base;
}

function paintCurrent(now) {
  const canvas = $("monitor");
  if (!canvas) return;
  const elapsed = now ? elapsedMs(now) : DECISION_MS;
  const glitchOn = now ? glitchingAt(elapsed) : false;
  const image = frameImage(elapsed, glitchOn);
  const leanT = state.clip && state.clip.frames.length ? 0 : (reduce ? 1 : elapsed / 2200);
  if (!image) paintStatic(canvas);
  else paintMonitor(canvas, image, state.visitor.view, leanT, glitchOn ? 1 : 0);
  canvas.setAttribute("aria-label", state.visitor?.imageAlt || "インターホンの映像");
  document.documentElement.dataset.glitch = glitchOn ? "1" : "0";
}

function planGlitches() {
  const first = 900 + Math.random() * 1600;
  const list = [{ at: first, dur: 160 + Math.random() * 90 }];
  const second = first + 2200 + Math.random() * 1800;
  if (second < DECISION_MS - 400) list.push({ at: second, dur: 150 + Math.random() * 80 });
  return list;
}

function loop(now) {
  if (state.phase !== "visit") return;
  if (!state.paused) {
    const remain = state.deadline - now;
    const ratio = Math.max(0, remain / DECISION_MS);
    const bar = $("timer-bar");
    bar.style.transform = `scaleX(${ratio})`;
    bar.style.background = ratio > 0.45 ? "#7dce78" : ratio > 0.2 ? "#e0b15c" : "#e07060";
    const sec = Math.max(0, Math.ceil(remain / 1000));
    if (sec !== state.shownSec) {
      state.shownSec = sec;
      $("timer-read").textContent = String(sec);
    }
    if (remain <= 0) {
      finish("shut", true);
      return;
    }
  }
  paintCurrent(now);
  state.loopId = requestAnimationFrame(loop);
}

function startDecision() {
  state.paused = false;
  state.remain = DECISION_MS;
  state.deadline = performance.now() + DECISION_MS;
  state.shownSec = -1;
  state.leanStart = performance.now();
  $("timer").hidden = false;
  $("timer-note").hidden = true;
  stopLoop();
  state.loopId = requestAnimationFrame(loop);
}

function pauseDecision() {
  if (state.phase !== "visit" || state.paused) return;
  state.remain = Math.max(0, state.deadline - performance.now());
  state.paused = true;
  $("timer-note").hidden = false;
}

function resumeDecision() {
  if (state.phase !== "visit" || !state.paused) return;
  state.deadline = performance.now() + state.remain;
  state.paused = false;
  $("timer-note").hidden = true;
}

async function enterVisitor() {
  const visitor = VISITORS[state.index];
  const seq = state.seq + 1;
  state.seq = seq;
  state.visitor = visitor;
  state.clip = null;
  state.glitches = planGlitches();
  state.phase = "visit";
  state.locked = true;
  stopLoop();
  show("screen-play");
  document.body.classList.remove("over", "clear");
  $("clock").textContent = visitor.time;
  $("counter").textContent = `${state.index + 1} / ${VISITORS.length}`;
  $("stamp").textContent = visitor.stamp;
  $("line").textContent = "ピンポン……";
  $("line").classList.remove("hot");
  $("result").hidden = true;
  $("next-row").hidden = true;
  $("timer").hidden = true;
  setKeys(false);
  paintStatic($("monitor"));
  try {
    audio.doorbell(state.index >= 7 ? 2 : state.index >= 4 ? 1 : 0);
  } catch (err) {
    /* sound is optional */
  }
  let clip = null;
  try {
    clip = await loadVisitorClip(visitor, drawVisitor);
  } catch (err) {
    clip = null;
  }
  if (state.seq !== seq) return;
  state.clip = clip;
  $("line").textContent = visitor.line;
  setKeys(true);
  state.locked = false;
  startDecision();
}

function finish(action, timedOut) {
  if (state.locked || state.phase !== "visit") return;
  const visitor = state.visitor;
  state.locked = true;
  state.phase = "aftermath";
  stopLoop();
  setKeys(false);
  const opened = action === "open";
  const fatal = opened && visitor.correct === "shut";
  if (fatal) {
    try { audio.thud(); } catch (err) { /* ignore */ }
    if (!reduce) $("unit").classList.add("shake");
    showOver(visitor);
    return;
  }
  if (timedOut && visitor.correct === "shut") {
    state.rattled.push(visitor.time);
    try { audio.knob(); } catch (err) { /* ignore */ }
  }
  if (!opened && visitor.correct === "open") {
    state.missed.push({ name: visitor.missedName, text: visitor.missedText });
  }
  $("line").textContent = timedOut ? visitor.timeoutText : (opened ? visitor.openText : visitor.shutText);
  $("timer").hidden = true;
  $("next-btn").textContent = state.index === VISITORS.length - 1 ? "時計を見る" : "つぎへ";
  $("next-row").hidden = false;
  state.locked = false;
  paintCurrent(performance.now());
}

async function showStill(canvasId, stampId, person, useFlash) {
  const canvas = $(canvasId);
  $(stampId).textContent = person.stamp;
  canvas.setAttribute("aria-label", person.imageAlt || "インターホンの映像");
  try {
    const clip = await loadVisitorClip(person, drawVisitor);
    const image = useFlash && clip.flash.length ? clip.flash[0] : (clip.frames.at(-1) || clip.base);
    paintMonitor(canvas, image, person.view, 1, 0);
  } catch (err) {
    paintStatic(canvas);
  }
}

function showOver(visitor) {
  state.phase = "over";
  document.body.classList.add("over");
  document.body.classList.remove("clear");
  $("over-scene").textContent = visitor.overText;
  $("clue").textContent = visitor.clue;
  show("screen-over");
  showStill("over-monitor", "over-stamp", visitor, true);
}

function showClear() {
  state.phase = "clear";
  document.body.classList.add("clear");
  document.body.classList.remove("over");
  $("clear-line").textContent = MOM.line;
  const greeted = !state.missed.some((item) => item.name === "お母さん");
  $("clear-story").textContent = greeted
    ? "10人、見きわめた。お母さんが、ゆいの頭をなでた。"
    : "10人、見きわめた。お母さんは自分の鍵で入って、ゆいの頭をなでた。";
  const list = $("missed");
  list.replaceChildren();
  if (state.missed.length === 0 && state.rattled.length === 0) {
    $("clear-note").textContent = "メモの6つで、ドアを守った。";
  } else {
    $("clear-note").textContent = state.missed.length
      ? "無事だった。ただ、玄関に残ったものがある。"
      : "無事だった。";
    state.missed.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.name}…${item.text}`;
      list.appendChild(li);
    });
  }
  if (state.rattled.length) {
    const li = document.createElement("li");
    li.textContent = `開けなかった相手が、${state.rattled.length}回、ドアのノブを回した。中には入ってこない。`;
    list.appendChild(li);
  }
  list.hidden = list.children.length === 0;
  show("screen-clear");
  showStill("clear-monitor", "clear-stamp", MOM);
}

function advance() {
  if (state.phase !== "aftermath") return;
  $("unit").classList.remove("shake");
  if (state.index >= VISITORS.length - 1) {
    try { audio.keyTurn(); } catch (err) { /* ignore */ }
    showClear();
    return;
  }
  state.index += 1;
  enterVisitor();
}

function resetGame() {
  state.seq += 1;
  stopLoop();
  state.index = 0;
  state.missed = [];
  state.rattled = [];
  state.phase = "title";
  state.locked = false;
  state.clip = null;
  document.body.classList.remove("over", "clear", "at-wall");
  $("memo").hidden = true;
  $("howto").hidden = true;
  $("unit").classList.remove("shake");
  show("screen-title");
}

function openMemo() {
  if (state.phase === "visit") pauseDecision();
  $("memo").hidden = false;
}

function closeMemo() {
  $("memo").hidden = true;
  if (state.phase === "visit") resumeDecision();
}

function talk() {
  if (state.phase !== "visit" || state.locked) return;
  try { audio.staticBurst(1); } catch (err) { /* ignore */ }
  $("grille").classList.add("live");
  $("line").classList.add("hot");
  window.setTimeout(() => {
    $("grille").classList.remove("live");
    $("line").classList.remove("hot");
  }, 480);
}

function openIntro() {
  try { audio.resume(); } catch (err) { /* ignore */ }
  fillPaper($("intro-paper"));
  state.phase = "intro";
  show("screen-intro");
}

function toggleMute() {
  try { audio.resume(); } catch (err) { /* ignore */ }
  const next = !audio.isMuted();
  try { audio.setMuted(next); } catch (err) { /* ignore */ }
  $("mute").textContent = next ? "音なし" : "音あり";
  $("mute").setAttribute("aria-pressed", String(next));
}

fillPaper($("memo-paper"));
show("screen-title");

$("start").addEventListener("click", openIntro);
$("howto-open").addEventListener("click", () => {
  try { audio.resume(); } catch (err) { /* ignore */ }
  $("howto").hidden = false;
});
$("howto-close").addEventListener("click", () => { $("howto").hidden = true; });
$("howto").addEventListener("click", (event) => {
  if (event.target === $("howto")) $("howto").hidden = true;
});
$("begin").addEventListener("click", () => {
  try { audio.resume(); } catch (err) { /* ignore */ }
  state.index = 0;
  state.missed = [];
  state.rattled = [];
  enterVisitor();
});
$("open-btn").addEventListener("click", () => finish("open", false));
$("shut-btn").addEventListener("click", () => finish("shut", false));
$("talk-btn").addEventListener("click", talk);
$("memo-btn").addEventListener("click", openMemo);
$("next-btn").addEventListener("click", advance);
$("memo-close").addEventListener("click", closeMemo);
$("memo").addEventListener("click", (event) => {
  if (event.target === $("memo")) closeMemo();
});
$("mute").addEventListener("click", toggleMute);
$("over-restart").addEventListener("click", resetGame);
$("clear-restart").addEventListener("click", resetGame);

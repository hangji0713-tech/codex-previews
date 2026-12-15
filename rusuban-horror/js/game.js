import { NOTE, VISITORS, MOM } from "./visitors.js";
import { drawVisitor } from "./draw.js";
import { createAudio } from "./audio.js";
import { loadVisitorClip, paintMonitor, paintStatic } from "./monitor.js";

const DECISION_MS = 10000;
const $ = (id) => document.getElementById(id);
const audio = createAudio();
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const state = {
  index: 0,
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
  lineIndex: 0,
  loopId: 0,
};

function show(id) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.hidden = screen.id !== id;
  });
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

function stageAt(visitor, ratio) {
  const stages = visitor && visitor.stages;
  if (!stages || !stages.length) return null;
  let i = 0;
  for (let j = 0; j < stages.length; j += 1) {
    if (ratio >= stages[j].at) i = j;
  }
  const cur = stages[i];
  const next = stages[i + 1];
  if (!next) return { index: i, zoom: cur.zoom, darken: cur.darken, glitch: cur.glitch };
  const t = clamp((ratio - cur.at) / Math.max(0.001, next.at - cur.at), 0, 1);
  return {
    index: i,
    zoom: cur.zoom + (next.zoom - cur.zoom) * t,
    darken: cur.darken + (next.darken - cur.darken) * t,
    glitch: cur.glitch + (next.glitch - cur.glitch) * t,
  };
}

function activeLineIndex(visitor, ratio) {
  const lines = visitor && visitor.lines;
  if (!lines || !lines.length) return 0;
  let idx = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if (ratio >= lines[i].at) idx = i;
  }
  return idx;
}

function updateLine(ratio) {
  const visitor = state.visitor;
  if (!visitor || !visitor.lines) return;
  const idx = activeLineIndex(visitor, ratio);
  if (idx === state.lineIndex) return;
  state.lineIndex = idx;
  $("line").textContent = visitor.lines[idx].text;
  const isFinal = idx === visitor.lines.length - 1;
  if (isFinal && visitor.kind !== "good") {
    try { audio.knob(); } catch (err) { /* ignore */ }
    if (!reduce) {
      $("unit").classList.add("rattle");
      window.setTimeout(() => $("unit").classList.remove("rattle"), 460);
    }
  }
}

function frameImage(glitchOn, elapsed, stage) {
  const clip = state.clip;
  if (!clip) return null;
  if (glitchOn && clip.flash.length) {
    return clip.flash[Math.floor(elapsed / 50) % clip.flash.length];
  }
  if (clip.frames.length) {
    const index = stage ? Math.min(stage.index, clip.frames.length - 1) : 0;
    return clip.frames[index] || clip.base;
  }
  return clip.base;
}

function paintCurrent(now) {
  const canvas = $("monitor");
  if (!canvas) return;
  const elapsed = now ? elapsedMs(now) : DECISION_MS;
  const ratio = clamp(elapsed / DECISION_MS, 0, 1);
  const stage = stageAt(state.visitor, ratio);
  const glitchOn = now ? glitchingAt(elapsed) : false;
  const image = frameImage(glitchOn, elapsed, stage);
  updateLine(ratio);
  const leanT = state.clip && state.clip.frames.length ? 0 : (reduce ? 1 : elapsed / 2200);
  const glitchAmt = glitchOn ? 1 : (stage ? stage.glitch : 0);
  const darken = stage ? stage.darken : 0;
  const view = stage && stage.zoom !== 1
    ? { ...state.visitor.view, zoom: (state.visitor.view.zoom || 1) * stage.zoom }
    : state.visitor.view;
  if (!image) paintStatic(canvas);
  else paintMonitor(canvas, image, view, leanT, glitchAmt, darken);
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
  state.lineIndex = 0;
  $("line").textContent = visitor.lines[0].text;
  setKeys(true);
  state.locked = false;
  startDecision();
}

// No lunge image: the monitor loses its picture into noise and the frame
// goes dark, the hallway sound outside cuts off mid-step, then the room
// holds a few seconds of silence before the cut to the next card. The thing
// that was on the other side of the door is never shown.
function runAttack(visitor) {
  return new Promise((resolve) => {
    const el = $("attack");
    const canvas = $("monitor");
    const noiseDur = reduce ? 420 : 950;
    const silenceDur = reduce ? 500 : 1650;
    el.hidden = false;
    el.classList.remove("run");
    void el.offsetWidth;
    el.classList.add("run");
    try { audio.knob(); } catch (err) { /* ignore */ }
    const image = state.clip ? (state.clip.frames.at(-1) || state.clip.base) : null;
    const view = visitor.view;
    const start = performance.now();
    function degrade(now) {
      const t = clamp((now - start) / noiseDur, 0, 1);
      if (image) paintMonitor(canvas, image, view, 1, t, t * 0.9);
      if (t < 1) {
        requestAnimationFrame(degrade);
      } else {
        const ctx2 = canvas.getContext("2d");
        ctx2.fillStyle = "#040503";
        ctx2.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(degrade);
    window.setTimeout(() => { try { audio.footstepsCutoff(); } catch (err) { /* ignore */ } }, noiseDur * 0.3);
    window.setTimeout(() => { try { audio.duck(silenceDur / 1000); } catch (err) { /* ignore */ } }, noiseDur);
    window.setTimeout(() => {
      el.hidden = true;
      el.classList.remove("run");
      resolve();
    }, noiseDur + silenceDur + 80);
  });
}

function finish(action, timedOut) {
  if (state.locked || state.phase !== "visit") return;
  const visitor = state.visitor;
  state.locked = true;
  state.phase = "aftermath";
  stopLoop();
  setKeys(false);
  const opened = action === "open";
  const fatalOpen = opened && visitor.correct === "shut";
  const fatalRefuse = !opened && visitor.correct === "open";
  if (fatalOpen) {
    runAttack(visitor).then(() => showOver(visitor, "attack"));
    return;
  }
  if (fatalRefuse) {
    try { audio.thud(); } catch (err) { /* ignore */ }
    showOver(visitor, "refuse");
    return;
  }
  if (timedOut && visitor.correct === "shut") {
    state.rattled.push(visitor.time);
    try { audio.knob(); } catch (err) { /* ignore */ }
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

function showOver(visitor, cause) {
  state.phase = "over";
  document.body.classList.add("over");
  document.body.classList.remove("clear");
  const refused = cause === "refuse";
  $("over-title").textContent = refused ? "とじてしまった" : "あけてしまった";
  $("over-scene").textContent = refused
    ? visitor.refusedText
    : `${visitor.overText} この記録は、ここで途切れている。`;
  $("clue").textContent = visitor.clue;
  $("verdict").textContent = refused ? "「開ける」がただしかった。" : "「開けない」がただしかった。";
  show("screen-over");
  showStill("over-monitor", "over-stamp", visitor, true);
}

function showClear() {
  state.phase = "clear";
  document.body.classList.add("clear");
  document.body.classList.remove("over");
  $("clear-line").textContent = MOM.lines[0].text;
  $("clear-story").textContent = "10人、見きわめた。お母さんが、ゆいの頭をなでた。";
  const list = $("missed");
  list.replaceChildren();
  if (state.rattled.length === 0) {
    $("clear-note").textContent = "メモの6つで、ドアを守った。";
  } else {
    $("clear-note").textContent = "無事だった。";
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
  state.rattled = [];
  state.phase = "title";
  state.locked = false;
  state.clip = null;
  document.body.classList.remove("over", "clear");
  $("memo").hidden = true;
  $("howto").hidden = true;
  $("unit").classList.remove("rattle");
  $("attack").hidden = true;
  $("attack").classList.remove("run");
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

// Dev-only screenshot aid, never linked from the UI: ?debug=visitor=6&t=0.8
// freezes visitor #6 (1-based) at 80% through its decision; ?debug=attack=ghost
// plays the attack overlay for a ghost immediately. Harmless if absent.
function runDebug() {
  const params = new URLSearchParams(location.search);
  if (!params.has("debug")) return;
  const [kind, val] = (params.get("debug") || "").split("=");
  if (kind === "visitor") {
    const idx = clamp((parseInt(val, 10) || 1) - 1, 0, VISITORS.length - 1);
    const t = clamp(parseFloat(params.get("t") || "0"), 0, 1);
    state.index = idx;
    enterVisitor().then(() => {
      state.paused = true;
      state.remain = DECISION_MS * (1 - t);
      const bar = $("timer-bar");
      bar.style.transform = `scaleX(${1 - t})`;
      bar.style.background = 1 - t > 0.45 ? "#7dce78" : 1 - t > 0.2 ? "#e0b15c" : "#e07060";
      $("timer-read").textContent = String(Math.max(0, Math.ceil(state.remain / 1000)));
    });
  } else if (kind === "attack") {
    const visitor = VISITORS.find((v) => v.kind === (val === "human" ? "bad" : "ghost"));
    if (visitor) runAttack(visitor).then(() => showOver(visitor, "attack"));
  } else if (kind === "over") {
    const visitor = VISITORS.find((v) => v.id === val) || VISITORS[0];
    showOver(visitor, params.get("cause") === "refuse" ? "refuse" : "attack");
  }
}
runDebug();

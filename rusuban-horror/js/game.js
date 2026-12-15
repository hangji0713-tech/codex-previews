import { NOTE, VISITORS, MOM } from "./visitors.js";
import { drawVisitor } from "./draw.js";
import { createAudio } from "./audio.js";

const $ = (id) => document.getElementById(id);
const audio = createAudio();
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  index: 0,
  missed: [],
  phase: "title",
  locked: false,
  timer: 0,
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
  const list = document.createElement("ol");
  NOTE.items.forEach((text, index) => {
    const li = document.createElement("li");
    li.textContent = text;
    if (index === NOTE.emphasis) li.className = "em";
    list.appendChild(li);
  });
  const closing = document.createElement("p");
  closing.className = "paper-close";
  closing.textContent = NOTE.closing;
  const sign = document.createElement("p");
  sign.className = "paper-sign";
  sign.textContent = NOTE.sign;
  host.append(to, lead, list, closing, sign);
}

function showPicture(host, person) {
  host.replaceChildren();
  if (person.image) {
    const img = document.createElement("img");
    img.alt = person.imageAlt || "インターホンの映像";
    img.src = person.image;
    img.addEventListener("error", () => {
      host.innerHTML = drawVisitor(person.picture);
    }, { once: true });
    host.appendChild(img);
    return;
  }
  host.innerHTML = drawVisitor(person.picture);
}

function nightLevel(index) {
  if (index >= 6) return 2;
  if (index >= 3) return 1;
  return 0;
}

function resetMonitor() {
  $("lens").classList.remove("on", "glitch");
  $("stage").classList.remove("shake");
  $("picture").replaceChildren();
}

function enterVisitor() {
  const visitor = VISITORS[state.index];
  state.phase = "chime";
  state.locked = true;
  show("screen-play");
  document.body.classList.remove("over", "clear");
  resetMonitor();
  $("clock").textContent = visitor.time;
  $("counter").textContent = `${state.index + 1} / ${VISITORS.length}`;
  $("stamp").textContent = `CAM-1  ${visitor.stamp}`;
  $("line").textContent = "";
  $("result").hidden = true;
  $("result").textContent = "";
  $("choices").hidden = true;
  $("next-row").hidden = true;
  $("chime").hidden = false;
  const level = nightLevel(state.index);
  try {
    audio.doorbell(level);
    audio.staticBurst(level);
  } catch (err) {
    /* sound is optional */
  }
  const delay = reduce ? 0 : 780;
  window.clearTimeout(state.timer);
  state.timer = window.setTimeout(() => {
    if (state.phase !== "chime") return;
    showPicture($("picture"), visitor);
    $("lens").classList.add("on");
    if (state.index >= 5 && !reduce) $("lens").classList.add("glitch");
    $("chime").hidden = true;
    $("line").textContent = visitor.line;
    $("choices").hidden = false;
    state.phase = "visit";
    state.locked = false;
  }, delay);
}

function choose(action) {
  if (state.locked || state.phase !== "visit") return;
  const visitor = VISITORS[state.index];
  state.locked = true;
  const opened = action === "open";
  const fatal = opened && visitor.correct === "shut";
  $("choices").hidden = true;
  if (fatal) {
    try { audio.thud(); } catch (err) { /* ignore */ }
    if (!reduce) $("stage").classList.add("shake");
    showOver(visitor);
    return;
  }
  if (!opened && visitor.correct === "open") {
    state.missed.push({ name: visitor.missedName, text: visitor.missedText });
  }
  state.phase = "aftermath";
  $("result").textContent = opened ? visitor.openText : visitor.shutText;
  $("result").hidden = false;
  $("next-btn").textContent = state.index === VISITORS.length - 1 ? "時計を見る" : "つぎへ";
  $("next-row").hidden = false;
  state.locked = false;
}

function showOver(visitor) {
  state.phase = "over";
  document.body.classList.add("over");
  document.body.classList.remove("clear");
  showPicture($("over-picture"), visitor);
  $("over-stamp").textContent = `CAM-1  ${visitor.stamp}`;
  $("over-scene").textContent = visitor.overText;
  $("clue").textContent = visitor.clue;
  show("screen-over");
}

function showClear() {
  state.phase = "clear";
  document.body.classList.add("clear");
  document.body.classList.remove("over");
  showPicture($("clear-picture"), MOM);
  $("clear-stamp").textContent = `CAM-1  ${MOM.stamp}`;
  $("clear-line").textContent = MOM.line;
  $("clear-story").textContent = "ドアが開いた。買い物袋と、床にはっきりした影。お母さんは、ゆいの頭をなでた。";
  const list = $("missed");
  list.replaceChildren();
  if (state.missed.length === 0) {
    $("clear-note").textContent = "メモのとおりに、ドアを守った。";
    list.hidden = true;
  } else {
    $("clear-note").textContent = "無事だった。ただ、玄関の外に、置きっぱなしのものがある。";
    state.missed.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.name}…${item.text}`;
      list.appendChild(li);
    });
    list.hidden = false;
  }
  show("screen-clear");
}

function advance() {
  if (state.phase !== "aftermath") return;
  state.phase = "transition";
  if (state.index >= VISITORS.length - 1) {
    try { audio.keyTurn(); } catch (err) { /* ignore */ }
    showClear();
    return;
  }
  state.index += 1;
  enterVisitor();
}

function resetGame() {
  window.clearTimeout(state.timer);
  state.index = 0;
  state.missed = [];
  state.phase = "title";
  state.locked = false;
  document.body.classList.remove("over", "clear");
  $("memo").hidden = true;
  $("howto").hidden = true;
  show("screen-title");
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
$("howto-close").addEventListener("click", () => {
  $("howto").hidden = true;
});
$("howto").addEventListener("click", (event) => {
  if (event.target === $("howto")) $("howto").hidden = true;
});
$("begin").addEventListener("click", () => {
  try { audio.resume(); } catch (err) { /* ignore */ }
  state.index = 0;
  state.missed = [];
  enterVisitor();
});
$("open-btn").addEventListener("click", () => choose("open"));
$("shut-btn").addEventListener("click", () => choose("shut"));
$("next-btn").addEventListener("click", advance);
$("memo-btn").addEventListener("click", () => {
  $("memo").hidden = false;
});
$("memo-close").addEventListener("click", () => {
  $("memo").hidden = true;
});
$("memo").addEventListener("click", (event) => {
  if (event.target === $("memo")) $("memo").hidden = true;
});
$("mute").addEventListener("click", toggleMute);
$("over-restart").addEventListener("click", resetGame);
$("clear-restart").addEventListener("click", resetGame);

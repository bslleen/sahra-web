const { EXAMS, sortExams, progress, createTimer } = Sahra;
const $ = (id) => document.getElementById(id);
const timer = createTimer(() => Date.now());
// Reading window.localStorage can itself throw when storage is blocked.
let storage;
try { storage = window.localStorage; } catch { storage = { getItem: () => null, setItem() { throw new Error("blocked"); } }; }
let sessions = Store.load(storage);
let minutes = 25;
let selected = sortExams(EXAMS, new Date())[0].name;
let shownDay = "";
const cards = {};

function buildCards() {
  $("exams").replaceChildren(...sortExams(EXAMS, new Date()).map((e) => {
    const card = document.createElement("button");
    card.className = "exam" + (e.days < 0 ? " past" : "");
    card.style.setProperty("--c", e.color);
    const left = e.days < 0 ? "done" : e.days === 0 ? "today" : e.days + (e.days === 1 ? " day" : " days");
    card.innerHTML = `<div class="row"><span class="name">${e.name}</span><span class="days">${left}</span></div>
      <div class="bar"><i></i></div><div class="hours"></div>`;
    card.onclick = () => { selected = e.name; render(); };
    cards[e.name] = card;
    return card;
  }));
}

function credit(session) {
  if (!session || !(session.ms > 0)) return;
  const record = { exam: session.exam, ms: session.ms, end: Date.now() };
  const saved = Store.add(storage, record);
  sessions = saved || [...sessions, record];
  $("warning").hidden = saved !== null;
  renderWeek();
}

function renderWeek() {
  const week = Store.lastWeek(sessions, new Date());
  const sum = (day) => Object.values(day.totals).reduce((a, b) => a + b, 0);
  const top = Math.max(3600000, ...week.map(sum)); // full height is at least 1 h
  $("week").replaceChildren(...week.map((day) => {
    const el = document.createElement("div");
    const column = document.createElement("div");
    column.className = "column";
    for (const e of EXAMS) {
      if (!day.totals[e.name]) continue;
      const part = document.createElement("i");
      part.style.height = (day.totals[e.name] / top) * 100 + "%";
      part.style.background = e.color;
      part.title = `${e.name}: ${Math.round(day.totals[e.name] / 60000)} min`;
      column.append(part);
    }
    const label = day.date.toLocaleDateString("en-GB", { weekday: "short" });
    el.append(column, `${label} · ${(sum(day) / 3600000).toFixed(1)} h`);
    return el;
  }));
}

function render() {
  credit(timer.tick());
  const today = formatToday(new Date());
  if (today !== shownDay) { shownDay = today; $("today").textContent = today; buildCards(); renderWeek(); }

  const idle = timer.status === "idle";
  const active = idle ? selected : timer.exam;
  const studied = Store.totals(sessions);
  for (const e of EXAMS) {
    const ms = (studied[e.name] || 0) + (!idle && timer.exam === e.name ? timer.elapsed() : 0);
    const card = cards[e.name];
    card.classList.toggle("selected", e.name === active);
    card.disabled = !idle;
    card.querySelector("i").style.width = progress(ms, e.goalHours) * 100 + "%";
    card.querySelector(".hours").textContent = `${(ms / 3600000).toFixed(1)} h of ${e.goalHours} h`;
  }

  const seconds = Math.ceil(timer.remaining(minutes) / 1000);
  $("time").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  $("subject").textContent = active;
  $("arc").style.strokeDashoffset = 100 - timer.fraction() * 100;
  $("arc").style.opacity = idle ? 0 : 1;
  $("start").textContent = timer.status === "paused" ? "Resume" : "Start";
  $("start").disabled = timer.status === "running";
  $("pause").disabled = timer.status !== "running";
  $("stop").disabled = idle;
  for (const b of $("lengths").children) {
    b.classList.toggle("on", Number(b.dataset.min) === minutes);
    b.disabled = !idle;
  }
}

$("start").onclick = () => { timer.start(selected, minutes); render(); };
$("pause").onclick = () => { timer.pause(); render(); };
$("stop").onclick = () => { credit(timer.stop()); render(); };
for (const b of $("lengths").children) b.onclick = () => { minutes = Number(b.dataset.min); render(); };
// Closing or reloading the tab saves the time studied so far.
addEventListener("pagehide", () => credit(timer.stop()));
// Show sessions saved by another tab.
addEventListener("storage", () => { sessions = Store.load(storage); renderWeek(); render(); });
render();
setInterval(render, 250);

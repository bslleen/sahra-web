const { EXAMS, sortExams, progress, createTimer } = Sahra;
const $ = (id) => document.getElementById(id);
const timer = createTimer(() => Date.now());
const studied = {}; // exam name -> ms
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
  if (session) studied[session.exam] = (studied[session.exam] || 0) + session.ms;
}

function render() {
  credit(timer.tick());
  const today = formatToday(new Date());
  if (today !== shownDay) { shownDay = today; $("today").textContent = today; buildCards(); }

  const idle = timer.status === "idle";
  const active = idle ? selected : timer.exam;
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
render();
setInterval(render, 250);

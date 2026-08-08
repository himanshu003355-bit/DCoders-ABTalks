/* =========================================================
   ABTalks redesign — shared logic
   No backend: everything runs off mock data below. Pages
   pull only the pieces they need.

   Demo tip: append a query param to preview edge cases —
     dashboard.html?state=new      -> first day, no streak yet
     dashboard.html?state=missed   -> streak with a missed night
     dashboard.html?state=empty    -> empty profile, no achievements
   ========================================================= */

const TOTAL_DAYS = 60;

/** Base mock student — a normal, healthy-streak state. */
const BASE_STUDENT = {
  name: "Himanshu",
  track: "DSA Track",
  streak: 11,
  shieldsAvailable: 2,
  shieldsUsed: [],       // day numbers auto-covered by a streak shield
  missedDays: [],        // day numbers missed with no shield applied
  completedDays: [1,2,3,4,5,6,7,8,9,10,11],
  currentDay: 12,
  achievements: [
    { label: "7-night streak", kind: "default" },
    { label: "First push", kind: "default" },
    { label: "Top 15% this week", kind: "rank" }
  ]
};

/** Edge-case overrides, selected via ?state= in the URL. */
const STATE_OVERRIDES = {
  new: {
    streak: 0,
    shieldsAvailable: 1,
    shieldsUsed: [],
    missedDays: [],
    completedDays: [],
    currentDay: 1,
    achievements: []
  },
  missed: {
    streak: 4,
    shieldsAvailable: 1,
    shieldsUsed: [5],
    missedDays: [8],
    completedDays: [1,2,3,4,6,7,9,10,11],
    currentDay: 12,
    achievements: [
      { label: "First push", kind: "default" }
    ]
  },
  empty: {
    achievements: []
  }
};

function getStudent() {
  const params = new URLSearchParams(window.location.search);
  const state = params.get("state");
  const overrides = STATE_OVERRIDES[state] || {};
  return { ...BASE_STUDENT, ...overrides };
}

/** Day-12 task content — used on the Challenge Day screen. */
const TODAY_TASK = {
  day: 12,
  track: "DSA Track",
  title: "Merge Intervals",
  difficulty: "Medium",
  estMinutes: 45,
  description:
    "Given a list of intervals, merge every pair that overlaps. Push your solution, note your approach in the README, and share what tripped you up.",
  requirements: [
    "Working solution in your language of choice",
    "A short README explaining your approach",
    "At least one test case, including an edge case"
  ]
};

/* ---------------------------------------------------------
   Greeting — tuned to when students actually show up
--------------------------------------------------------- */
function timeGreeting() {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

/* ---------------------------------------------------------
   Night Trail renderer
   Builds `total` nodes; state per day derives from the
   student record so first-day, missed-day and shielded-day
   cases all fall out of the same function.
--------------------------------------------------------- */
function nodeState(day, student) {
  if (student.shieldsUsed.includes(day)) return "shielded";
  if (student.missedDays.includes(day)) return "missed";
  if (student.completedDays.includes(day)) return "done";
  if (day === student.currentDay) return "today";
  return "upcoming";
}

function renderTrail(el, student, { total = TOTAL_DAYS } = {}) {
  const frag = document.createDocumentFragment();
  for (let day = 1; day <= total; day++) {
    const node = document.createElement("span");
    const state = nodeState(day, student);
    node.className = `trail-node is-${state}`;
    node.title = `Night ${day}${state === "today" ? " · tonight" : ""}`;
    frag.appendChild(node);
  }
  el.innerHTML = "";
  el.appendChild(frag);
}

/** Condensed, non-interactive trail for the landing-page hero. */
function renderHeroTrail(el) {
  const demo = {
    completedDays: [1,2,3,4,5,6,7],
    missedDays: [],
    shieldsUsed: [8],
    currentDay: 9,
    total: 24
  };
  const frag = document.createDocumentFragment();
  for (let day = 1; day <= demo.total; day++) {
    const node = document.createElement("span");
    let state = "upcoming";
    if (demo.shieldsUsed.includes(day)) state = "shielded";
    else if (demo.completedDays.includes(day)) state = "done";
    else if (day === demo.currentDay) state = "today";
    node.className = `trail-node is-${state}`;
    frag.appendChild(node);
  }
  el.innerHTML = "";
  el.appendChild(frag);
}

/* ---------------------------------------------------------
   Dashboard page
--------------------------------------------------------- */
function initDashboard() {
  const student = getStudent();

  document.querySelectorAll("[data-greeting]").forEach(elm => {
    elm.textContent = `${timeGreeting()}, ${student.name}`;
  });
  document.querySelectorAll("[data-streak]").forEach(elm => {
    elm.textContent = student.streak;
  });
  document.querySelectorAll("[data-shields]").forEach(elm => {
    elm.textContent = student.shieldsAvailable;
  });

  const trailEl = document.querySelector("[data-trail]");
  if (trailEl) renderTrail(trailEl, student);

  // Scroll the trail so "today" is in view rather than day 1.
  if (trailEl) {
    const todayEl = trailEl.querySelector(".is-today");
    if (todayEl) {
      requestAnimationFrame(() => {
        trailEl.parentElement.scrollLeft = Math.max(0, todayEl.offsetLeft - 120);
      });
    }
  }

  const completedCount = student.completedDays.length + student.shieldsUsed.length;
  const pct = Math.round((completedCount / TOTAL_DAYS) * 100);
  document.querySelectorAll("[data-completion-frac]").forEach(elm => {
    elm.textContent = `${completedCount}/${TOTAL_DAYS} nights`;
  });
  document.querySelectorAll("[data-completion-pct]").forEach(elm => {
    elm.textContent = `${pct}%`;
  });
  const ringFg = document.querySelector("[data-ring-fg]");
  if (ringFg) {
    const circumference = 2 * Math.PI * 32; // r=32
    const offset = circumference * (1 - pct / 100);
    ringFg.style.strokeDasharray = `${circumference}`;
    ringFg.style.strokeDashoffset = `${offset}`;
  }

  // Today card — falls back to a "start here" framing on day 1.
  const todayTitle = document.querySelector("[data-today-title]");
  const todayLabel = document.querySelector("[data-today-label]");
  if (student.currentDay === 1 && student.streak === 0) {
    if (todayLabel) todayLabel.textContent = "Night 1 · welcome";
    if (todayTitle) todayTitle.textContent = "Start your first night";
  }

  // Achievements / empty profile
  const badgesEl = document.querySelector("[data-badges]");
  const emptyEl = document.querySelector("[data-badges-empty]");
  if (badgesEl && emptyEl) {
    if (student.achievements.length === 0) {
      badgesEl.classList.add("hidden");
      emptyEl.classList.remove("hidden");
    } else {
      emptyEl.classList.add("hidden");
      badgesEl.classList.remove("hidden");
      badgesEl.innerHTML = student.achievements
        .map(a => `<li class="badge${a.kind === "rank" ? " rank" : ""}">${a.label}</li>`)
        .join("");
    }
  }

  // Contextual banner: missed night covered by a shield, or none left.
  const bannerEl = document.querySelector("[data-banner]");
  if (bannerEl) {
    if (student.streak === 0 && student.completedDays.length === 0) {
      bannerEl.classList.remove("hidden");
      bannerEl.classList.add("info");
      bannerEl.querySelector("p").textContent =
        "Your streak starts the moment you submit tonight's proof of work.";
    } else if (student.missedDays.length > 0) {
      bannerEl.classList.remove("hidden");
      bannerEl.classList.add("warn");
      bannerEl.querySelector("p").textContent =
        `Night ${student.missedDays[student.missedDays.length - 1]} was missed and broke the shield-free run. ${student.shieldsAvailable} Streak Shield${student.shieldsAvailable === 1 ? "" : "s"} left to protect the next one.`;
    } else if (student.shieldsUsed.length > 0) {
      bannerEl.classList.remove("hidden");
      bannerEl.classList.add("shield");
      bannerEl.querySelector("p").textContent =
        `A Streak Shield auto-covered night ${student.shieldsUsed[student.shieldsUsed.length - 1]} — your streak stayed alive.`;
    } else {
      bannerEl.classList.add("hidden");
    }
  }
}

/* ---------------------------------------------------------
   Challenge Day page
--------------------------------------------------------- */
function initChallengeDay() {
  const student = getStudent();
  const task = TODAY_TASK;

  document.querySelectorAll("[data-day-num]").forEach(elm => {
    elm.textContent = task.day;
  });
  document.querySelectorAll("[data-task-title]").forEach(elm => {
    elm.textContent = task.title;
  });

  const shieldBanner = document.querySelector("[data-shield-banner]");
  if (shieldBanner) {
    if (student.shieldsAvailable > 0) {
      shieldBanner.querySelector("p").textContent =
        `Miss tonight and a Streak Shield covers it automatically — ${student.shieldsAvailable} left.`;
      shieldBanner.classList.add("shield");
    } else {
      shieldBanner.querySelector("p").textContent =
        "No Streak Shields left — a missed night tonight will break the streak.";
      shieldBanner.classList.add("warn");
    }
  }

  const form = document.querySelector("[data-submit-form]");
  const taskView = document.querySelector("[data-task-view]");
  const confirmView = document.querySelector("[data-confirm-view]");

  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const githubField = document.querySelector("[data-github-field]");
    const linkedinField = document.querySelector("[data-linkedin-field]");
    const githubInput = githubField.querySelector("input");
    const linkedinInput = linkedinField.querySelector("input");

    const urlPattern = /^https?:\/\/.+/i;
    let valid = true;

    if (!urlPattern.test(githubInput.value.trim())) {
      githubField.classList.add("has-error");
      valid = false;
    } else {
      githubField.classList.remove("has-error");
    }

    if (!urlPattern.test(linkedinInput.value.trim())) {
      linkedinField.classList.add("has-error");
      valid = false;
    } else {
      linkedinField.classList.remove("has-error");
    }

    if (!valid) return;

    taskView.classList.add("hidden");
    confirmView.classList.remove("hidden");
    const streakNumEl = confirmView.querySelector("[data-new-streak]");
    if (streakNumEl) streakNumEl.textContent = student.streak + 1;
  });
}

/* ---------------------------------------------------------
   Boot
--------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const heroTrail = document.querySelector("[data-hero-trail]");
  if (heroTrail) renderHeroTrail(heroTrail);

  if (document.body.dataset.page === "dashboard") initDashboard();
  if (document.body.dataset.page === "day") initChallengeDay();
});
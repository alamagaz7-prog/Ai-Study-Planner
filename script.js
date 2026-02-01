// ---------- AUTH + APP LOGIC ----------

// storage keys
const STORAGE_PLAN = "asp_plan_items";
const STORAGE_META = "asp_plan_meta";
const STORAGE_THEME = "asp_theme";
const STORAGE_USERS = "asp_users";
const STORAGE_LOGGED_USER = "asp_logged_in_user";

// auth DOM
const authScreen = document.getElementById("authScreen");
const appRoot = document.getElementById("appRoot");
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginUsername = document.getElementById("loginUsername");
const loginPassword = document.getElementById("loginPassword");
const signupUsername = document.getElementById("signupUsername");
const signupPassword = document.getElementById("signupPassword");
const loginMsg = document.getElementById("loginMsg");
const signupMsg = document.getElementById("signupMsg");
const logoutBtn = document.getElementById("logoutBtn");

// app DOM
const subjectInput = document.getElementById("subject");
const difficultySelect = document.getElementById("difficulty");
const chaptersInput = document.getElementById("chapters");
const generateBtn = document.getElementById("generateBtn");
const planListEl = document.getElementById("planList");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const messageEl = document.getElementById("message");
const clearAllBtn = document.getElementById("clearAllBtn");
const themeToggleBtn = document.getElementById("themeToggle");

// summary
const summaryDays = document.getElementById("summaryDays");
const summaryTasks = document.getElementById("summaryTasks");
const summaryMinutes = document.getElementById("summaryMinutes");

// focus controls
const focusDaySelect = document.getElementById("focusDay");
const clearFocusBtn = document.getElementById("clearFocus");

// Timer
const timeDisplay = document.getElementById("timeDisplay");
const startTimerBtn = document.getElementById("startTimer");
const pauseTimerBtn = document.getElementById("pauseTimer");
const resetTimerBtn = document.getElementById("resetTimer");
const sessionLengthSelect = document.getElementById("sessionLength");

// state
let planItems = [];
let timerSeconds = 25 * 60;
let timerInterval = null;

// ---------- UTIL ----------

function showMessage(msg, isError = true) {
  messageEl.style.color = isError ? "#ef4444" : "#16a34a";
  messageEl.textContent = msg;
  if (msg) setTimeout(() => (messageEl.textContent = ""), 2500);
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_USERS) || "[]");
  } catch {
    return [];
  }
}
function saveUsers(users) {
  localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
}

// ---------- THEME ----------

function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeToggleBtn.textContent = "Light mode";
  } else {
    document.body.classList.remove("dark");
    themeToggleBtn.textContent = "Dark mode";
  }
}
function loadTheme() {
  const theme = localStorage.getItem(STORAGE_THEME) || "light";
  applyTheme(theme);
}

// ---------- STORAGE (PLAN) ----------

function saveToStorage() {
  localStorage.setItem(STORAGE_PLAN, JSON.stringify(planItems));
  const meta = {
    subject: subjectInput.value,
    difficulty: difficultySelect.value,
    chapters: chaptersInput.value,
  };
  localStorage.setItem(STORAGE_META, JSON.stringify(meta));
}

function loadFromStorage() {
  const storedPlan = localStorage.getItem(STORAGE_PLAN);
  if (storedPlan) planItems = JSON.parse(storedPlan);

  const meta = localStorage.getItem(STORAGE_META);
  if (meta) {
    const { subject, difficulty, chapters } = JSON.parse(meta);
    if (subject) subjectInput.value = subject;
    if (difficulty) difficultySelect.value = difficulty;
    if (chapters) chaptersInput.value = chapters;
  }
  renderPlan();
}

// ---------- PLAN GENERATION ----------

function tipsForDifficulty(diff) {
  if (diff === "Easy") {
    return "Revise notes and solve 5–10 questions.";
  }
  if (diff === "Medium") {
    return "Focus on concepts, make short notes and solve previous year questions.";
  }
  return "Understand theory slowly, do examples, and recap at the end of the day.";
}

function generatePlan() {
  const subject = subjectInput.value.trim();
  const difficulty = difficultySelect.value;
  const chapters = parseInt(chaptersInput.value || "0", 10);

  if (!subject || !chapters || chapters <= 0) {
    showMessage("Please enter a valid subject and total chapters.");
    return;
  }

  let days;
  if (difficulty === "Easy") days = Math.ceil(chapters / 2);
  else if (difficulty === "Medium") days = Math.ceil(chapters / 1.5);
  else days = chapters;

  planItems = [];
  let chapter = 1;

  for (let d = 1; d <= days; d++) {
    if (chapter > chapters) break;

    let next = chapter;
    if (difficulty === "Easy") next = Math.min(chapter + 1, chapters);
    else if (difficulty === "Medium") next = Math.min(chapter + 1, chapters);
    else next = chapter;

    const labelBase =
      next === chapter
        ? `Study chapter ${chapter}`
        : `Study chapters ${chapter}–${next}`;

    const tip = tipsForDifficulty(difficulty);

    planItems.push({
      id: `${Date.now()}-${d}`,
      day: d,
      label: `${labelBase}. ${tip}`,
      done: false,
    });

    chapter = next + 1;
  }

  saveToStorage();
  renderPlan();
  showMessage("New plan generated and saved locally ✔", false);
}

// ---------- RENDER & SUMMARY ----------

function updateProgress() {
  if (!planItems.length) {
    progressFill.style.width = "0%";
    progressText.textContent = "0% • 0 / 0 tasks";
    return;
  }

  const total = planItems.length;
  const completed = planItems.filter((p) => p.done).length;
  const percent = Math.round((completed / total) * 100);

  progressFill.style.width = `${percent}%`;
  progressText.textContent = `${percent}% • ${completed} / ${total} tasks`;
}

function updateSummary() {
  if (!planItems.length) {
    summaryDays.textContent = "0";
    summaryTasks.textContent = "0";
    summaryMinutes.textContent = "0 min";
    return;
  }

  const daysSet = new Set(planItems.map((p) => p.day));
  const days = daysSet.size;
  const tasks = planItems.length;

  let perTask;
  const diff = difficultySelect.value;
  if (diff === "Easy") perTask = 25;
  else if (diff === "Medium") perTask = 35;
  else perTask = 45;

  const minutes = tasks * perTask;
  const hours = Math.round((minutes / 60) * 10) / 10;

  summaryDays.textContent = String(days);
  summaryTasks.textContent = String(tasks);
  summaryMinutes.textContent = `${minutes} min (~${hours} hr)`;
}

function populateFocusOptions() {
  const current = parseInt(focusDaySelect.value || "0", 10) || 0;
  focusDaySelect.innerHTML = "";
  if (!planItems.length) return;

  const daysSet = new Set(planItems.map((p) => p.day));
  const days = Array.from(daysSet).sort((a, b) => a - b);

  const ph = document.createElement("option");
  ph.value = "0";
  ph.textContent = "All days";
  focusDaySelect.appendChild(ph);

  days.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = String(d);
    opt.textContent = `Day ${d}`;
    focusDaySelect.appendChild(opt);
  });

  const exists = days.includes(current);
  focusDaySelect.value = exists ? String(current) : "0";
}

function renderPlan() {
  planListEl.innerHTML = "";

  if (!planItems.length) {
    planListEl.innerHTML =
      '<p style="font-size:13px;color:#6b7280;">No plan yet. Enter details and click <b>Generate Study Plan</b>.</p>';
    updateProgress();
    updateSummary();
    populateFocusOptions();
    return;
  }

  const sorted = planItems.slice().sort((a, b) => a.day - b.day);
  const focusDay = parseInt(focusDaySelect.value || "0", 10) || null;

  sorted.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "plan-item" + (item.done ? " completed" : "");
    if (focusDay && item.day !== focusDay) row.className += " faded";

    row.innerHTML = `
      <input type="checkbox" data-idx="${index}" ${item.done ? "checked" : ""}/>
      <div>
        <div><b>Day ${item.day}</b></div>
        <div>${item.label}</div>
      </div>
    `;
    planListEl.appendChild(row);
  });

  planListEl.querySelectorAll('input[type="checkbox"]').forEach((cb) =>
    cb.addEventListener("change", (e) => {
      const idx = parseInt(e.target.getAttribute("data-idx"), 10);
      const sorted = planItems.slice().sort((a, b) => a.day - b.day);
      const targetItem = sorted[idx];
      const realIndex = planItems.findIndex((p) => p.id === targetItem.id);
      planItems[realIndex].done = e.target.checked;
      saveToStorage();
      renderPlan();
    })
  );

  updateProgress();
  updateSummary();
  populateFocusOptions();
}

// ---------- CLEAR DATA ----------

function clearAll() {
  if (!confirm("Clear saved plan and progress?")) return;
  planItems = [];
  localStorage.removeItem(STORAGE_PLAN);
  localStorage.removeItem(STORAGE_META);
  subjectInput.value = "";
  chaptersInput.value = "";
  difficultySelect.value = "Easy";
  focusDaySelect.innerHTML = "";
  renderPlan();
  showMessage("All saved data cleared.", false);
}

// ---------- TIMER ----------

function setTimerSecondsFromSelect() {
  const mins = parseInt(sessionLengthSelect.value || "25", 10);
  timerSeconds = mins * 60;
}

function updateTimerDisplay() {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const s = String(timerSeconds % 60).padStart(2, "0");
  timeDisplay.textContent = `${m}:${s}`;
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      alert("Session complete! Take a short break 🙂");
      setTimerSecondsFromSelect();
      updateTimerDisplay();
      return;
    }
    timerSeconds--;
    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer() {
  pauseTimer();
  setTimerSecondsFromSelect();
  updateTimerDisplay();
}

// ---------- AUTH HANDLERS ----------

tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabSignup.classList.remove("active");
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
});

tabSignup.addEventListener("click", () => {
  tabSignup.classList.add("active");
  tabLogin.classList.remove("active");
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
});

// sign up
signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  signupMsg.textContent = "";
  const u = signupUsername.value.trim();
  const p = signupPassword.value.trim();

  if (!u || !p || p.length < 4) {
    signupMsg.style.color = "#ef4444";
    signupMsg.textContent = "Username + password (min 4 chars) required.";
    return;
  }

  const users = getUsers();
  if (users.find((x) => x.username === u)) {
    signupMsg.style.color = "#ef4444";
    signupMsg.textContent = "Username already exists. Try another.";
    return;
  }

  users.push({ username: u, password: p });
  saveUsers(users);

  signupMsg.style.color = "#16a34a";
  signupMsg.textContent = "Account created! You can sign in now.";
  signupPassword.value = "";

  // switch to login tab
  tabLogin.click();
  loginUsername.value = u;
});

// sign in
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  loginMsg.textContent = "";

  const u = loginUsername.value.trim();
  const p = loginPassword.value.trim();

  const users = getUsers();
  const found = users.find((x) => x.username === u && x.password === p);

  if (!found) {
    loginMsg.style.color = "#ef4444";
    loginMsg.textContent = "Invalid username or password.";
    return;
  }

  localStorage.setItem(STORAGE_LOGGED_USER, u);
  startAppForLoggedUser();
});

// logout
logoutBtn.addEventListener("click", () => {
  if (!confirm("Logout from AI Study Planner?")) return;
  localStorage.removeItem(STORAGE_LOGGED_USER);
  location.reload();
});

// ---------- INIT APP AFTER LOGIN ----------

function initApp() {
  setTimerSecondsFromSelect();
  updateTimerDisplay();
  loadTheme();
  loadFromStorage();

  generateBtn.addEventListener("click", generatePlan);
  clearAllBtn.addEventListener("click", clearAll);

  sessionLengthSelect.addEventListener("change", () => {
    const wasRunning = !!timerInterval;
    resetTimer();
    if (wasRunning) startTimer();
  });

  startTimerBtn.addEventListener("click", startTimer);
  pauseTimerBtn.addEventListener("click", pauseTimer);
  resetTimerBtn.addEventListener("click", resetTimer);

  focusDaySelect.addEventListener("change", () => renderPlan());
  clearFocusBtn.addEventListener("click", () => {
    focusDaySelect.value = "0";
    renderPlan();
  });

  themeToggleBtn.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark");
    const next = isDark ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(STORAGE_THEME, next);
  });
}

// decide initial screen
function startAppForLoggedUser() {
  authScreen.style.display = "none";
  appRoot.style.display = "block";
  initApp();
}

// On page load
(function () {
  const loggedUser = localStorage.getItem(STORAGE_LOGGED_USER);
  if (loggedUser) {
    startAppForLoggedUser();
  } else {
    authScreen.style.display = "flex";
    appRoot.style.display = "none";
  }
})();

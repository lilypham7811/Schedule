const STORAGE_KEY = "schedule-tracker-state-v1";

const categories = [
  { id: "health", name: "Health", color: "#6374ff" },
  { id: "learning", name: "Learning", color: "#55be82" },
  { id: "working", name: "Working", color: "#d63396" },
  { id: "entertainment", name: "Entertainment", color: "#ea7a0a" },
  { id: "admin", name: "Admin", color: "#7165e8" }
];

const presets = [
  ["Detailing Work", "working", "09:00", 60],
  ["Learn AI", "learning", "11:00", 30],
  ["Scroll Facebook", "entertainment", "14:45", 45],
  ["Doing Exercise", "health", "17:00", 45],
  ["Reading Books", "learning", "20:00", 120],
  ["Tekla API", "learning", "08:00", 60]
];

const durationOptions = [15, 30, 45, 60, 90, 120, 180, 240];
const dayMs = 24 * 60 * 60 * 1000;

let selectedDate = startOfDay(new Date());
let deferredInstallPrompt = null;

let state = loadState();

const els = {
  todayDone: document.querySelector("#todayDone"),
  todayPercent: document.querySelector("#todayPercent"),
  dayName: document.querySelector("#dayName"),
  scheduleTitle: document.querySelector("#scheduleTitle"),
  activityList: document.querySelector("#activityList"),
  activityForm: document.querySelector("#activityForm"),
  addActivity: document.querySelector("#addActivity"),
  closeForm: document.querySelector("#closeForm"),
  presetButtons: document.querySelector("#presetButtons"),
  activityTitle: document.querySelector("#activityTitle"),
  activityCategory: document.querySelector("#activityCategory"),
  activityDate: document.querySelector("#activityDate"),
  activityStart: document.querySelector("#activityStart"),
  activityDuration: document.querySelector("#activityDuration"),
  activityEnd: document.querySelector("#activityEnd"),
  activityRecurring: document.querySelector("#activityRecurring"),
  previousDay: document.querySelector("#previousDay"),
  nextDay: document.querySelector("#nextDay"),
  previousWeek: document.querySelector("#previousWeek"),
  nextWeek: document.querySelector("#nextWeek"),
  weekRange: document.querySelector("#weekRange"),
  trackedTime: document.querySelector("#trackedTime"),
  weekCompleted: document.querySelector("#weekCompleted"),
  statsTable: document.querySelector("#statsTable"),
  syncButton: document.querySelector("#syncButton"),
  syncDialog: document.querySelector("#syncDialog"),
  installButton: document.querySelector("#installButton"),
  installDialog: document.querySelector("#installDialog"),
  exportData: document.querySelector("#exportData"),
  importData: document.querySelector("#importData")
};

function loadState() {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (existing) {
    try {
      const parsed = JSON.parse(existing);
      return {
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        completions: parsed.completions && typeof parsed.completions === "object" ? parsed.completions : {}
      };
    } catch {
      return seedState();
    }
  }
  return seedState();
}

function seedState() {
  const today = dateKey(new Date());
  return {
    activities: presets.slice(0, 5).map(([title, category, start, duration], index) => ({
      id: crypto.randomUUID(),
      title,
      category,
      date: today,
      start,
      duration,
      recurring: false,
      createdAt: Date.now() + index
    })),
    completions: {}
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function startOfDay(date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date, days) {
  return new Date(startOfDay(date).getTime() + days * dayMs);
}

function dateKey(date) {
  const d = startOfDay(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDisplayDate(date) {
  const today = dateKey(new Date());
  const key = dateKey(date);
  if (key === today) return "Today";
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" }).format(date);
}

function formatDayName(date) {
  return new Intl.DateTimeFormat("en-AU", { weekday: "long" }).format(date);
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("en-AU", { month: "short", day: "numeric" }).format(date);
}

function formatTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit" }).format(date);
}

function addMinutes(time, duration) {
  const [hours, minutes] = time.split(":").map(Number);
  const total = hours * 60 + minutes + Number(duration);
  const nextHours = Math.floor(total / 60) % 24;
  const nextMinutes = total % 60;
  return `${String(nextHours).padStart(2, "0")}:${String(nextMinutes).padStart(2, "0")}`;
}

function formatMinutes(minutes) {
  if (!minutes) return "0m";
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder}m`;
  if (!remainder) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

function getCategory(id) {
  return categories.find((category) => category.id === id) || categories[0];
}

function getActivitiesForDate(date) {
  const key = dateKey(date);
  const weekday = parseDateKey(key).getDay();
  return state.activities
    .filter((activity) => {
      if (activity.date === key) return true;
      if (!activity.recurring) return false;
      return parseDateKey(activity.date) <= parseDateKey(key) && parseDateKey(activity.date).getDay() === weekday;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

function completionKey(activityId, key) {
  return `${activityId}:${key}`;
}

function isComplete(activity, key) {
  return Boolean(state.completions[completionKey(activity.id, key)]);
}

function setComplete(activity, key, complete) {
  const id = completionKey(activity.id, key);
  if (complete) {
    state.completions[id] = true;
  } else {
    delete state.completions[id];
  }
  saveState();
  render();
}

function weekStart(date) {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(d, diff);
}

function getWeekDays(date) {
  const start = weekStart(date);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

function renderHeader() {
  const todayActivities = getActivitiesForDate(new Date());
  const todayKey = dateKey(new Date());
  const done = todayActivities.filter((activity) => isComplete(activity, todayKey)).length;
  const percent = todayActivities.length ? Math.round((done / todayActivities.length) * 100) : 0;
  els.todayDone.textContent = `${done}/${todayActivities.length} Done`;
  els.todayPercent.textContent = `${percent}% complete`;
}

function renderSchedule() {
  const key = dateKey(selectedDate);
  const activities = getActivitiesForDate(selectedDate);
  els.dayName.textContent = formatDayName(selectedDate);
  els.scheduleTitle.textContent = formatDisplayDate(selectedDate);
  els.activityDate.value = key;

  if (!activities.length) {
    els.activityList.innerHTML = `<div class="empty-state">No activities scheduled for ${formatDisplayDate(selectedDate)}.</div>`;
    return;
  }

  els.activityList.innerHTML = activities.map((activity) => {
    const category = getCategory(activity.category);
    const complete = isComplete(activity, key);
    const end = addMinutes(activity.start, activity.duration);
    return `
      <article class="activity-card ${complete ? "done" : ""}" style="--category-color: ${category.color}">
        <div>
          <div class="activity-time">
            <svg viewBox="0 0 24 24"><path d="M12 7v5l3 2M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0Z" /></svg>
            ${formatTime(activity.start)} - ${formatTime(end)}
            ${activity.recurring ? `<svg viewBox="0 0 24 24"><path d="M17 1v6h-6M7 23v-6h6M20.5 9A8 8 0 0 0 6.8 4.8L3.5 8M3.5 15a8 8 0 0 0 13.7 4.2l3.3-3.2" /></svg>` : ""}
          </div>
          <div class="activity-title">${escapeHtml(activity.title)}</div>
          <span class="badge">${category.name}</span>
        </div>
        <button class="check-button ${complete ? "checked" : ""}" data-complete="${activity.id}" type="button" aria-label="Mark ${escapeHtml(activity.title)} complete">
          <svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
        </button>
        <button class="delete-button" data-delete="${activity.id}" type="button" aria-label="Delete ${escapeHtml(activity.title)}">
          <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </article>
    `;
  }).join("");

  document.querySelectorAll("[data-complete]").forEach((button) => {
    button.addEventListener("click", () => {
      const activity = state.activities.find((item) => item.id === button.dataset.complete);
      if (activity) setComplete(activity, key, !isComplete(activity, key));
    });
  });

  document.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activities = state.activities.filter((item) => item.id !== button.dataset.delete);
      Object.keys(state.completions).forEach((completion) => {
        if (completion.startsWith(`${button.dataset.delete}:`)) delete state.completions[completion];
      });
      saveState();
      render();
    });
  });
}

function renderStats() {
  const days = getWeekDays(selectedDate);
  const first = days[0];
  const last = days[6];
  els.weekRange.textContent = `${formatShortDate(first)} - ${formatShortDate(last)}`;

  const totals = { scheduled: 0, completed: 0, minutes: 0 };
  const tableRows = [];

  categories.forEach((category) => {
    const rows = [];
    const uniqueActivities = new Map();
    days.forEach((day) => {
      getActivitiesForDate(day)
        .filter((activity) => activity.category === category.id)
        .forEach((activity) => uniqueActivities.set(activity.id, activity));
    });

    uniqueActivities.forEach((activity) => {
      let rowMinutes = 0;
      const cells = days.map((day) => {
        const key = dateKey(day);
        const scheduled = getActivitiesForDate(day).some((item) => item.id === activity.id);
        if (!scheduled) return `<td class="missed-cell">-</td>`;
        totals.scheduled += 1;
        if (isComplete(activity, key)) {
          totals.completed += 1;
          totals.minutes += Number(activity.duration);
          rowMinutes += Number(activity.duration);
          return `<td class="completed-cell">${formatMinutes(activity.duration)}</td>`;
        }
        return `<td class="missed-cell">-</td>`;
      });
      rows.push(`
        <tr>
          <td><strong>${escapeHtml(activity.title)}</strong></td>
          ${cells.join("")}
          <td>${formatMinutes(rowMinutes)}</td>
        </tr>
      `);
    });

    if (rows.length) {
      const categoryMinutes = days.reduce((sum, day) => {
        const key = dateKey(day);
        return sum + getActivitiesForDate(day)
          .filter((activity) => activity.category === category.id && isComplete(activity, key))
          .reduce((total, activity) => total + Number(activity.duration), 0);
      }, 0);
      tableRows.push(`
        <tr class="category-row" style="--category-color: ${category.color}">
          <td><span class="category-label"><span class="category-dot"></span>${category.name.toUpperCase()} <span class="table-duration">${formatMinutes(categoryMinutes)}</span></span></td>
          <td colspan="8"></td>
        </tr>
        ${rows.join("")}
      `);
    }
  });

  els.trackedTime.textContent = formatMinutes(totals.minutes);
  els.weekCompleted.textContent = `${totals.completed}/${totals.scheduled}`;

  const today = dateKey(new Date());
  els.statsTable.innerHTML = `
    <thead>
      <tr>
        <th>Activity</th>
        ${days.map((day) => `
          <th class="${dateKey(day) === today ? "today-col" : ""}">
            ${new Intl.DateTimeFormat("en-AU", { weekday: "short" }).format(day)}<br>${day.getDate()}
          </th>
        `).join("")}
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows.join("") || `<tr><td colspan="9" class="missed-cell">No activities scheduled this week.</td></tr>`}
    </tbody>
  `;
}

function render() {
  renderHeader();
  renderSchedule();
  renderStats();
}

function setupForm() {
  els.activityCategory.innerHTML = categories.map((category) => `<option value="${category.id}">${category.name}</option>`).join("");
  els.activityDuration.innerHTML = durationOptions.map((minutes) => {
    const label = minutes < 60 ? `${minutes} Minutes` : `${minutes / 60} Hour${minutes === 60 ? "" : "s"} (${minutes}m)`;
    return `<option value="${minutes}">${label}</option>`;
  }).join("");
  els.activityDuration.value = "60";
  els.activityStart.value = "08:00";
  updateEndTime();

  els.presetButtons.innerHTML = presets.map(([title, category, start, duration]) => `
    <button class="preset" type="button" data-title="${escapeHtml(title)}" data-category="${category}" data-start="${start}" data-duration="${duration}">${escapeHtml(title)}</button>
  `).join("");

  document.querySelectorAll(".preset").forEach((button) => {
    button.addEventListener("click", () => {
      els.activityTitle.value = button.dataset.title;
      els.activityCategory.value = button.dataset.category;
      els.activityStart.value = button.dataset.start;
      els.activityDuration.value = button.dataset.duration;
      updateEndTime();
    });
  });
}

function updateEndTime() {
  if (els.activityStart.value && els.activityDuration.value) {
    els.activityEnd.value = formatTime(addMinutes(els.activityStart.value, els.activityDuration.value));
  }
}

function addActivity(event) {
  event.preventDefault();
  const activity = {
    id: crypto.randomUUID(),
    title: els.activityTitle.value.trim(),
    category: els.activityCategory.value,
    date: els.activityDate.value,
    start: els.activityStart.value,
    duration: Number(els.activityDuration.value),
    recurring: els.activityRecurring.checked,
    createdAt: Date.now()
  };
  state.activities.push(activity);
  saveState();
  els.activityForm.reset();
  els.activityDate.value = dateKey(selectedDate);
  els.activityStart.value = "08:00";
  els.activityDuration.value = "60";
  updateEndTime();
  render();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function exportBackup() {
  const backup = {
    app: "ScheduleTracker",
    version: 1,
    exportedAt: new Date().toISOString(),
    state
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `schedule-tracker-backup-${dateKey(new Date())}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function importBackup(file) {
  const text = await file.text();
  const backup = JSON.parse(text);
  const nextState = backup.state || backup;
  if (!Array.isArray(nextState.activities) || typeof nextState.completions !== "object") {
    throw new Error("Invalid backup file");
  }
  state = {
    activities: nextState.activities,
    completions: nextState.completions
  };
  saveState();
  render();
}

function setupEvents() {
  els.addActivity.addEventListener("click", () => {
    els.activityForm.classList.remove("hidden");
    els.activityTitle.focus();
  });
  els.closeForm.addEventListener("click", () => els.activityForm.classList.add("hidden"));
  els.activityForm.addEventListener("submit", addActivity);
  els.activityStart.addEventListener("input", updateEndTime);
  els.activityDuration.addEventListener("change", updateEndTime);
  els.previousDay.addEventListener("click", () => {
    selectedDate = addDays(selectedDate, -1);
    render();
  });
  els.nextDay.addEventListener("click", () => {
    selectedDate = addDays(selectedDate, 1);
    render();
  });
  els.previousWeek.addEventListener("click", () => {
    selectedDate = addDays(selectedDate, -7);
    render();
  });
  els.nextWeek.addEventListener("click", () => {
    selectedDate = addDays(selectedDate, 7);
    render();
  });
  els.syncButton.addEventListener("click", () => els.syncDialog.showModal());
  els.installButton.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
    } else {
      els.installDialog.showModal();
    }
  });
  els.exportData.addEventListener("click", exportBackup);
  els.importData.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      await importBackup(file);
      els.syncDialog.close();
    } catch (error) {
      alert(error.message);
    } finally {
      event.target.value = "";
    }
  });
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab-button").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
      document.querySelectorAll("[data-panel]").forEach((panel) => {
        panel.classList.toggle("active-mobile", panel.dataset.panel === button.dataset.view);
      });
    });
  });
}

function setupPwa() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

setupForm();
setupEvents();
setupPwa();
document.querySelector('[data-panel="schedule"]').classList.add("active-mobile");
render();

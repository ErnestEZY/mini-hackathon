let announcements = [];
let exams = [];
let dailyAlerts = [];
let activeTab = "announcements";
let categoryFilter = "";
let dailyFilter = "";

const statsLabelEl = document.getElementById("stats-label");
const bulletinTabsEl = document.getElementById("bulletin-tabs");
const announcementListEl = document.getElementById("announcement-list");
const announcementEmptyEl = document.getElementById("announcement-empty");
const announcementFilterEl = document.getElementById("announcement-filter");
const markAllReadBtn = document.getElementById("mark-all-read");
const examSummaryEl = document.getElementById("exam-summary");
const examListEl = document.getElementById("exam-list");
const examEmptyEl = document.getElementById("exam-empty");
const dailyListEl = document.getElementById("daily-list");
const dailyEmptyEl = document.getElementById("daily-empty");
const dailyFilterEl = document.getElementById("daily-filter");
const markDailyReadBtn = document.getElementById("mark-daily-read");

const CATEGORY_LABELS = { exam: "Exam", academic: "Academic", general: "General" };
const CATEGORY_BADGE = { exam: "badge--assignment", academic: "badge--class", general: "badge--subject" };

const DAILY_TYPES = {
  deadline: { label: "Due date", icon: "📅", badge: "badge--assignment" },
  submission: { label: "Submission", icon: "📤", badge: "badge--assignment" },
  club: { label: "Club", icon: "🎉", badge: "badge--club" },
  squad: { label: "Squad", icon: "👥", badge: "badge--squad" },
  study: { label: "Study", icon: "📖", badge: "badge--study" },
  grade: { label: "Grade", icon: "📊", badge: "badge--class" },
  social: { label: "Social", icon: "☕", badge: "badge--social" },
};

function formatExamDate(iso) {
  const date = parseISODate(iso);
  return `${DAY_NAMES[(date.getDay() + 6) % 7]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".bulletin-panel").forEach((panel) => {
    panel.hidden = !panel.id.endsWith(tab);
  });
  bulletinTabsEl.querySelectorAll(".filter-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle("filter-btn--active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  render();
}

function getFilteredAnnouncements() {
  if (!categoryFilter) return announcements;
  return announcements.filter((a) => a.category === categoryFilter);
}

function getFilteredDaily() {
  if (!dailyFilter) return dailyAlerts;
  return dailyAlerts.filter((n) => n.type === dailyFilter);
}

function renderStats() {
  const uniUnread = announcements.filter((a) => !a.read).length;
  const dailyUnread = dailyAlerts.filter((n) => !n.read).length;
  const upcomingExams = exams.filter((e) => parseISODate(e.examDate) >= new Date()).length;
  if (statsLabelEl) {
    statsLabelEl.textContent = `${announcements.length} uni · ${dailyAlerts.length} daily · ${uniUnread + dailyUnread} unread · ${upcomingExams} exam${upcomingExams === 1 ? "" : "s"}`;
  }
}

function renderAnnouncements() {
  const filtered = getFilteredAnnouncements()
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishedAt) - new Date(a.publishedAt));

  if (filtered.length === 0) {
    announcementListEl.innerHTML = "";
    announcementEmptyEl.hidden = false;
    return;
  }

  announcementEmptyEl.hidden = true;
  announcementListEl.innerHTML = filtered.map((item) => {
    const cat = CATEGORY_LABELS[item.category] || "General";
    const badgeClass = CATEGORY_BADGE[item.category] || "badge--subject";
    return `
      <article class="bulletin-card card${item.read ? " bulletin-card--read" : " bulletin-card--unread"}${item.pinned ? " bulletin-card--pinned" : ""}" data-id="${item.id}">
        ${item.pinned ? `<span class="bulletin-card__pin" aria-hidden="true">📌</span>` : ""}
        <div class="bulletin-card__body">
          <h3 class="bulletin-card__title">${escapeHtml(item.title)}</h3>
          <p class="bulletin-card__text">${escapeHtml(item.body)}</p>
          <div class="item__meta">
            <span class="badge ${badgeClass}">${cat}</span>
            <time class="item__note">${formatActivityTime(item.publishedAt)}</time>
          </div>
        </div>
        <div class="bulletin-card__actions">
          ${!item.read ? `<button type="button" class="btn btn--ghost btn--sm bulletin-read-btn" data-id="${item.id}">Mark read</button>` : ""}
        </div>
      </article>
    `;
  }).join("");
}

function renderDailyAlerts() {
  const filtered = getFilteredDaily()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (filtered.length === 0) {
    dailyListEl.innerHTML = "";
    dailyEmptyEl.hidden = false;
    return;
  }

  dailyEmptyEl.hidden = true;
  dailyListEl.innerHTML = filtered.map((item) => {
    const typeInfo = DAILY_TYPES[item.type] || { label: "Alert", icon: "🔔", badge: "badge--subject" };
    return `
      <article class="bulletin-card daily-card card${item.read ? " bulletin-card--read" : " bulletin-card--unread"}" data-id="${item.id}">
        <span class="daily-card__icon" aria-hidden="true">${typeInfo.icon}</span>
        <div class="bulletin-card__body">
          <h3 class="bulletin-card__title">${escapeHtml(item.title)}</h3>
          <p class="bulletin-card__text">${escapeHtml(item.body)}</p>
          <div class="item__meta">
            <span class="badge ${typeInfo.badge}">${typeInfo.label}</span>
            <time class="item__note">${formatActivityTime(item.timestamp)}</time>
          </div>
        </div>
        <div class="bulletin-card__actions">
          ${!item.read ? `<button type="button" class="btn btn--ghost btn--sm daily-read-btn" data-id="${item.id}">Mark read</button>` : ""}
        </div>
      </article>
    `;
  }).join("");
}

function renderExams() {
  const sorted = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate) || a.startTime.localeCompare(b.startTime));

  if (sorted.length === 0) {
    examSummaryEl.innerHTML = "";
    examListEl.innerHTML = "";
    examEmptyEl.hidden = false;
    return;
  }

  examEmptyEl.hidden = true;
  const next = sorted.find((e) => parseISODate(e.examDate) >= new Date()) || sorted[0];

  examSummaryEl.innerHTML = `
    <div class="stat-card card stat-card--highlight">
      <span class="stat-card__label">Next exam</span>
      <span class="stat-card__value">${escapeHtml(next.course)}</span>
      <span class="stat-card__sub">${formatExamDate(next.examDate)} · ${formatTime(next.startTime)}</span>
    </div>
    <div class="stat-card card">
      <span class="stat-card__label">Total scheduled</span>
      <span class="stat-card__value">${sorted.length}</span>
      <span class="stat-card__sub">Released by the university</span>
    </div>
  `;

  examListEl.innerHTML = sorted.map((exam) => {
    const building = getBuilding(exam.buildingId);
    const location = [building?.name, exam.room].filter(Boolean).join(" · ");
    return `
      <article class="exam-card card">
        <div class="exam-card__main">
          <div class="exam-card__top">
            <h3 class="exam-card__course">${escapeHtml(exam.course)}</h3>
            <span class="exam-card__date">${formatExamDate(exam.examDate)}</span>
          </div>
          <p class="exam-card__title">${escapeHtml(exam.title)}</p>
          <div class="item__meta">
            <span class="badge badge--assignment">${formatTime(exam.startTime)} – ${formatTime(exam.endTime)}</span>
            ${location ? `<span class="badge badge--subject">${escapeHtml(location)}</span>` : ""}
            ${exam.seat ? `<span class="item__note">Seat ${escapeHtml(exam.seat)}</span>` : ""}
          </div>
        </div>
        ${building ? `<a href="${pageHref("campus.html")}" class="btn btn--ghost btn--sm">Map</a>` : ""}
      </article>
    `;
  }).join("");
}

function render() {
  renderStats();
  if (activeTab === "announcements") renderAnnouncements();
  if (activeTab === "exams") renderExams();
  if (activeTab === "daily") renderDailyAlerts();
}

function markAnnouncementRead(id) {
  const item = announcements.find((a) => a.id === id);
  if (!item || item.read) return;
  item.read = true;
  saveBulletin(announcements);
  render();
  announce("Announcement marked read");
}

function markDailyRead(id) {
  const item = dailyAlerts.find((n) => n.id === id);
  if (!item || item.read) return;
  item.read = true;
  saveNotifications(dailyAlerts);
  render();
  announce("Alert marked read");
}

function init() {
  announcements = getOrSeedBulletin();
  exams = getOrSeedExams();
  dailyAlerts = getOrSeedNotifications();

  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get("tab");
  if (tabParam === "daily" || tabParam === "exams" || tabParam === "announcements") {
    switchTab(tabParam);
  } else {
    render();
  }

  bulletinTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    switchTab(btn.dataset.tab);
  });

  announcementFilterEl.addEventListener("change", () => {
    categoryFilter = announcementFilterEl.value;
    renderAnnouncements();
    renderStats();
  });

  dailyFilterEl.addEventListener("change", () => {
    dailyFilter = dailyFilterEl.value;
    renderDailyAlerts();
    renderStats();
  });

  announcementListEl.addEventListener("click", (e) => {
    if (e.target.classList.contains("bulletin-read-btn")) markAnnouncementRead(e.target.dataset.id);
  });

  dailyListEl.addEventListener("click", (e) => {
    if (e.target.classList.contains("daily-read-btn")) markDailyRead(e.target.dataset.id);
  });

  markAllReadBtn.addEventListener("click", () => {
    announcements.forEach((a) => { a.read = true; });
    saveBulletin(announcements);
    render();
    announce("All announcements marked read");
  });

  markDailyReadBtn.addEventListener("click", () => {
    dailyAlerts.forEach((n) => { n.read = true; });
    saveNotifications(dailyAlerts);
    render();
    announce("All daily alerts marked read");
  });
}

init();

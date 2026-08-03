let grades = [];
let activeTab = "grades";

const statsLabelEl = document.getElementById("stats-label");
const gradeStatsEl = document.getElementById("grade-stats");
const gradeChartEl = document.getElementById("grade-chart");
const gradesListEl = document.getElementById("grades-list");
const insightsGridEl = document.getElementById("insights-grid");
const addGradeBtn = document.getElementById("add-grade-btn");
const addGradeSection = document.getElementById("add-grade-section");
const addGradeForm = document.getElementById("add-grade-form");
const activityFeedEl = document.getElementById("activity-feed");
const activityFilterEl = document.getElementById("activity-filter");
const lifeTabsEl = document.getElementById("life-tabs");

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".life-panel").forEach((panel) => {
    panel.hidden = !panel.id.endsWith(tab);
  });
  lifeTabsEl.querySelectorAll(".filter-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle("filter-btn--active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  if (tab === "grades") renderGrades();
  if (tab === "activity") renderActivity();
}

function getCourseAverages() {
  const byCourse = {};
  grades.forEach((g) => {
    if (!byCourse[g.course]) byCourse[g.course] = [];
    byCourse[g.course].push((g.score / g.maxScore) * 100);
  });
  return Object.entries(byCourse).map(([course, pcts]) => ({
    course,
    avg: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length),
    count: pcts.length,
  }));
}

function renderHeaderStats() {
  const avg = computeGradeAverage(grades);
  const cgpa = computeCGPA(getOrSeedCGPA());
  const activityCount = getOrSeedActivity().length;
  const pendingBilling = getPendingBillingCount();
  if (statsLabelEl) {
    statsLabelEl.textContent = `${avg}% avg · ${cgpa.toFixed(2)} CGPA · ${activityCount} events${pendingBilling ? ` · ${pendingBilling} bills due` : ""}`;
  }
}

function renderInsights() {
  if (!insightsGridEl) return;

  if (grades.length === 0) {
    insightsGridEl.innerHTML = `
      <p class="life-insights__empty">Add your first grade to see highlights — your transcript CGPA lives on the Transcript page.</p>
    `;
    return;
  }

  const courseAvgs = getCourseAverages().sort((a, b) => b.avg - a.avg);
  const best = courseAvgs[0];
  const needsWork = courseAvgs[courseAvgs.length - 1];
  const latest = grades[grades.length - 1];
  const latestPct = Math.round((latest.score / latest.maxScore) * 100);
  const cgpa = computeCGPA(getOrSeedCGPA());

  insightsGridEl.innerHTML = `
    <div class="life-insight">
      <span class="life-insight__label">Latest result</span>
      <span class="life-insight__value">${latestPct}%</span>
      <span class="life-insight__sub">${escapeHtml(latest.course)}${latest.title ? ` — ${escapeHtml(latest.title)}` : ""}</span>
    </div>
    <div class="life-insight life-insight--good">
      <span class="life-insight__label">Strongest course</span>
      <span class="life-insight__value">${best.avg}%</span>
      <span class="life-insight__sub">${escapeHtml(best.course)} · ${best.count} entr${best.count === 1 ? "y" : "ies"}</span>
    </div>
    <div class="life-insight${needsWork.avg < 70 ? " life-insight--warn" : ""}">
      <span class="life-insight__label">Needs attention</span>
      <span class="life-insight__value">${needsWork.avg}%</span>
      <span class="life-insight__sub">${escapeHtml(needsWork.course)}</span>
    </div>
    <div class="life-insight">
      <span class="life-insight__label">Transcript CGPA</span>
      <span class="life-insight__value">${cgpa.toFixed(2)}</span>
      <span class="life-insight__sub"><a href="${pageHref("transcript.html")}" class="life-insight__link">View full transcript →</a></span>
    </div>
  `;
}

function renderGradeStats() {
  const avg = computeGradeAverage(grades);
  const byCourse = getCourseAverages();

  const courseCards = byCourse.map(({ course, avg: courseAvg, count }) => `
    <div class="stat-card card">
      <span class="stat-card__label">${escapeHtml(course)}</span>
      <span class="stat-card__value">${courseAvg}%</span>
      <span class="stat-card__sub">${count} entr${count === 1 ? "y" : "ies"}</span>
    </div>
  `).join("");

  gradeStatsEl.innerHTML = `
    <div class="stat-card card stat-card--highlight">
      <span class="stat-card__label">Overall average</span>
      <span class="stat-card__value">${avg}%</span>
      <span class="stat-card__sub">${grades.length} total</span>
    </div>
    ${courseCards}
  `;
}

function renderGradeChart() {
  if (grades.length === 0) {
    gradeChartEl.innerHTML = `<p class="empty-state">No grades to chart yet.</p>`;
    return;
  }

  const data = grades.map((g) => ({
    label: (g.title || g.course).slice(0, 10),
    pct: Math.round((g.score / g.maxScore) * 100),
  }));

  gradeChartEl.innerHTML = `
    <div class="grade-chart">
      ${data.map((d) => `
        <div class="grade-chart__bar">
          <span class="grade-chart__value">${d.pct}%</span>
          <div class="grade-chart__track">
            <div class="grade-chart__fill" style="height:${d.pct}%"></div>
          </div>
          <span class="grade-chart__label">${escapeHtml(d.label)}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderGradesList() {
  if (grades.length === 0) {
    gradesListEl.innerHTML = `<p class="empty-state">No grades recorded — add your first result.</p>`;
    return;
  }

  gradesListEl.innerHTML = `
    <ul class="day-group__items">
      ${grades.map((g) => {
        const pct = Math.round((g.score / g.maxScore) * 100);
        return `
          <li class="item" data-id="${g.id}">
            <div class="item__body">
              <div class="item__title">${escapeHtml(g.course)}${g.title ? ` — ${escapeHtml(g.title)}` : ""}</div>
              <div class="item__meta">
                <span class="badge badge--class">${g.score}/${g.maxScore} (${pct}%)</span>
                <span class="item__note">Weight ${Math.round((g.weight || 0.1) * 100)}%</span>
              </div>
            </div>
            <button type="button" class="item__delete" aria-label="Delete grade">&times;</button>
          </li>
        `;
      }).join("")}
    </ul>
  `;
}

function renderGrades() {
  renderHeaderStats();
  renderInsights();
  renderGradeStats();
  renderGradeChart();
  renderGradesList();
}

function renderActivity() {
  renderHeaderStats();
  renderInsights();
  const filter = activityFilterEl.value;
  let items = getOrSeedActivity();
  if (filter) items = items.filter((a) => a.action === filter);

  if (items.length === 0) {
    activityFeedEl.innerHTML = `<p class="empty-state">No activity yet — complete tasks to see your feed.</p>`;
    return;
  }

  activityFeedEl.innerHTML = items.slice(0, 40).map((item) => `
    <div class="activity-item">
      <span class="activity-item__icon">${activityIcon(item.action)}</span>
      <div class="activity-item__body">
        <span class="activity-item__action">${activityActionLabel(item.action)}</span>
        ${escapeHtml(item.detail)}
      </div>
      <time class="activity-item__time">${formatActivityTime(item.timestamp)}</time>
    </div>
  `).join("");
}

function activityIcon(action) {
  const icons = { complete: "✅", create: "➕", share: "🔗", grade: "📊", join: "🎉", explore: "🗺️", delete: "🗑️", profile: "👤" };
  return icons[action] || "📌";
}

function handleAddGrade(e) {
  e.preventDefault();
  const course = document.getElementById("grade-course").value.trim();
  const title = document.getElementById("grade-title").value.trim();
  const score = parseFloat(document.getElementById("grade-score").value);
  const maxScore = parseFloat(document.getElementById("grade-max").value);
  const weight = parseFloat(document.getElementById("grade-weight").value) || 0.1;

  if (score > maxScore) {
    announce("Score cannot exceed max score");
    return;
  }

  grades.push({
    id: generateId(),
    course,
    title,
    score,
    maxScore,
    weight,
    createdAt: new Date().toISOString(),
  });

  saveGrades(grades);
  logActivity("grade", `Logged ${course}${title ? ` — ${title}` : ""}: ${score}/${maxScore}`);
  awardXP("grade_added", course, "gradesAdded");
  addGradeForm.reset();
  document.getElementById("grade-max").value = "100";
  document.getElementById("grade-weight").value = "0.1";
  addGradeSection.hidden = true;
  renderGrades();
  announce("Grade saved");
}

function init() {
  grades = getOrSeedGrades();
  renderGrades();

  lifeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    switchTab(btn.dataset.tab);
  });

  addGradeBtn.addEventListener("click", () => {
    addGradeSection.hidden = !addGradeSection.hidden;
  });

  addGradeForm.addEventListener("submit", handleAddGrade);

  gradesListEl.addEventListener("click", (e) => {
    if (!e.target.classList.contains("item__delete")) return;
    const itemEl = e.target.closest(".item");
    const id = itemEl.dataset.id;
    const grade = grades.find((g) => g.id === id);
    grades = grades.filter((g) => g.id !== id);
    saveGrades(grades);
    renderGrades();
    if (grade) announce("Grade deleted");
  });

  activityFilterEl.addEventListener("change", renderActivity);
}

init();

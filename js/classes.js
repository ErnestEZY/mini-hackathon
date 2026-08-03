let classes = [];
let attendance = [];

const scheduleListEl = document.getElementById("schedule-list");
const addClassForm = document.getElementById("add-class-form");
const classBuildingSelect = document.getElementById("class-building");
const statsLabelEl = document.getElementById("stats-label");
const attendancePctEl = document.getElementById("attendance-pct");
const attendanceMetaEl = document.getElementById("attendance-meta");
const attendanceRingEl = document.getElementById("attendance-ring");
const todayAttendanceEl = document.getElementById("today-attendance");

const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

function populateBuildingSelect() {
  if (!classBuildingSelect) return;
  classBuildingSelect.innerHTML = CAMPUS_BUILDINGS
    .filter((b) => b.id !== "quad")
    .map((b) => `<option value="${b.id}">${escapeHtml(b.name)}</option>`)
    .join("");
}

function getTodayRecord(classId) {
  const today = toISODateOnly(new Date());
  return attendance.find((r) => r.classId === classId && r.date === today);
}

function renderAttendanceHero() {
  const stats = computeAttendanceStats(attendance);

  if (attendancePctEl) attendancePctEl.textContent = `${stats.rate}%`;
  if (attendanceMetaEl) {
    attendanceMetaEl.textContent = `${stats.present} present · ${stats.total} session${stats.total === 1 ? "" : "s"} logged`;
  }
  if (attendanceRingEl) {
    const offset = RING_CIRCUMFERENCE - (stats.rate / 100) * RING_CIRCUMFERENCE;
    attendanceRingEl.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    attendanceRingEl.style.strokeDashoffset = String(offset);
  }

  const todayIdx = getTodayDayIndex();
  const todayClasses = classes
    .filter((c) => c.day === todayIdx)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (!todayAttendanceEl) return;

  if (todayClasses.length === 0) {
    todayAttendanceEl.innerHTML = `<p class="attendance-hero__empty">No classes today — attendance rate is based on past sessions.</p>`;
    return;
  }

  todayAttendanceEl.innerHTML = `
    <p class="attendance-hero__today-label">Today's sessions</p>
    <ul class="attendance-today-list">
      ${todayClasses.map((c) => {
        const record = getTodayRecord(c.id);
        const present = record?.present;
        return `
          <li class="attendance-today-item" data-class-id="${c.id}">
            <span class="attendance-today-item__name">${escapeHtml(c.name)}</span>
            <span class="attendance-today-item__time">${formatTime(c.startTime)}</span>
            <div class="attendance-today-item__actions">
              <button type="button" class="attendance-btn${present === true ? " attendance-btn--active" : ""}" data-present="true" aria-pressed="${present === true}">Present</button>
              <button type="button" class="attendance-btn attendance-btn--absent${present === false ? " attendance-btn--active" : ""}" data-present="false" aria-pressed="${present === false}">Absent</button>
            </div>
          </li>
        `;
      }).join("")}
    </ul>
  `;
}

function renderSchedule() {
  const todayIdx = getTodayDayIndex();

  scheduleListEl.innerHTML = DAY_NAMES.map((dayName, dayIdx) => {
    const dayClasses = classes
      .filter((c) => c.day === dayIdx)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const isToday = dayIdx === todayIdx;
    const todayBadge = isToday ? '<span class="day-group__badge">Today</span>' : "";
    const todayClass = isToday ? " day-group--today" : "";

    const itemsHtml = dayClasses.length
      ? `<ul class="day-group__items">${dayClasses.map(renderScheduleItem).join("")}</ul>`
      : `<p class="day-group__empty">No classes — free day</p>`;

    return `
      <div class="day-group card${todayClass}">
        <div class="day-group__header">${dayName}${todayBadge}</div>
        ${itemsHtml}
      </div>
    `;
  }).join("");
}

function renderScheduleItem(c) {
  const building = getBuilding(c.buildingId);
  const location = [building?.name, c.room].filter(Boolean).join(" · ");
  const classRecords = attendance.filter((r) => r.classId === c.id);
  const classStats = computeAttendanceStats(classRecords);
  const rateBadge = classRecords.length
    ? `<span class="badge badge--class">${classStats.rate}% attendance</span>`
    : "";

  return `
    <li class="item" data-id="${c.id}">
      <div class="item__body">
        <div class="item__title">${escapeHtml(c.name)}</div>
        <div class="item__meta">
          <span class="badge badge--class">${formatTime(c.startTime)} – ${formatTime(c.endTime)}</span>
          ${location ? `<span class="badge badge--subject">${escapeHtml(location)}</span>` : ""}
          ${rateBadge}
          ${c.instructor ? `<span class="item__note">${escapeHtml(c.instructor)}</span>` : ""}
        </div>
      </div>
      <div class="item__actions">
        ${building ? `<a href="${pageHref("campus.html")}" class="btn btn--ghost btn--sm">Map</a>` : ""}
        <button type="button" class="item__delete" aria-label="Delete ${escapeHtml(c.name)}">&times;</button>
      </div>
    </li>
  `;
}

function renderStats() {
  if (statsLabelEl) {
    statsLabelEl.textContent = `${classes.length} class${classes.length === 1 ? "" : "es"}`;
  }
}

function render() {
  renderStats();
  renderAttendanceHero();
  renderSchedule();
}

function markAttendance(classId, present) {
  const today = toISODateOnly(new Date());
  const existing = getTodayRecord(classId);

  if (existing) {
    existing.present = present;
  } else {
    attendance.push({
      id: generateId(),
      classId,
      date: today,
      present,
    });
  }

  saveAttendance(attendance);
  const cls = classes.find((c) => c.id === classId);
  if (present) {
    logActivity("complete", `Attended ${cls?.name || "class"}`);
    awardXP("class_attended", cls?.name || classId);
  }
  render();
  announce(`${cls?.name || "Class"} marked ${present ? "present" : "absent"}`);
}

function handleAddClass(e) {
  e.preventDefault();

  const name = document.getElementById("class-name").value.trim();
  const day = parseInt(document.getElementById("class-day").value, 10);
  const startTime = document.getElementById("class-start").value;
  const endTime = document.getElementById("class-end").value;
  const buildingId = classBuildingSelect.value;
  const room = document.getElementById("class-room").value.trim();
  const instructor = document.getElementById("class-instructor").value.trim();

  if (!name) return;

  classes.push({
    id: generateId(),
    name,
    day,
    startTime,
    endTime,
    buildingId,
    room,
    instructor,
    createdAt: new Date().toISOString(),
  });

  saveClasses(classes);
  addClassForm.reset();
  document.getElementById("class-start").value = "09:00";
  document.getElementById("class-end").value = "10:30";
  populateBuildingSelect();
  render();
  announce(`${name} added to schedule`);
}

function handleDelete(id) {
  const cls = classes.find((c) => c.id === id);
  classes = classes.filter((c) => c.id !== id);
  attendance = attendance.filter((r) => r.classId !== id);
  saveClasses(classes);
  saveAttendance(attendance);
  render();
  if (cls) announce(`${cls.name} removed`);
}

function init() {
  classes = getOrSeedClasses();
  attendance = getOrSeedAttendance(classes);
  populateBuildingSelect();
  render();

  addClassForm.addEventListener("submit", handleAddClass);

  scheduleListEl.addEventListener("click", (e) => {
    if (e.target.classList.contains("item__delete")) {
      const itemEl = e.target.closest(".item");
      if (itemEl) handleDelete(itemEl.dataset.id);
    }
  });

  todayAttendanceEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".attendance-btn");
    if (!btn) return;
    const itemEl = btn.closest(".attendance-today-item");
    if (!itemEl) return;
    markAttendance(itemEl.dataset.classId, btn.dataset.present === "true");
  });
}

init();

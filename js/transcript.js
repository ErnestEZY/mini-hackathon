let cgpaCourses = [];
let selectedSemester = null;

const statsLabelEl = document.getElementById("stats-label");
const cgpaValueEl = document.getElementById("cgpa-value");
const cgpaMetaEl = document.getElementById("cgpa-meta");
const transcriptStatsEl = document.getElementById("transcript-stats");
const semesterPickerEl = document.getElementById("semester-picker");
const semesterDetailEl = document.getElementById("transcript-semester-detail");
const cgpaCoursesEl = document.getElementById("cgpa-courses");
const cgpaEmptyEl = document.getElementById("cgpa-empty");
const cgpaTableEl = document.getElementById("cgpa-table");
const cgpaAddForm = document.getElementById("cgpa-add-form");
const cgpaSemesterEl = document.getElementById("cgpa-semester");
const cgpaImportBtn = document.getElementById("cgpa-import-btn");

function getSemesterGroups() {
  return groupCGPABySemester(cgpaCourses);
}

function getSemesterNames() {
  return getSemesterGroups().map(([sem]) => sem);
}

function getCoursesForSemester(semester) {
  return cgpaCourses.filter((c) => (c.semester || "Other") === semester);
}

function ensureSelectedSemester() {
  const names = getSemesterNames();
  if (!names.length) {
    selectedSemester = null;
    return;
  }
  if (!selectedSemester || !names.includes(selectedSemester)) {
    selectedSemester = names[0];
  }
}

function populateSemesterSelect() {
  if (!cgpaSemesterEl) return;
  const existing = getSemesterNames();
  const options = [...new Set([...TRANSCRIPT_SEMESTERS, ...existing])];
  cgpaSemesterEl.innerHTML = options.map((s) => `<option value="${escapeHtml(s)}"${s === selectedSemester ? " selected" : ""}>${escapeHtml(s)}</option>`).join("");
}

function renderHeaderStats() {
  const cgpa = computeCGPA(cgpaCourses);
  const totalCredits = cgpaCourses.reduce((sum, c) => sum + (parseFloat(c.credits) || 0), 0);
  const semesters = getSemesterGroups();

  if (statsLabelEl) {
    const semLabel = selectedSemester ? ` · viewing ${selectedSemester}` : "";
    statsLabelEl.textContent = `${cgpa.toFixed(2)} CGPA · ${semesters.length} semester${semesters.length === 1 ? "" : "s"} · ${totalCredits} credits${semLabel}`;
  }
}

function renderHero() {
  const cgpa = computeCGPA(cgpaCourses);
  const totalCredits = cgpaCourses.reduce((sum, c) => sum + (parseFloat(c.credits) || 0), 0);

  if (cgpaValueEl) cgpaValueEl.textContent = cgpa.toFixed(2);
  if (cgpaMetaEl) {
    cgpaMetaEl.textContent = cgpaCourses.length
      ? `${gradePointToLetter(cgpa)} average band · ${totalCredits} total credits`
      : "Add courses below to build your transcript";
  }

  const semesters = getSemesterGroups();
  if (transcriptStatsEl) {
    transcriptStatsEl.innerHTML = semesters.slice(0, 3).map(([sem, courses]) => {
      const termGpa = computeTermGPA(courses);
      const credits = courses.reduce((sum, c) => sum + (parseFloat(c.credits) || 0), 0);
      const isActive = sem === selectedSemester;
      return `
        <button type="button" class="transcript-stat${isActive ? " transcript-stat--active" : ""}" data-semester="${escapeHtml(sem)}">
          <span class="transcript-stat__term">${escapeHtml(sem)}</span>
          <span class="transcript-stat__gpa">${termGpa.toFixed(2)}</span>
          <span class="transcript-stat__meta">${credits} cr · ${courses.length} course${courses.length === 1 ? "" : "s"}</span>
        </button>
      `;
    }).join("");
  }
}

function renderSemesterPicker() {
  const semesters = getSemesterGroups();

  if (!semesterPickerEl) return;

  if (semesters.length === 0) {
    semesterPickerEl.innerHTML = "";
    return;
  }

  semesterPickerEl.innerHTML = semesters.map(([sem]) => {
    const isActive = sem === selectedSemester;
    return `
      <button type="button"
        class="filter-btn${isActive ? " filter-btn--active" : ""}"
        data-semester="${escapeHtml(sem)}"
        aria-pressed="${isActive}">
        ${escapeHtml(sem)}
      </button>
    `;
  }).join("");
}

function renderSelectedSemester() {
  if (!semesterDetailEl) return;

  if (!selectedSemester || cgpaCourses.length === 0) {
    semesterDetailEl.innerHTML = `<p class="empty-state">No semester records yet — use the calculator below to add courses.</p>`;
    return;
  }

  const courses = getCoursesForSemester(selectedSemester);
  const termGpa = computeTermGPA(courses);
  const credits = courses.reduce((sum, c) => sum + (parseFloat(c.credits) || 0), 0);

  if (courses.length === 0) {
    semesterDetailEl.innerHTML = `<p class="empty-state">No courses in ${escapeHtml(selectedSemester)} — add one below.</p>`;
    return;
  }

  semesterDetailEl.innerHTML = `
    <div class="transcript-term transcript-term--single">
      <div class="transcript-term__header">
        <div>
          <h3 class="transcript-term__title">${escapeHtml(selectedSemester)}</h3>
          <p class="transcript-term__meta">${courses.length} course${courses.length === 1 ? "" : "s"} · ${credits} credits</p>
        </div>
        <div class="transcript-term__gpa">
          <span class="transcript-term__gpa-label">Term GPA</span>
          <span class="transcript-term__gpa-value">${termGpa.toFixed(2)}</span>
        </div>
      </div>
      <div class="cgpa-table-wrap">
        <table class="cgpa-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Credits</th>
              <th>Grade</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            ${courses.map((c) => `
              <tr>
                <td><strong>${escapeHtml(c.course)}</strong></td>
                <td>${c.credits}</td>
                <td><span class="badge badge--class">${gradePointToLetter(c.gradePoint)}</span></td>
                <td>${parseFloat(c.gradePoint).toFixed(1)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderCGPATable() {
  const filtered = selectedSemester
    ? cgpaCourses.filter((c) => (c.semester || "Other") === selectedSemester)
    : cgpaCourses;

  if (filtered.length === 0) {
    if (cgpaCoursesEl) cgpaCoursesEl.innerHTML = "";
    if (cgpaEmptyEl) {
      cgpaEmptyEl.hidden = false;
      cgpaEmptyEl.textContent = selectedSemester
        ? `No courses in ${selectedSemester} — add one below.`
        : "No courses yet — add one below.";
    }
    if (cgpaTableEl) cgpaTableEl.hidden = true;
    return;
  }

  if (cgpaEmptyEl) cgpaEmptyEl.hidden = true;
  if (cgpaTableEl) cgpaTableEl.hidden = false;

  cgpaCoursesEl.innerHTML = filtered.map((c) => `
    <tr data-id="${c.id}">
      <td>${escapeHtml(c.semester || "—")}</td>
      <td><strong>${escapeHtml(c.course)}</strong></td>
      <td>${c.credits}</td>
      <td><span class="badge badge--class">${gradePointToLetter(c.gradePoint)}</span></td>
      <td>${parseFloat(c.gradePoint).toFixed(1)}</td>
      <td><button type="button" class="item__delete cgpa-delete-btn" aria-label="Remove ${escapeHtml(c.course)}">&times;</button></td>
    </tr>
  `).join("");
}

function selectSemester(semester) {
  selectedSemester = semester;
  if (cgpaSemesterEl) cgpaSemesterEl.value = semester;
  render();
  announce(`Showing ${semester}`);
}

function render() {
  ensureSelectedSemester();
  renderHeaderStats();
  renderHero();
  renderSemesterPicker();
  renderSelectedSemester();
  renderCGPATable();
  populateSemesterSelect();
}

function handleAddCGPACourse(e) {
  e.preventDefault();
  const semester = cgpaSemesterEl.value;
  const course = document.getElementById("cgpa-course").value.trim();
  const credits = parseFloat(document.getElementById("cgpa-credits").value);
  const gradePoint = parseFloat(document.getElementById("cgpa-letter").value);

  if (!course || !credits) return;

  cgpaCourses.push({
    id: generateId(),
    course,
    credits,
    gradePoint,
    semester,
  });

  saveCGPA(cgpaCourses);
  selectedSemester = semester;
  cgpaAddForm.reset();
  document.getElementById("cgpa-credits").value = "3";
  document.getElementById("cgpa-letter").value = "3.0";
  render();
  announce(`${course} added to ${semester}`);
}

function handleImportCGPA() {
  const grades = getOrSeedGrades();
  if (grades.length === 0) {
    announce("Add grades in Life Hub first to import");
    return;
  }

  cgpaCourses = importCGPAFromGrades(grades);
  saveCGPA(cgpaCourses);
  logActivity("grade", "Imported courses into transcript");
  render();
  announce(`Imported ${cgpaCourses.length} courses from grades`);
}

function init() {
  cgpaCourses = getOrSeedCGPA();
  ensureSelectedSemester();
  render();

  semesterPickerEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-semester]");
    if (!btn || !semesterPickerEl.contains(btn)) return;
    selectSemester(btn.dataset.semester);
  });

  transcriptStatsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".transcript-stat[data-semester]");
    if (!btn) return;
    selectSemester(btn.dataset.semester);
  });

  cgpaAddForm?.addEventListener("submit", handleAddCGPACourse);
  cgpaImportBtn?.addEventListener("click", handleImportCGPA);

  cgpaSemesterEl?.addEventListener("change", () => {
    if (cgpaSemesterEl.value) selectSemester(cgpaSemesterEl.value);
  });

  cgpaCoursesEl?.addEventListener("click", (e) => {
    if (!e.target.classList.contains("cgpa-delete-btn")) return;
    const row = e.target.closest("tr");
    const id = row.dataset.id;
    cgpaCourses = cgpaCourses.filter((c) => c.id !== id);
    saveCGPA(cgpaCourses);
    render();
    announce("Course removed from transcript");
  });
}

init();

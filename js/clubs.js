let clubs = [];
let activeCategory = "all";

const clubDirectoryEl = document.getElementById("club-directory");
const clubEmptyEl = document.getElementById("club-empty");
const clubFiltersEl = document.getElementById("club-filters");
const statsLabelEl = document.getElementById("stats-label");

const CATEGORY_LABELS = {
  academic: "Academic",
  sports: "Sports",
  arts: "Arts",
  social: "Social",
};

function formatDayShort(dayIdx) {
  return DAY_NAMES[dayIdx] || "TBD";
}

function getFilteredClubs() {
  if (activeCategory === "all") return clubs;
  if (activeCategory === "joined") return clubs.filter((c) => c.joined);
  return clubs.filter((c) => c.category === activeCategory);
}

function renderStats() {
  const joined = clubs.filter((c) => c.joined).length;
  const open = clubs.filter((c) => !c.joined && c.spotsTaken < c.spotsTotal).length;
  if (statsLabelEl) {
    statsLabelEl.textContent = `${clubs.length} clubs · ${open} open · ${joined} joined`;
  }
}

function renderClub(club) {
  const spotsLeft = club.spotsTotal - club.spotsTaken;
  const isFull = spotsLeft <= 0;
  const pct = Math.round((club.spotsTaken / club.spotsTotal) * 100);
  const catLabel = CATEGORY_LABELS[club.category] || club.category;
  const urgency = spotsLeft <= 3 && !isFull ? "badge--urgent" : spotsLeft <= 6 ? "badge--soon" : "badge--social";

  return `
    <article class="club-card card${club.joined ? " club-card--joined" : ""}${isFull && !club.joined ? " club-card--full" : ""}" data-id="${club.id}">
      <div class="club-card__header">
        <div>
          <h3 class="club-card__name">${escapeHtml(club.name)}</h3>
          <span class="badge badge--club">${catLabel}</span>
        </div>
        ${club.joined ? '<span class="badge badge--class">Joined ✓</span>' : isFull ? '<span class="badge badge--urgent">Full</span>' : `<span class="badge ${urgency}">${spotsLeft} spots left</span>`}
      </div>
      <p class="club-card__desc">${escapeHtml(club.description)}</p>
      <ul class="club-card__details">
        <li><strong>When:</strong> ${formatDayShort(club.day)} · ${formatTime(club.time)}</li>
        <li><strong>Where:</strong> ${escapeHtml(club.location)}</li>
        <li><strong>Sign-up by:</strong> ${formatDayShort((parseISODate(club.signupDeadline).getDay() + 6) % 7)} ${parseISODate(club.signupDeadline).getDate()} ${MONTH_NAMES[parseISODate(club.signupDeadline).getMonth()]}</li>
      </ul>
      <div class="club-card__progress">
        <div class="progress"><div class="progress__bar" style="width:${pct}%"></div></div>
        <span class="progress__label">${club.spotsTaken}/${club.spotsTotal} members</span>
      </div>
      <div class="club-card__actions">
        ${!club.joined && !isFull ? `<button type="button" class="btn btn--club btn--sm club-join-btn" data-id="${club.id}">Join club</button>` : ""}
        ${club.joined ? `<button type="button" class="btn btn--ghost btn--sm club-leave-btn" data-id="${club.id}">Leave club</button>` : ""}
        ${isFull && !club.joined ? `<span class="club-card__waitlist">Waitlist opens next semester</span>` : ""}
      </div>
    </article>
  `;
}

function render() {
  renderStats();
  const filtered = getFilteredClubs();

  if (filtered.length === 0) {
    clubDirectoryEl.innerHTML = "";
    clubEmptyEl.style.display = "block";
    return;
  }

  clubEmptyEl.style.display = "none";
  clubDirectoryEl.innerHTML = filtered.map(renderClub).join("");
}

function joinClub(id) {
  const club = clubs.find((c) => c.id === id);
  if (!club || club.joined || club.spotsTaken >= club.spotsTotal) return;

  club.joined = true;
  club.spotsTaken += 1;
  saveClubs(clubs);
  logActivity("join", club.name);
  awardXP("club_joined", club.name, "clubsJoined");
  render();
  announce(`Joined ${club.name}! +${XP_REWARDS.club_joined} XP`);
}

function leaveClub(id) {
  const club = clubs.find((c) => c.id === id);
  if (!club || !club.joined) return;

  club.joined = false;
  club.spotsTaken = Math.max(0, club.spotsTaken - 1);
  saveClubs(clubs);
  logActivity("delete", `Left ${club.name}`);
  render();
  announce(`Left ${club.name}`);
}

function init() {
  clubs = getOrSeedClubs();
  render();

  clubFiltersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    clubFiltersEl.querySelectorAll(".filter-btn").forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("filter-btn--active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    render();
  });

  clubDirectoryEl.addEventListener("click", (e) => {
    if (e.target.classList.contains("club-join-btn")) joinClub(e.target.dataset.id);
    if (e.target.classList.contains("club-leave-btn")) leaveClub(e.target.dataset.id);
  });
}

init();

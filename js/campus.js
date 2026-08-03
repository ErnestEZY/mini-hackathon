let classes = [];
let selectedBuildingId = null;
let selectedInfoId = null;

const mapPinsEl = document.getElementById("map-pins");
const mapInfoPinsEl = document.getElementById("map-info-pins");
const infoChipsEl = document.getElementById("info-chips");
const buildingDetailEl = document.getElementById("building-detail");
const todayClassesEl = document.getElementById("today-classes");
const todayEmptyEl = document.getElementById("today-empty");
const statsLabelEl = document.getElementById("stats-label");

function renderMap() {
  mapPinsEl.innerHTML = CAMPUS_BUILDINGS.map((building) => {
    const isActive = selectedBuildingId === building.id && !selectedInfoId;
    const hasClass = classes.some((c) => c.buildingId === building.id);
    return `
      <button type="button"
        class="map-pin${isActive ? " map-pin--active" : ""}${hasClass ? " map-pin--has-class" : ""}"
        style="left: ${building.x}%; top: ${building.y}%;"
        data-building="${building.id}"
        aria-pressed="${isActive}"
        aria-label="${escapeHtml(building.name)}">
        <span class="map-pin__icon">${building.icon}</span>
        <span class="map-pin__label">${escapeHtml(building.short)}</span>
      </button>
    `;
  }).join("");
}

function renderInfoPins() {
  if (!mapInfoPinsEl) return;
  mapInfoPinsEl.innerHTML = CAMPUS_QUICK_INFO.map((info) => {
    const isActive = selectedInfoId === info.id;
    return `
      <button type="button"
        class="map-info-pin${isActive ? " map-info-pin--active" : ""}"
        style="left: ${info.x}%; top: ${info.y}%;"
        data-info="${info.id}"
        aria-pressed="${isActive}"
        aria-label="${escapeHtml(info.label)}">
        <span class="map-info-pin__dot" aria-hidden="true"></span>
        <span class="map-info-pin__label">${escapeHtml(info.icon)}</span>
      </button>
    `;
  }).join("");
}

function renderInfoChips() {
  if (!infoChipsEl) return;
  infoChipsEl.innerHTML = CAMPUS_QUICK_INFO.map((info) => {
    const isActive = selectedInfoId === info.id;
    return `
      <button type="button" class="campus-info-chip${isActive ? " campus-info-chip--active" : ""}" data-info="${info.id}">
        <span class="campus-info-chip__icon" aria-hidden="true">${info.icon}</span>
        <span class="campus-info-chip__label">${escapeHtml(info.label)}</span>
      </button>
    `;
  }).join("");
}

function renderInfoDetail(infoId) {
  const info = getCampusInfo(infoId);
  if (!info) return;

  const linksHtml = info.links.length
    ? `<div class="campus-detail__links">
        <h4 class="campus-detail__subtitle">Quick links</h4>
        <ul class="campus-detail__link-list">
          ${info.links.map((link) => {
            const href = link.href === "library.html" ? pageHref("library.html") : link.href;
            const isExternal = href.startsWith("http");
            return `<li><a href="${escapeHtml(href)}" class="campus-detail__link"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(link.label)} →</a></li>`;
          }).join("")}
        </ul>
      </div>`
    : "";

  const building = info.relatedBuilding ? getBuilding(info.relatedBuilding) : null;
  const buildingBtn = building
    ? `<button type="button" class="btn btn--campus btn--sm campus-detail__map-btn" data-building="${building.id}">Show ${escapeHtml(building.short)} on map</button>`
    : "";

  buildingDetailEl.innerHTML = `
    <div class="campus-detail__hero">
      <span class="campus-detail__icon">${info.icon}</span>
      <div>
        <h3 class="campus-detail__name">${escapeHtml(info.title)}</h3>
        <p class="campus-detail__desc">${escapeHtml(info.summary)}</p>
      </div>
    </div>
    <div class="campus-detail__tip">
      <span class="campus-detail__tip-label">Good to know</span>
      <p>${escapeHtml(info.details)}</p>
    </div>
    ${linksHtml}
    ${buildingBtn}
  `;
}

function renderBuildingDetail(buildingId) {
  const building = getBuilding(buildingId);
  if (!building) {
    buildingDetailEl.innerHTML = `<p class="campus-detail__placeholder">Select a building or info spot on the map to see directions and campus information.</p>`;
    return;
  }

  const buildingClasses = classes
    .filter((c) => c.buildingId === buildingId)
    .sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime));

  const facilitiesHtml = building.facilities.length
    ? `<ul class="campus-detail__list">${building.facilities.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
    : "";

  const roomsHtml = building.rooms.length
    ? `<p class="campus-detail__rooms"><strong>Rooms:</strong> ${building.rooms.map((r) => escapeHtml(r)).join(", ")}</p>`
    : "";

  const classesHtml = buildingClasses.length
    ? `<div class="campus-detail__classes">
        <h4 class="campus-detail__subtitle">Your classes here</h4>
        <ul class="campus-detail__class-list">
          ${buildingClasses.map((c) => `
            <li>
              <strong>${escapeHtml(c.name)}</strong>
              <span>${DAY_NAMES[c.day]} · ${formatTime(c.startTime)}${c.room ? ` · ${escapeHtml(c.room)}` : ""}</span>
            </li>
          `).join("")}
        </ul>
        <a href="${pageHref("classes.html")}" class="campus-detail__link">View full schedule →</a>
      </div>`
    : "";

  const relatedInfo = CAMPUS_QUICK_INFO.filter((i) => i.relatedBuilding === buildingId);
  const infoLinksHtml = relatedInfo.length
    ? `<div class="campus-detail__links">
        <h4 class="campus-detail__subtitle">Campus info</h4>
        <ul class="campus-detail__link-list">
          ${relatedInfo.map((i) => `<li><button type="button" class="campus-detail__inline-link" data-info="${i.id}">${escapeHtml(i.label)} →</button></li>`).join("")}
        </ul>
      </div>`
    : "";

  buildingDetailEl.innerHTML = `
    <div class="campus-detail__hero">
      <span class="campus-detail__icon">${building.icon}</span>
      <div>
        <h3 class="campus-detail__name">${escapeHtml(building.name)}</h3>
        <p class="campus-detail__desc">${escapeHtml(building.description)}</p>
      </div>
    </div>
    <div class="campus-detail__tip">
      <span class="campus-detail__tip-label">Getting there</span>
      <p>${escapeHtml(building.tips)}</p>
    </div>
    ${roomsHtml}
    ${facilitiesHtml ? `<div class="campus-detail__facilities"><h4 class="campus-detail__subtitle">Facilities</h4>${facilitiesHtml}</div>` : ""}
    ${infoLinksHtml}
    ${classesHtml}
  `;
}

function selectBuilding(buildingId) {
  selectedBuildingId = buildingId;
  selectedInfoId = null;
  renderMap();
  renderInfoPins();
  renderInfoChips();
  renderBuildingDetail(buildingId);
  const building = getBuilding(buildingId);
  if (building) {
    const state = getGamifyState();
    if (!state.stats.buildingsExplored.includes(buildingId)) {
      logActivity("explore", building.name);
      awardXP("building_explored", buildingId, "buildingsExplored");
    }
  }
  announce(`Selected ${building?.name || "building"}`);
}

function selectInfo(infoId) {
  selectedInfoId = infoId;
  selectedBuildingId = null;
  renderMap();
  renderInfoPins();
  renderInfoChips();
  renderInfoDetail(infoId);
  const info = getCampusInfo(infoId);
  announce(info?.title || "Campus info");
}

function renderTodayClasses() {
  const todayIdx = getTodayDayIndex();
  const today = classes
    .filter((c) => c.day === todayIdx)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (today.length === 0) {
    todayClassesEl.innerHTML = "";
    todayEmptyEl.style.display = "block";
    return;
  }

  todayEmptyEl.style.display = "none";
  todayClassesEl.innerHTML = today.map((c) => {
    const building = getBuilding(c.buildingId);
    return `
      <li class="campus-class-card">
        <div class="campus-class-card__time">${formatTime(c.startTime)} – ${formatTime(c.endTime)}</div>
        <div class="campus-class-card__body">
          <div class="campus-class-card__title">${escapeHtml(c.name)}</div>
          <div class="item__meta">
            <span class="badge badge--class">${building ? building.name : "Campus"}</span>
            ${c.room ? `<span class="badge badge--subject">${escapeHtml(c.room)}</span>` : ""}
            ${c.instructor ? `<span class="item__note">${escapeHtml(c.instructor)}</span>` : ""}
          </div>
        </div>
        ${building ? `<button type="button" class="btn btn--ghost btn--sm map-locate-btn" data-building="${building.id}">Show on map</button>` : ""}
      </li>
    `;
  }).join("");
}

function renderStats() {
  if (statsLabelEl) {
    statsLabelEl.textContent = `${classes.length} class${classes.length === 1 ? "" : "es"} · ${CAMPUS_BUILDINGS.length} locations · ${CAMPUS_QUICK_INFO.length} info spots`;
  }
}

function render() {
  renderStats();
  renderMap();
  renderInfoPins();
  renderInfoChips();
  if (selectedInfoId) renderInfoDetail(selectedInfoId);
  else if (selectedBuildingId) renderBuildingDetail(selectedBuildingId);
  renderTodayClasses();
}

function init() {
  classes = getOrSeedClasses();
  render();

  selectedBuildingId = "quad";
  renderMap();
  renderBuildingDetail("quad");

  mapPinsEl.addEventListener("click", (e) => {
    const pin = e.target.closest(".map-pin");
    if (!pin) return;
    selectBuilding(pin.dataset.building);
  });

  if (mapInfoPinsEl) {
    mapInfoPinsEl.addEventListener("click", (e) => {
      const pin = e.target.closest(".map-info-pin");
      if (!pin) return;
      selectInfo(pin.dataset.info);
    });
  }

  if (infoChipsEl) {
    infoChipsEl.addEventListener("click", (e) => {
      const chip = e.target.closest(".campus-info-chip");
      if (!chip) return;
      selectInfo(chip.dataset.info);
      document.getElementById("campus-map")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("map-locate-btn") || e.target.classList.contains("campus-detail__map-btn")) {
      selectBuilding(e.target.dataset.building);
      document.getElementById("campus-map")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (e.target.classList.contains("campus-detail__inline-link")) {
      selectInfo(e.target.dataset.info);
    }
  });
}

init();

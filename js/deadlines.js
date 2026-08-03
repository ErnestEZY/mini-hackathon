let items = [];
let activeFilter = "all";
let activeView = "list";

const weekListEl = document.getElementById("week-list");
const weekCalendarEl = document.getElementById("week-calendar");
const viewToggleEl = document.getElementById("view-toggle");
const addFormEl = document.getElementById("add-form");
const dayInputEl = document.getElementById("day-input");
const filtersEl = document.getElementById("filters");
const statsLabelEl = document.getElementById("stats-label");
const urgencyLabelEl = document.getElementById("urgency-label");
const categoryChips = document.getElementById("category-chips");
const categoryInput = document.getElementById("category-input");

function getFilteredItems() {
  const weekItems = items.filter((item) => isInCurrentWeek(item.dueDate));
  if (activeFilter === "all") return weekItems;
  if (activeFilter === "group") return weekItems.filter((item) => item.assignee && item.assignee.trim());
  return weekItems.filter((item) => item.category === activeFilter);
}

function renderStats(weekItems) {
  const due = weekItems.filter((item) => !item.done).length;
  const done = weekItems.filter((item) => item.done).length;
  const todayDue = weekItems.filter((item) => !item.done && isToday(item.dueDate)).length;
  const tomorrowDue = weekItems.filter((item) => !item.done && isTomorrow(item.dueDate)).length;

  if (statsLabelEl) statsLabelEl.textContent = `${due} due · ${done} done`;
  if (urgencyLabelEl) {
    if (todayDue > 0) {
      urgencyLabelEl.textContent = `${todayDue} due today${tomorrowDue > 0 ? ` · ${tomorrowDue} tomorrow` : ""}`;
    } else if (tomorrowDue > 0) {
      urgencyLabelEl.textContent = `${tomorrowDue} due tomorrow`;
    } else if (due > 0) {
      urgencyLabelEl.textContent = "No deadlines today — stay ahead";
    } else {
      urgencyLabelEl.textContent = "Week clear — nice work!";
    }
  }

  updateHeaderStats();
}

function renderItem(item) {
  const cat = CATEGORIES[item.category] || { label: item.category, badgeClass: "badge--class" };
  const noteHtml = item.note ? `<span class="item__note">${escapeHtml(item.note)}</span>` : "";
  const assigneeHtml = item.assignee && item.assignee.trim()
    ? `<span class="assignee-chip"><span class="assignee-chip__dot"></span>${escapeHtml(item.assignee)}</span>`
    : "";
  const urgency = getUrgencyLabel(item.dueDate);
  const urgencyHtml = urgency && !item.done
    ? `<span class="badge ${urgency.class}">${urgency.text}</span>`
    : "";

  return `
    <li class="item${item.done ? " item--done" : ""}" data-id="${item.id}">
      <input type="checkbox" class="item__checkbox" ${item.done ? "checked" : ""} aria-label="Mark ${escapeHtml(item.title)} as done">
      <div class="item__body">
        <div class="item__title">${escapeHtml(item.title)}</div>
        <div class="item__meta">
          <span class="badge ${cat.badgeClass}">${cat.label}</span>
          ${urgencyHtml}
          ${assigneeHtml}
          ${noteHtml}
        </div>
      </div>
      <button type="button" class="item__delete" aria-label="Delete ${escapeHtml(item.title)}">&times;</button>
    </li>
  `;
}

function renderCalendarEvent(title, meta, typeClass, done) {
  return `
    <div class="cal-event cal-event--${typeClass}${done ? " cal-event--done" : ""}">
      <span class="cal-event__title">${escapeHtml(title)}</span>
      ${meta ? `<span class="cal-event__meta">${meta}</span>` : ""}
    </div>
  `;
}

function renderCalendar() {
  const weekDays = getWeekDays();
  const filtered = getFilteredItems();
  const classes = getOrSeedClasses();
  const studyBlocks = getOrSeedStudy().filter((b) => isInCurrentWeek(b.day));
  const todayIso = toISODate(new Date());

  weekCalendarEl.innerHTML = `
    <div class="week-cal-grid">
      ${weekDays.map((day, dayIdx) => {
        const dayItems = filtered.filter((item) => item.dueDate === day.iso);
        const dayClasses = classes.filter((c) => c.day === dayIdx);
        const dayStudy = studyBlocks.filter((b) => b.day === day.iso);
        const isTodayDay = day.iso === todayIso;
        const dateNum = parseISODate(day.iso).getDate();

        const classEvents = dayClasses.map((c) => {
          const building = getBuilding(c.buildingId);
          return renderCalendarEvent(
            c.name,
            `${formatTime(c.startTime)} · ${escapeHtml(c.room || building?.name || "")}`,
            "class",
            false
          );
        }).join("");

        const studyEvents = dayStudy.map((b) =>
          renderCalendarEvent(b.title, `${b.duration} min focus`, "study", b.done)
        ).join("");

        const deadlineEvents = dayItems.map((item) => {
          const cat = CATEGORIES[item.category] || { label: item.category };
          return renderCalendarEvent(item.title, cat.label, item.category, item.done);
        }).join("");

        const empty = !classEvents && !studyEvents && !deadlineEvents;

        return `
          <div class="week-cal-col${isTodayDay ? " week-cal-col--today" : ""}">
            <div class="week-cal-col__header">
              <span class="week-cal-col__day">${DAY_NAMES_SHORT[dayIdx]}</span>
              <span class="week-cal-col__date">${dateNum}</span>
              ${isTodayDay ? '<span class="day-group__badge">Today</span>' : ""}
            </div>
            <div class="week-cal-col__body">
              ${classEvents ? `<div class="week-cal-col__section"><span class="week-cal-col__label">Classes</span>${classEvents}</div>` : ""}
              ${studyEvents ? `<div class="week-cal-col__section"><span class="week-cal-col__label">Study</span>${studyEvents}</div>` : ""}
              ${deadlineEvents ? `<div class="week-cal-col__section"><span class="week-cal-col__label">Due</span>${deadlineEvents}</div>` : ""}
              ${empty ? `<p class="week-cal-col__empty">Clear day</p>` : ""}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderList() {
  const weekDays = getWeekDays();
  const filtered = getFilteredItems();
  const todayIso = toISODate(new Date());

  const html = weekDays
    .map((day) => {
      const dayItems = filtered
        .filter((item) => item.dueDate === day.iso)
        .sort((a, b) => Number(a.done) - Number(b.done));

      const isPast = day.iso < todayIso;
      const todayBadge = isToday(day.iso) ? '<span class="day-group__badge">Today</span>' : "";
      const todayClass = isToday(day.iso) ? " day-group--today" : "";
      const pastClass = isPast ? " day-group--past" : "";
      const openCount = dayItems.filter((i) => !i.done).length;

      const itemsHtml =
        dayItems.length > 0
          ? `<ul class="day-group__items">${dayItems.map(renderItem).join("")}</ul>`
          : `<p class="day-group__empty">Nothing due — enjoy it</p>`;

      return `
        <div class="day-group card${todayClass}${pastClass}" id="day-${day.iso}">
          <div class="day-group__header">
            ${day.name}${todayBadge}
            <span class="day-group__count">${openCount > 0 ? `${openCount} open` : ""}</span>
          </div>
          ${itemsHtml}
        </div>
      `;
    })
    .join("");

  weekListEl.innerHTML = html;
}

function render() {
  const weekItems = items.filter((item) => isInCurrentWeek(item.dueDate));
  renderStats(weekItems);

  if (activeView === "calendar") {
    weekListEl.hidden = true;
    weekCalendarEl.hidden = false;
    renderCalendar();
    return;
  }

  weekListEl.hidden = false;
  weekCalendarEl.hidden = true;
  renderList();
}

function handleAdd(e) {
  e.preventDefault();

  const title = document.getElementById("title-input").value.trim();
  const category = categoryInput.value;
  const dueDate = dayInputEl.value;
  const note = document.getElementById("note-input").value.trim();
  const assignee = document.getElementById("assignee-input").value.trim();

  if (!title) return;

  items.push({
    id: generateId(),
    title,
    category,
    dueDate,
    note,
    assignee,
    done: false,
    createdAt: new Date().toISOString(),
  });

  saveItems(items);
  addFormEl.reset();
  logActivity("create", title);
  awardXP("deadline_added", title);

  if (categoryChips) {
    categoryChips.querySelectorAll(".category-chip-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.value === "class");
    });
    categoryInput.value = "class";
  }

  populateDaySelect(dayInputEl);
  render();
  announce(`${title} added`);
}

function handleListClick(e) {
  const itemEl = e.target.closest(".item");
  if (!itemEl) return;

  const id = itemEl.dataset.id;

  if (e.target.classList.contains("item__checkbox")) {
    const item = items.find((i) => i.id === id);
    if (item) {
      item.done = e.target.checked;
      saveItems(items);
      if (item.done) {
        logActivity("complete", item.title);
        awardXP("deadline_done", item.title, "deadlinesDone");
      }
      render();
      announce(item.done ? `${item.title} marked done` : `${item.title} marked not done`);
    }
    return;
  }

  if (e.target.classList.contains("item__delete")) {
    const item = items.find((i) => i.id === id);
    items = items.filter((i) => i.id !== id);
    saveItems(items);
    render();
    if (item) announce(`${item.title} deleted`);
  }
}

function handleFilterClick(e) {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;

  activeFilter = btn.dataset.filter;

  filtersEl.querySelectorAll(".filter-btn").forEach((b) => {
    const isActive = b === btn;
    b.classList.toggle("filter-btn--active", isActive);
    b.setAttribute("aria-pressed", String(isActive));
  });

  render();
}

function handleViewToggle(e) {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;

  activeView = btn.dataset.view;
  viewToggleEl.querySelectorAll(".filter-btn").forEach((b) => {
    const isActive = b === btn;
    b.classList.toggle("filter-btn--active", isActive);
    b.setAttribute("aria-pressed", String(isActive));
  });
  render();
}

function initCategoryChips() {
  if (!categoryChips || !categoryInput) return;

  categoryChips.addEventListener("click", (e) => {
    const btn = e.target.closest(".category-chip-btn");
    if (!btn) return;

    categoryChips.querySelectorAll(".category-chip-btn").forEach((el) => el.classList.remove("is-active"));
    btn.classList.add("is-active");
    categoryInput.value = btn.dataset.value;
  });
}

function init() {
  items = getOrSeedItems();
  populateDaySelect(dayInputEl);
  initCategoryChips();
  render();

  addFormEl.addEventListener("submit", handleAdd);
  weekListEl.addEventListener("click", handleListClick);
  filtersEl.addEventListener("click", handleFilterClick);
  viewToggleEl.addEventListener("click", handleViewToggle);

  const todayEl = document.getElementById(`day-${toISODate(new Date())}`);
  if (todayEl && window.location.hash === "#today") {
    todayEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

init();

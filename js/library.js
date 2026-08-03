let libraryItems = [];
let searchQuery = "";
let activeType = "all";

const resultsEl = document.getElementById("library-results");
const emptyEl = document.getElementById("library-empty");
const statsLabelEl = document.getElementById("stats-label");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const typeFiltersEl = document.getElementById("type-filters");
const addForm = document.getElementById("add-library-form");

function getFilteredItems() {
  const q = searchQuery.trim().toLowerCase();
  return libraryItems.filter((item) => {
    if (activeType === "saved" && !item.saved) return false;
    if (activeType !== "all" && activeType !== "saved" && item.type !== activeType) return false;
    if (!q) return true;
    const haystack = [item.title, item.authors, item.subject, item.source, item.type].join(" ").toLowerCase();
    return haystack.includes(q);
  });
}

function renderStats() {
  const saved = libraryItems.filter((i) => i.saved).length;
  const read = libraryItems.filter((i) => i.read).length;
  if (statsLabelEl) {
    statsLabelEl.textContent = `${libraryItems.length} resources · ${saved} saved · ${read} read`;
  }
}

function renderItem(item) {
  const icon = LIBRARY_TYPE_ICONS[item.type] || "📁";
  const url = item.url && item.url.startsWith("http")
    ? `<a href="${escapeHtml(item.url)}" class="library-card__link" target="_blank" rel="noopener noreferrer">Open source →</a>`
    : "";

  return `
    <article class="library-card card${item.read ? " library-card--read" : ""}${item.saved ? " library-card--saved" : ""}" data-id="${item.id}">
      <div class="library-card__icon" aria-hidden="true">${icon}</div>
      <div class="library-card__body">
        <h3 class="library-card__title">${escapeHtml(item.title)}</h3>
        <p class="library-card__authors">${escapeHtml(item.authors || "Unknown author")}</p>
        <div class="item__meta">
          <span class="badge badge--subject">${escapeHtml(item.subject || "General")}</span>
          <span class="badge badge--study">${item.type}</span>
          ${item.year ? `<span class="item__note">${escapeHtml(item.year)}</span>` : ""}
          <span class="item__note">${escapeHtml(item.source || "")}</span>
        </div>
        ${url}
      </div>
      <div class="library-card__actions">
        <button type="button" class="btn btn--ghost btn--sm lib-save-btn" data-id="${item.id}">${item.saved ? "Unsave" : "Save"}</button>
        <button type="button" class="btn btn--ghost btn--sm lib-read-btn" data-id="${item.id}">${item.read ? "Unread" : "Mark read"}</button>
        <button type="button" class="item__delete lib-delete-btn" data-id="${item.id}" aria-label="Delete">&times;</button>
      </div>
    </article>
  `;
}

function render() {
  renderStats();
  const filtered = getFilteredItems();

  if (filtered.length === 0) {
    resultsEl.innerHTML = "";
    emptyEl.style.display = "block";
    return;
  }

  emptyEl.style.display = "none";
  resultsEl.innerHTML = filtered.map(renderItem).join("");
}

function handleSearch(e) {
  e.preventDefault();
  searchQuery = searchInput.value;
  logActivity("create", `Searched library: "${searchQuery || "all"}"`);
  render();
  announce(`${getFilteredItems().length} result${getFilteredItems().length === 1 ? "" : "s"} found`);
}

function handleAdd(e) {
  e.preventDefault();
  const title = document.getElementById("lib-title").value.trim();
  if (!title) return;

  libraryItems.unshift({
    id: generateId(),
    title,
    authors: document.getElementById("lib-authors").value.trim(),
    type: document.getElementById("lib-type").value,
    subject: document.getElementById("lib-subject").value.trim(),
    source: document.getElementById("lib-source").value.trim() || "Added by you",
    url: document.getElementById("lib-url").value.trim(),
    year: new Date().getFullYear().toString(),
    saved: true,
    read: false,
    createdAt: new Date().toISOString(),
  });

  saveLibrary(libraryItems);
  logActivity("share", `Added library resource: ${title}`);
  awardXP("library_saved", title, "librarySaved");
  addForm.reset();
  searchQuery = "";
  searchInput.value = "";
  render();
  announce(`${title} added to library`);
}

function handleAction(e) {
  const id = e.target.dataset.id;
  if (!id) return;
  const item = libraryItems.find((i) => i.id === id);
  if (!item) return;

  if (e.target.classList.contains("lib-save-btn")) {
    item.saved = !item.saved;
    saveLibrary(libraryItems);
    if (item.saved) {
      logActivity("share", `Saved ${item.title}`);
      awardXP("library_saved", item.title, "librarySaved");
    }
    render();
    announce(item.saved ? "Saved to reading list" : "Removed from reading list");
    return;
  }

  if (e.target.classList.contains("lib-read-btn")) {
    item.read = !item.read;
    saveLibrary(libraryItems);
    if (item.read) {
      logActivity("complete", `Read ${item.title}`);
      awardXP("library_read", item.title);
    }
    render();
    announce(item.read ? "Marked as read" : "Marked as unread");
    return;
  }

  if (e.target.classList.contains("lib-delete-btn")) {
    libraryItems = libraryItems.filter((i) => i.id !== id);
    saveLibrary(libraryItems);
    render();
    announce(`${item.title} removed`);
  }
}

function init() {
  libraryItems = getOrSeedLibrary();
  render();

  searchForm.addEventListener("submit", handleSearch);
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    render();
  });

  typeFiltersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    activeType = btn.dataset.type;
    typeFiltersEl.querySelectorAll(".filter-btn").forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("filter-btn--active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    render();
  });

  addForm.addEventListener("submit", handleAdd);
  resultsEl.addEventListener("click", handleAction);
}

init();

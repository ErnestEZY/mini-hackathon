let resources = [];
let groupTasks = [];
let squadMessages = [];
let resourceQuery = "";
let resourceCourseFilter = "";
let chatOpen = false;
let lastReadCount = 0;

const resourceListEl = document.getElementById("resource-list");
const resourceEmptyEl = document.getElementById("resource-empty");
const resourceSearchEl = document.getElementById("resource-search");
const resourceCourseFilterEl = document.getElementById("resource-course-filter");
const addResourceForm = document.getElementById("add-resource-form");
const squadColumnsEl = document.getElementById("squad-columns");
const taskEmptyEl = document.getElementById("task-empty");
const addTaskForm = document.getElementById("add-task-form");
const taskDayEl = document.getElementById("task-day");
const statsLabelEl = document.getElementById("stats-label");
const chatOpenBtn = document.getElementById("squad-chat-open");
const chatCloseBtn = document.getElementById("squad-chat-close");
const chatPanel = document.getElementById("squad-chat-panel");
const chatBackdrop = document.getElementById("squad-chat-backdrop");
const chatMessagesEl = document.getElementById("squad-chat-messages");
const chatForm = document.getElementById("squad-chat-form");
const chatInput = document.getElementById("squad-chat-text");
const chatBadgeEl = document.getElementById("squad-chat-badge");

function formatChatTime(iso) {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function renderChatMessages() {
  if (!chatMessagesEl) return;
  const profile = loadUserProfile();

  chatMessagesEl.innerHTML = squadMessages.map((msg) => {
    const isMe = profile?.name === msg.author;
    return `
      <div class="squad-msg${isMe ? " squad-msg--me" : ""}">
        <span class="squad-msg__avatar" aria-hidden="true">${msg.avatar || "👤"}</span>
        <div class="squad-msg__bubble">
          <span class="squad-msg__author">${escapeHtml(msg.author)}</span>
          <p class="squad-msg__text">${escapeHtml(msg.text)}</p>
          <span class="squad-msg__time">${formatChatTime(msg.createdAt)}</span>
        </div>
      </div>
    `;
  }).join("");

  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function updateChatBadge() {
  if (!chatBadgeEl) return;
  const unread = Math.max(0, squadMessages.length - lastReadCount);
  if (!chatOpen && unread > 0) {
    chatBadgeEl.hidden = false;
    chatBadgeEl.textContent = unread > 9 ? "9+" : String(unread);
  } else {
    chatBadgeEl.hidden = true;
  }
}

function openChat() {
  chatOpen = true;
  lastReadCount = squadMessages.length;
  if (chatPanel) {
    chatPanel.hidden = false;
    requestAnimationFrame(() => chatPanel.classList.add("squad-chat-panel--open"));
  }
  if (chatBackdrop) chatBackdrop.hidden = false;
  updateChatBadge();
  renderChatMessages();
  chatInput?.focus();
}

function closeChat() {
  chatOpen = false;
  if (chatPanel) {
    chatPanel.classList.remove("squad-chat-panel--open");
    setTimeout(() => { chatPanel.hidden = true; }, 200);
  }
  if (chatBackdrop) chatBackdrop.hidden = true;
}

function sendChatMessage(text) {
  const profile = loadUserProfile();
  squadMessages.push({
    id: generateId(),
    author: profile?.name || "You",
    avatar: profile?.avatarEmoji || "🎓",
    text,
    createdAt: new Date().toISOString(),
  });
  saveSquadChat(squadMessages);
  renderChatMessages();
  announce("Message sent");
}

function formatDayShort(iso) {
  const date = parseISODate(iso);
  const dayIdx = (date.getDay() + 6) % 7;
  return `${DAY_NAMES_SHORT[dayIdx]} ${date.getDate()}`;
}

function renderStats() {
  const openResources = resources.filter((r) => !r.done).length;
  const weekTasks = groupTasks.filter((t) => isInCurrentWeek(t.dueDate));
  const openTasks = weekTasks.filter((t) => !t.done).length;
  if (statsLabelEl) {
    statsLabelEl.textContent = `${openResources} link${openResources === 1 ? "" : "s"} · ${openTasks} task${openTasks === 1 ? "" : "s"}`;
  }
}

function getFilteredResources() {
  const q = resourceQuery.trim().toLowerCase();
  return resources.filter((r) => {
    if (resourceCourseFilter && r.subject !== resourceCourseFilter) return false;
    if (!q) return true;
    return r.title.toLowerCase().includes(q) || (r.subject || "").toLowerCase().includes(q);
  });
}

function populateCourseFilter() {
  if (!resourceCourseFilterEl) return;
  const subjects = [...new Set(resources.map((r) => r.subject).filter(Boolean))].sort();
  resourceCourseFilterEl.innerHTML = `<option value="">All subjects</option>${subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")}`;
}

function renderResource(resource) {
  const icon = RESOURCE_TYPE_ICONS[resource.type] || RESOURCE_TYPE_ICONS.other;
  const subject = resource.subject ? `<span class="badge badge--subject">${escapeHtml(resource.subject)}</span>` : "";
  const typeBadge = `<span class="badge badge--study">${icon} ${resource.type || "link"}</span>`;
  const uploader = resource.uploadedBy ? `<span class="item__note">by ${escapeHtml(resource.uploadedBy)}</span>` : "";
  const linkClass = resource.done ? " resource-item__link resource-item__link--done" : " resource-item__link";
  const href = resource.url.startsWith("http") ? resource.url : "#";
  return `
    <li class="resource-item${resource.done ? " resource-item--done" : ""}" data-id="${resource.id}">
      <span class="resource-item__type-icon" aria-hidden="true">${icon}</span>
      <input type="checkbox" class="item__checkbox" ${resource.done ? "checked" : ""} aria-label="Mark ${escapeHtml(resource.title)} as reviewed">
      <div class="resource-item__body">
        <a href="${escapeHtml(href)}" class="${linkClass.trim()}" ${resource.url.startsWith("http") ? 'target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(resource.title)}</a>
        <div class="item__meta">${typeBadge}${subject}${uploader}</div>
      </div>
      <button type="button" class="item__delete" aria-label="Delete ${escapeHtml(resource.title)}">&times;</button>
    </li>
  `;
}

function renderResources() {
  const filtered = getFilteredResources();

  if (filtered.length === 0) {
    resourceListEl.innerHTML = "";
    resourceEmptyEl.style.display = "block";
    resourceEmptyEl.textContent = resourceQuery
      ? "No links match your search."
      : "No links yet — add one for your squad.";
    return;
  }

  resourceEmptyEl.style.display = "none";
  resourceListEl.innerHTML = filtered.map(renderResource).join("");
}

function renderTask(task) {
  const noteHtml = task.note ? `<span class="item__note">${escapeHtml(task.note)}</span>` : "";
  const dayLabel = formatDayShort(task.dueDate);
  const urgency = getUrgencyLabel(task.dueDate);
  const urgencyHtml = urgency && !task.done
    ? `<span class="badge ${urgency.class}">${urgency.text}</span>`
    : "";

  return `
    <li class="item${task.done ? " item--done" : ""}" data-id="${task.id}">
      <input type="checkbox" class="item__checkbox" ${task.done ? "checked" : ""} aria-label="Mark ${escapeHtml(task.title)} as done">
      <div class="item__body">
        <div class="item__title">${escapeHtml(task.title)}</div>
        <div class="item__meta">
          <span class="badge badge--class">${dayLabel}</span>
          ${urgencyHtml}
          ${noteHtml}
        </div>
      </div>
      <button type="button" class="item__delete" aria-label="Delete ${escapeHtml(task.title)}">&times;</button>
    </li>
  `;
}

function renderGroupTasks() {
  const weekTasks = groupTasks.filter((t) => isInCurrentWeek(t.dueDate));

  if (weekTasks.length === 0) {
    squadColumnsEl.innerHTML = "";
    taskEmptyEl.style.display = "block";
    return;
  }

  taskEmptyEl.style.display = "none";

  const byAssignee = {};
  weekTasks.forEach((task) => {
    const key = (task.assignee || "").trim() || "Unassigned";
    if (!byAssignee[key]) byAssignee[key] = [];
    byAssignee[key].push(task);
  });

  const names = Object.keys(byAssignee).sort((a, b) => {
    const openA = byAssignee[a].filter((t) => !t.done).length;
    const openB = byAssignee[b].filter((t) => !t.done).length;
    return openB - openA || a.localeCompare(b);
  });

  squadColumnsEl.innerHTML = names.map((name) => {
    const tasks = byAssignee[name].sort((a, b) => Number(a.done) - Number(b.done));
    const open = tasks.filter((t) => !t.done).length;
    const initial = getInitial(name === "Unassigned" ? "?" : name);

    return `
      <div class="squad-column card">
        <div class="squad-column__header">
          <span class="squad-column__avatar" aria-hidden="true">${initial}</span>
          <span class="squad-column__name">${escapeHtml(name)}</span>
          <span class="squad-column__count">${open > 0 ? `${open} open` : "Done"}</span>
        </div>
        <ul class="day-group__items">${tasks.map(renderTask).join("")}</ul>
      </div>
    `;
  }).join("");
}

function render() {
  renderStats();
  renderResources();
  renderGroupTasks();
}

function handleAddResource(e) {
  e.preventDefault();

  const title = document.getElementById("resource-title").value.trim();
  const url = document.getElementById("resource-url").value.trim();
  const subject = document.getElementById("resource-subject").value.trim();
  const type = document.getElementById("resource-type").value;
  const profile = loadUserProfile();

  if (!title || !url) {
    announce("Please enter a title and URL");
    return;
  }

  resources.unshift({
    id: generateId(),
    title,
    url,
    subject,
    type,
    uploadedBy: profile?.name || "You",
    done: false,
    createdAt: new Date().toISOString(),
  });

  saveResources(resources);
  logActivity("share", title);
  awardXP("resource_shared", title, "resourcesShared");
  addResourceForm.reset();
  populateCourseFilter();
  render();
  announce(`${title} saved`);
}

function handleAddTask(e) {
  e.preventDefault();

  const title = document.getElementById("task-title").value.trim();
  const assignee = document.getElementById("task-assignee").value.trim();
  const dueDate = taskDayEl.value;
  const note = document.getElementById("task-note").value.trim();

  if (!title || !assignee) return;

  groupTasks.push({
    id: generateId(),
    title,
    assignee,
    dueDate,
    note,
    done: false,
    createdAt: new Date().toISOString(),
  });

  saveGroupTasks(groupTasks);
  addTaskForm.reset();
  populateDaySelect(taskDayEl);
  render();
  announce(`Task assigned to ${assignee}`);
}

function handleResourceListClick(e) {
  const itemEl = e.target.closest(".resource-item");
  if (!itemEl) return;

  const id = itemEl.dataset.id;

  if (e.target.classList.contains("item__checkbox")) {
    const resource = resources.find((r) => r.id === id);
    if (resource) {
      resource.done = e.target.checked;
      saveResources(resources);
      if (resource.done) {
        logActivity("share", `Reviewed ${resource.title}`);
        awardXP("resource_reviewed", resource.title);
      }
      render();
      announce(resource.done ? `${resource.title} marked reviewed` : `${resource.title} marked not reviewed`);
    }
    return;
  }

  if (e.target.classList.contains("item__delete")) {
    const resource = resources.find((r) => r.id === id);
    resources = resources.filter((r) => r.id !== id);
    saveResources(resources);
    render();
    if (resource) announce(`${resource.title} deleted`);
  }
}

function handleTaskListClick(e) {
  const itemEl = e.target.closest(".item");
  if (!itemEl) return;

  const id = itemEl.dataset.id;

  if (e.target.classList.contains("item__checkbox")) {
    const task = groupTasks.find((t) => t.id === id);
    if (task) {
      task.done = e.target.checked;
      saveGroupTasks(groupTasks);
      if (task.done) {
        logActivity("complete", task.title);
        awardXP("squad_task_done", task.title, "squadDone");
      }
      render();
      announce(task.done ? `${task.title} marked done` : `${task.title} marked not done`);
    }
    return;
  }

  if (e.target.classList.contains("item__delete")) {
    const task = groupTasks.find((t) => t.id === id);
    groupTasks = groupTasks.filter((t) => t.id !== id);
    saveGroupTasks(groupTasks);
    render();
    if (task) announce(`${task.title} deleted`);
  }
}

function init() {
  resources = getOrSeedResources();
  groupTasks = getOrSeedGroup();
  squadMessages = getOrSeedSquadChat();
  lastReadCount = squadMessages.length;
  populateDaySelect(taskDayEl);
  populateCourseFilter();
  render();
  updateChatBadge();

  addResourceForm.addEventListener("submit", handleAddResource);
  addTaskForm.addEventListener("submit", handleAddTask);
  resourceListEl.addEventListener("click", handleResourceListClick);
  squadColumnsEl.addEventListener("click", handleTaskListClick);

  chatOpenBtn?.addEventListener("click", openChat);
  chatCloseBtn?.addEventListener("click", closeChat);
  chatBackdrop?.addEventListener("click", closeChat);

  chatForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    sendChatMessage(text);
    chatInput.value = "";
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && chatOpen) closeChat();
  });

  if (resourceSearchEl) {
    resourceSearchEl.addEventListener("input", () => {
      resourceQuery = resourceSearchEl.value;
      renderResources();
    });
  }

  if (resourceCourseFilterEl) {
    resourceCourseFilterEl.addEventListener("change", () => {
      resourceCourseFilter = resourceCourseFilterEl.value;
      renderResources();
    });
  }
}

init();

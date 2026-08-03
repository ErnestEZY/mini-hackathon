let blocks = [];

const studyListEl = document.getElementById("study-list");
const addFormEl = document.getElementById("add-form");
const dayInputEl = document.getElementById("day-input");
const statsLabelEl = document.getElementById("stats-label");
const durationSelector = document.getElementById("duration-selector");
const durationInput = document.getElementById("duration-input");

const pomodoroTimeDisplay = document.getElementById("pomodoro-time-display");
const pomodoroStateLabel = document.getElementById("pomodoro-state-label");
const pomodoroActiveTitle = document.getElementById("pomodoro-active-title");
const pomodoroStartBtn = document.getElementById("pomodoro-start-btn");
const pomodoroResetBtn = document.getElementById("pomodoro-reset-btn");

let timeLeft = 25 * 60;
let totalTime = 25 * 60;
let timerId = null;
let isRunning = false;
let activeBlockId = null;

function updateTimerDisplay() {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  if (pomodoroTimeDisplay) {
    pomodoroTimeDisplay.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
}

function tick() {
  if (timeLeft > 0) {
    timeLeft--;
    updateTimerDisplay();
  } else {
    clearInterval(timerId);
    timerId = null;
    isRunning = false;
    if (pomodoroStartBtn) {
      pomodoroStartBtn.textContent = "Start";
      pomodoroStartBtn.className = "pomodoro-btn pomodoro-btn--start";
    }
    if (pomodoroStateLabel) pomodoroStateLabel.textContent = "Done";

    if (activeBlockId) {
      const block = blocks.find((b) => b.id === activeBlockId);
      if (block) {
        block.done = true;
        saveToStorage(STORAGE_KEYS.study, blocks);
        render();
        logActivity("complete", `Focus: ${block.title}`);
        awardXP("study_done", block.title, "studyDone");
        announce(`Focus block "${block.title}" completed`);
      }
    } else {
      announce("Timer complete");
    }
  }
}

function toggleTimer() {
  if (isRunning) {
    clearInterval(timerId);
    timerId = null;
    isRunning = false;
    if (pomodoroStartBtn) {
      pomodoroStartBtn.textContent = "Resume";
      pomodoroStartBtn.className = "pomodoro-btn pomodoro-btn--start";
    }
    if (pomodoroStateLabel) pomodoroStateLabel.textContent = "Paused";
    announce("Timer paused");
  } else {
    isRunning = true;
    timerId = setInterval(tick, 1000);
    if (pomodoroStartBtn) {
      pomodoroStartBtn.textContent = "Pause";
      pomodoroStartBtn.className = "pomodoro-btn pomodoro-btn--pause";
    }
    if (pomodoroStateLabel) pomodoroStateLabel.textContent = "Focusing";
    announce("Timer started");
  }
}

function resetTimer() {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;

  if (pomodoroStartBtn) {
    pomodoroStartBtn.textContent = "Start";
    pomodoroStartBtn.className = "pomodoro-btn pomodoro-btn--start";
  }
  if (pomodoroStateLabel) pomodoroStateLabel.textContent = "Ready";

  if (activeBlockId) {
    const block = blocks.find((b) => b.id === activeBlockId);
    timeLeft = block ? block.duration * 60 : 25 * 60;
  } else {
    timeLeft = 25 * 60;
  }
  totalTime = timeLeft;
  updateTimerDisplay();
  announce("Timer reset");
}

function selectBlockForPomodoro(id) {
  const block = blocks.find((b) => b.id === id);
  if (!block) return;

  activeBlockId = id;
  clearInterval(timerId);
  timerId = null;
  isRunning = false;

  timeLeft = block.duration * 60;
  totalTime = timeLeft;

  if (pomodoroActiveTitle) pomodoroActiveTitle.textContent = block.title;
  if (pomodoroStartBtn) {
    pomodoroStartBtn.textContent = "Start";
    pomodoroStartBtn.className = "pomodoro-btn pomodoro-btn--start";
  }
  if (pomodoroStateLabel) pomodoroStateLabel.textContent = "Ready";

  updateTimerDisplay();

  document.querySelectorAll("#study-list .item").forEach((el) => {
    el.classList.toggle("is-selected", el.dataset.id === id);
  });

  if (sosSubjectEl) sosSubjectEl.value = block.title;

  announce(`Selected: ${block.title}`);
}

function renderStats(weekBlocks) {
  const totalMins = weekBlocks.reduce((sum, b) => sum + (b.done ? 0 : b.duration), 0);
  const done = weekBlocks.filter((b) => b.done).length;
  if (statsLabelEl) statsLabelEl.textContent = `${totalMins} min planned · ${done} done`;
}

function renderBlock(block) {
  const isSelected = activeBlockId === block.id ? " is-selected" : "";
  return `
    <li class="item${block.done ? " item--done" : ""}${isSelected}" data-id="${block.id}">
      <input type="checkbox" class="item__checkbox" ${block.done ? "checked" : ""} aria-label="Mark ${escapeHtml(block.title)} as done">
      <div class="item__body">
        <div class="item__title">${escapeHtml(block.title)}</div>
        <div class="item__meta">
          <span class="badge badge--study">${block.duration} min</span>
        </div>
      </div>
      <button type="button" class="item__delete" aria-label="Delete ${escapeHtml(block.title)}">&times;</button>
    </li>
  `;
}

function render() {
  const weekDays = getWeekDays();
  const weekBlocks = blocks.filter((b) => isInCurrentWeek(b.day));

  renderStats(weekBlocks);

  const html = weekDays
    .map((day) => {
      const dayBlocks = weekBlocks
        .filter((b) => b.day === day.iso)
        .sort((a, b) => Number(a.done) - Number(b.done));

      const todayBadge = isToday(day.iso) ? '<span class="day-group__badge">Today</span>' : "";
      const todayClass = isToday(day.iso) ? " day-group--today" : "";

      const itemsHtml =
        dayBlocks.length > 0
          ? `<ul class="day-group__items">${dayBlocks.map(renderBlock).join("")}</ul>`
          : `<p class="day-group__empty">Free block — schedule a session?</p>`;

      return `
        <div class="day-group card${todayClass}" id="day-${day.iso}">
          <div class="day-group__header">${day.name}${todayBadge}</div>
          ${itemsHtml}
        </div>
      `;
    })
    .join("");

  studyListEl.innerHTML = html;
}

function handleAdd(e) {
  e.preventDefault();

  const title = document.getElementById("title-input").value.trim();
  const day = dayInputEl.value;
  const duration = parseInt(durationInput.value, 10);

  if (!title) return;

  const newId = generateId();
  blocks.push({
    id: newId,
    title,
    day,
    duration,
    done: false,
    createdAt: new Date().toISOString(),
  });

  saveToStorage(STORAGE_KEYS.study, blocks);
  addFormEl.reset();

  if (durationSelector) {
    durationSelector.querySelectorAll(".segmented__btn").forEach((c) => {
      c.classList.toggle("is-selected", parseInt(c.dataset.duration, 10) === 60);
    });
    durationInput.value = "60";
  }

  populateDaySelect(dayInputEl);
  render();
  selectBlockForPomodoro(newId);
  announce(`${title} added`);
}

function handleListClick(e) {
  const itemEl = e.target.closest(".item");
  if (!itemEl) return;

  const id = itemEl.dataset.id;

  if (e.target.classList.contains("item__checkbox")) {
    const block = blocks.find((b) => b.id === id);
    if (block) {
      block.done = e.target.checked;
      saveToStorage(STORAGE_KEYS.study, blocks);
      if (block.done) {
        logActivity("complete", `Study: ${block.title}`);
        awardXP("study_done", block.title, "studyDone");
      }
      render();
      announce(block.done ? `${block.title} marked done` : `${block.title} marked not done`);
    }
    return;
  }

  if (e.target.classList.contains("item__delete")) {
    const block = blocks.find((b) => b.id === id);
    blocks = blocks.filter((b) => b.id !== id);
    saveToStorage(STORAGE_KEYS.study, blocks);

    if (activeBlockId === id) {
      activeBlockId = null;
      resetTimer();
      if (pomodoroActiveTitle) pomodoroActiveTitle.textContent = "Select a block to focus on";
    }

    render();
    if (block) announce(`${block.title} deleted`);
    return;
  }

  selectBlockForPomodoro(id);
}

function initDurationSelector() {
  if (!durationSelector || !durationInput) return;

  durationSelector.addEventListener("click", (e) => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;

    durationSelector.querySelectorAll(".segmented__btn").forEach((c) => c.classList.remove("is-selected"));
    btn.classList.add("is-selected");
    durationInput.value = btn.dataset.duration;
  });
}

const sosChatEl = document.getElementById("sos-chat");
const sosChatForm = document.getElementById("sos-chat-form");
const sosInputEl = document.getElementById("sos-input");
const sosSubjectEl = document.getElementById("sos-subject");
const sosHoursEl = document.getElementById("sos-hours");
const sosUploadPanel = document.getElementById("sos-upload-panel");
const sosUploadTitle = document.getElementById("sos-upload-title");
const sosUploadUrl = document.getElementById("sos-upload-url");
const sosUploadFile = document.getElementById("sos-upload-file");
const sosUploadSubmit = document.getElementById("sos-upload-submit");

let sosChatHistory = [];
let sosPendingAction = null;

function getSOSSubject() {
  return sosSubjectEl?.value.trim() || "General study";
}

function scrollSOSChat() {
  if (sosChatEl) sosChatEl.scrollTop = sosChatEl.scrollHeight;
}

function renderSOSMessage(msg) {
  const isUser = msg.role === "user";
  const extraClass = msg.variant ? ` sos-msg--${msg.variant}` : "";
  return `
    <div class="sos-msg sos-msg--${isUser ? "user" : "assistant"}${extraClass}">
      ${!isUser ? '<span class="sos-msg__avatar" aria-hidden="true">🤖</span>' : ""}
      <div class="sos-msg__bubble">${msg.html}</div>
    </div>
  `;
}

function renderSOSChat() {
  if (!sosChatEl) return;
  sosChatEl.innerHTML = sosChatHistory.map(renderSOSMessage).join("");
  scrollSOSChat();
}

function appendSOSMessage(role, html, variant) {
  sosChatHistory.push({ role, html, variant, ts: Date.now() });
  if (sosChatHistory.length > 40) sosChatHistory.shift();
  renderSOSChat();
}

function appendSOSUser(text) {
  appendSOSMessage("user", escapeHtml(text));
}

function appendSOSAssistant(html, variant) {
  appendSOSMessage("assistant", html, variant);
}

function simulateSOSTyping(callback, delay = 450) {
  appendSOSAssistant('<span class="sos-typing">Thinking…</span>');
  setTimeout(() => {
    sosChatHistory.pop();
    callback();
    renderSOSChat();
  }, delay);
}

function extractHighlights(text) {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const keywords = /\b(exam|important|must|key|formula|theorem|definition|remember|note|critical|always|never|therefore|because|summary|main|concept)\b/i;

  const scored = sentences.map((s) => ({
    text: s,
    score: (keywords.test(s) ? 2 : 0) + (s.length < 120 ? 1 : 0) + (/\d/.test(s) ? 1 : 0),
  }));

  scored.sort((a, b) => b.score - a.score);
  const picks = scored.filter((s) => s.score > 0).slice(0, 5);
  const fallback = sentences.slice(0, 4).map((s) => ({ text: s, score: 0 }));

  return (picks.length ? picks : fallback).map((s) => s.text);
}

function highlightNoteHtml(notes) {
  return notes
    .map((n) => `<li><mark class="sos-highlight">${escapeHtml(n)}</mark></li>`)
    .join("");
}

function generateReportHtml(subject, topic) {
  const focus = topic || subject;
  const problemLower = focus.toLowerCase();
  let topics = ["Core concepts", "Practice problems", "Common exam traps"];

  if (/algorithm|code|sort|program/.test(problemLower)) {
    topics = ["Time & space complexity", "Tracing & pseudocode", "Past paper patterns"];
  } else if (/math|calculus|equation/.test(problemLower)) {
    topics = ["Key formulas", "Worked examples", "Typical mistake patterns"];
  } else if (/essay|write|literature/.test(problemLower)) {
    topics = ["Thesis & structure", "Evidence & quotes", "Conclusion checklist"];
  }

  return `
    <p class="sos-msg__lead"><strong>Study report — ${escapeHtml(subject)}</strong></p>
    <p class="sos-msg__meta">Generated ${new Date().toLocaleDateString()} · focus: ${escapeHtml(focus.slice(0, 60))}</p>
    <div class="sos-report">
      <section class="sos-report__block">
        <h4>Summary</h4>
        <p>Priority review for <strong>${escapeHtml(subject)}</strong>. Concentrate on high-weight topics and active recall — not passive re-reading.</p>
      </section>
      <section class="sos-report__block">
        <h4>Key topics</h4>
        <ul>${topics.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
      </section>
      <section class="sos-report__block">
        <h4>Recommended next steps</h4>
        <ol>
          <li>Skim syllabus — star anything worth 15%+ of marks</li>
          <li>Do one timed practice set under exam conditions</li>
          <li>Build a one-page cheat sheet of formulas / definitions</li>
        </ol>
      </section>
    </div>
    <button type="button" class="btn btn--ghost btn--sm sos-inline-btn" data-action="add-block">Add 60-min review block</button>
  `;
}

function generateCramPlanHtml(subject, hours, problem) {
  const plan = generateStudySOS(subject, hours, problem);
  return `
    <p class="sos-msg__lead"><strong>${escapeHtml(subject)}</strong> — ${plan.focusLine}</p>
    <p class="sos-msg__meta">Cram window: ~${hours} hours</p>
    <h4 class="sos-plan-heading">Your plan</h4>
    <ol class="sos-plan-list">${plan.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
    <h4 class="sos-plan-heading">Topic tips</h4>
    <ul class="sos-plan-list">${plan.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
    <button type="button" class="btn btn--ghost btn--sm sos-inline-btn" data-action="add-block">Add 60-min block to plan</button>
  `;
}

function generateStudySOS(subject, hours, problem) {
  const h = parseInt(hours, 10);
  const problemLower = (problem || "").toLowerCase();
  const steps = [];

  if (h <= 3) {
    steps.push("Stop trying to learn everything — pick the 3 highest-weight topics only.");
    steps.push("Skim lecture slides and write one formula or rule per slide on a single page.");
    steps.push("Do 2–3 past paper questions; check answers immediately, don't batch them.");
    steps.push("Take a 10-minute break, then re-read your one-page cheat sheet out loud.");
  } else if (h <= 6) {
    steps.push("List every topic on the syllabus — star the ones worth the most marks.");
    steps.push("Spend 40% of time on starred topics: read notes, then practice one question each.");
    steps.push("Spend 30% on weak spots you mentioned — look up one worked example only.");
    steps.push("Spend 30% on a timed mini-mock (30–45 min) using past papers.");
  } else if (h <= 12) {
    steps.push("Block time: 50 min study / 10 min break. No phone during blocks.");
    steps.push("Round 1 — review all lecture slides and summarise each chapter in 5 bullet points.");
    steps.push("Round 2 — practice problems for topics you're unsure about.");
    steps.push("Round 3 — full past paper under exam conditions, then mark and fix gaps.");
    steps.push("Sleep at least 6 hours — cramming all night hurts recall more than it helps.");
  } else {
    steps.push("Day 1 AM — map the full syllabus and rank topics by exam weight and your confidence.");
    steps.push("Day 1 PM — deep study on your 2 weakest high-weight topics.");
    steps.push("Day 2 AM — practice papers and flashcards for formulas/definitions.");
    steps.push("Day 2 PM — light review only; explain key concepts out loud to an imaginary friend.");
    steps.push("Exam eve — stop by 9 PM. Pack bag, set 2 alarms, sleep.");
  }

  const tips = [];
  if (/algorithm|code|program|sort|loop|function/.test(problemLower)) {
    tips.push("Trace one example by hand on paper — don't just read the solution.");
    tips.push("Write pseudocode before code; examiners reward clear logic.");
  } else if (/math|calculus|equation|formula/.test(problemLower)) {
    tips.push("Memorise 5 core formulas; derive the rest if needed.");
    tips.push("Do one problem per formula type — pattern recognition beats volume.");
  } else if (/essay|write|literature|philosophy/.test(problemLower)) {
    tips.push("Build a 3-point outline first — intro, 2 arguments, conclusion.");
    tips.push("Quote one key passage per argument; paraphrase the rest.");
  } else {
    tips.push("Teach the topic to yourself in 2 minutes — gaps = what to study next.");
    tips.push("Use the Pomodoro timer above for focused 25-min sprints.");
  }

  const focusLine = problem.trim()
    ? `Based on "${problem.trim().slice(0, 80)}${problem.length > 80 ? "…" : ""}", focus on the core concept first.`
    : "Start with what the exam covers most — ignore nice-to-know extras for now.";

  return { steps, tips, focusLine };
}

function saveHighlightedNotes(subject, sourceText, highlights) {
  const notes = getOrSeedSOSNotes();
  notes.unshift({
    id: generateId(),
    subject,
    source: sourceText.slice(0, 200),
    highlights,
    createdAt: new Date().toISOString(),
  });
  if (notes.length > 30) notes.length = 30;
  saveSOSNotes(notes);
}

function addSOSStudyBlock(subject) {
  const newId = generateId();
  blocks.push({
    id: newId,
    title: `SOS: ${subject}`,
    day: toISODate(new Date()),
    duration: 60,
    done: false,
    createdAt: new Date().toISOString(),
  });
  saveToStorage(STORAGE_KEYS.study, blocks);
  render();
  selectBlockForPomodoro(newId);
  announce("60-min SOS block added to today");
}

function uploadSOSResource(title, url, type) {
  const resources = getOrSeedResources();
  const profile = loadUserProfile();
  resources.unshift({
    id: generateId(),
    title,
    url: url || "#",
    subject: getSOSSubject().split(" ")[0] || "General",
    type: type || "link",
    uploadedBy: profile?.name || "You",
    done: false,
    createdAt: new Date().toISOString(),
  });
  saveResources(resources);
  logActivity("share", `SOS uploaded: ${title}`);
  awardXP("resource_shared", title, "resourcesShared");
}

function handleSOSShortcut(shortcut) {
  const subject = getSOSSubject();

  if (shortcut === "report") {
    appendSOSUser("Generate a study report");
    simulateSOSTyping(() => {
      appendSOSAssistant(generateReportHtml(subject, sosInputEl?.value.trim()), "report");
      logActivity("create", `SOS report: ${subject}`);
      pushNotification("study", `Report ready — ${subject}`, "Your study summary is in Study SOS chat.");
    });
    return;
  }

  if (shortcut === "upload") {
    appendSOSUser("Upload a resource");
    appendSOSAssistant(
      "Share a link or file with your squad. Fill in the panel below — I'll add it to <strong>Squad Hub</strong> for everyone.",
      "upload"
    );
    if (sosUploadPanel) {
      sosUploadPanel.hidden = false;
      sosUploadTitle?.focus();
    }
    return;
  }

  if (shortcut === "highlight") {
    sosPendingAction = "highlight";
    appendSOSAssistant(
      "Paste your notes or lecture text in the chat box below — I'll pull out the <mark class=\"sos-highlight\">key points</mark> and save them for you.",
      "highlight"
    );
    sosInputEl?.focus();
    return;
  }

  if (shortcut === "cram") {
    appendSOSUser("Create a cram plan");
    const hours = sosHoursEl?.value || "12";
    simulateSOSTyping(() => {
      appendSOSAssistant(generateCramPlanHtml(subject, hours, sosInputEl?.value.trim() || ""), "cram");
      logActivity("create", `Study SOS: ${subject}`);
      pushNotification("study", `SOS plan ready — ${subject}`, `Cram plan for ${hours} hours.`);
    });
  }
}

function handleSOSChatSubmit(e) {
  e.preventDefault();
  const text = sosInputEl?.value.trim();
  if (!text) return;

  appendSOSUser(text);
  sosInputEl.value = "";

  const subject = getSOSSubject();

  if (sosPendingAction === "highlight" || text.length > 80) {
    sosPendingAction = null;
    simulateSOSTyping(() => {
      const highlights = extractHighlights(text);
      saveHighlightedNotes(subject, text, highlights);
      appendSOSAssistant(`
        <p class="sos-msg__lead">✨ <strong>Key notes highlighted</strong> — saved for ${escapeHtml(subject)}</p>
        <ul class="sos-highlight-list">${highlightNoteHtml(highlights)}</ul>
        <p class="sos-msg__meta">${highlights.length} point${highlights.length === 1 ? "" : "s"} extracted · stored locally</p>
      `, "highlight");
      logActivity("create", `SOS highlighted notes: ${subject}`);
      announce("Key notes highlighted and saved");
    }, 600);
    return;
  }

  simulateSOSTyping(() => {
    const reply = text.toLowerCase().includes("report")
      ? generateReportHtml(subject, text)
      : text.toLowerCase().includes("cram") || text.toLowerCase().includes("plan")
        ? generateCramPlanHtml(subject, sosHoursEl?.value || "12", text)
        : `<p>Got it. For <strong>${escapeHtml(subject)}</strong>, try the shortcuts above:</p>
           <ul class="sos-tip-list">
             <li><strong>📄 Report</strong> — structured study summary</li>
             <li><strong>📎 Upload</strong> — share resources to Squad Hub</li>
             <li><strong>✨ Key notes</strong> — paste text to highlight essentials</li>
             <li><strong>🆘 Cram plan</strong> — last-minute schedule</li>
           </ul>`;
    appendSOSAssistant(reply);
  });
}

function handleSOSUploadSubmit() {
  const title = sosUploadTitle?.value.trim();
  const url = sosUploadUrl?.value.trim();
  const file = sosUploadFile?.files?.[0];

  const finalTitle = title || file?.name || "Uploaded resource";
  if (!finalTitle) {
    announce("Add a title or pick a file");
    return;
  }

  let resourceUrl = url || "#";
  let resourceType = "link";

  if (file) {
    resourceUrl = file.name;
    resourceType = file.name.endsWith(".pdf") ? "pdf" : file.name.match(/ppt|pptx/i) ? "slides" : "doc";
  }

  uploadSOSResource(finalTitle, resourceUrl, resourceType);

  if (sosUploadPanel) sosUploadPanel.hidden = true;
  if (sosUploadTitle) sosUploadTitle.value = "";
  if (sosUploadUrl) sosUploadUrl.value = "";
  if (sosUploadFile) sosUploadFile.value = "";

  appendSOSAssistant(`
    <p class="sos-msg__lead">📎 <strong>Resource saved!</strong></p>
    <p>"${escapeHtml(finalTitle)}" is now in <a href="${pageHref("squad.html")}">Squad Hub</a> for your squad.</p>
  `, "upload");
  announce("Resource uploaded to Squad Hub");
}

function initSOSChat() {
  if (!sosChatEl) return;

  appendSOSAssistant(`
    <p>Hey — I'm your <strong>Study SOS</strong> assistant. Set a subject above, then use shortcuts or just ask me anything.</p>
    <p class="sos-msg__meta">Try: generate a report, upload slides, or paste notes to highlight key points.</p>
  `);

  document.querySelectorAll(".sos-shortcut").forEach((btn) => {
    btn.addEventListener("click", () => handleSOSShortcut(btn.dataset.shortcut));
  });

  sosChatForm?.addEventListener("submit", handleSOSChatSubmit);
  sosUploadSubmit?.addEventListener("click", handleSOSUploadSubmit);

  sosUploadFile?.addEventListener("change", () => {
    const file = sosUploadFile.files?.[0];
    if (file && sosUploadTitle && !sosUploadTitle.value.trim()) {
      sosUploadTitle.value = file.name.replace(/\.[^.]+$/, "");
    }
  });

  sosChatEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='add-block']")) {
      addSOSStudyBlock(getSOSSubject());
    }
  });

  if (activeBlockId) {
    const block = blocks.find((b) => b.id === activeBlockId);
    if (block && sosSubjectEl && !sosSubjectEl.value) {
      sosSubjectEl.value = block.title;
    }
  }
}

function init() {
  blocks = getOrSeedStudy();
  populateDaySelect(dayInputEl);
  initDurationSelector();
  render();

  addFormEl.addEventListener("submit", handleAdd);
  studyListEl.addEventListener("click", handleListClick);

  if (pomodoroStartBtn) pomodoroStartBtn.addEventListener("click", toggleTimer);
  if (pomodoroResetBtn) pomodoroResetBtn.addEventListener("click", resetTimer);
  initSOSChat();

  updateTimerDisplay();
}

init();

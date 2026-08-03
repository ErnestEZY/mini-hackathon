let feedbackItems = [];

const statsLabelEl = document.getElementById("stats-label");
const faqListEl = document.getElementById("faq-list");
const feedbackListEl = document.getElementById("feedback-list");
const feedbackEmptyEl = document.getElementById("feedback-empty");
const feedbackForm = document.getElementById("feedback-form");
const categorySelect = document.getElementById("feedback-category");

function populateCategories() {
  if (!categorySelect) return;
  categorySelect.innerHTML = Object.entries(FEEDBACK_CATEGORIES)
    .map(([key, cat]) => `<option value="${key}">${escapeHtml(cat.label)}</option>`)
    .join("");
}

function renderFAQ() {
  if (!faqListEl) return;
  faqListEl.innerHTML = FEEDBACK_FAQ.map((item, i) => `
    <details class="feedback-faq__item">
      <summary class="feedback-faq__question">${escapeHtml(item.q)}</summary>
      <p class="feedback-faq__answer">${escapeHtml(item.a)}</p>
    </details>
  `).join("");
}

function renderFeedbackItem(item) {
  const cat = FEEDBACK_CATEGORIES[item.category] || FEEDBACK_CATEGORIES.general;
  const isAnswered = item.status === "answered";
  const statusBadge = isAnswered
    ? `<span class="badge badge--social">Answered</span>`
    : `<span class="badge badge--class">Pending</span>`;

  return `
    <article class="feedback-item${isAnswered ? " feedback-item--answered" : ""}" data-id="${item.id}">
      <div class="feedback-item__header">
        <span class="feedback-item__icon" aria-hidden="true">${cat.icon}</span>
        <div class="feedback-item__meta">
          <h4 class="feedback-item__subject">${escapeHtml(item.subject)}</h4>
          <div class="item__meta">
            <span class="badge badge--subject">${escapeHtml(cat.label)}</span>
            ${statusBadge}
            <span class="item__note">${formatActivityTime(item.createdAt)}</span>
          </div>
        </div>
      </div>
      <p class="feedback-item__message">${escapeHtml(item.message)}</p>
      ${item.response ? `
        <div class="feedback-item__response">
          <span class="feedback-item__response-label">University reply</span>
          <p>${escapeHtml(item.response)}</p>
        </div>
      ` : ""}
      <button type="button" class="item__delete feedback-delete-btn" aria-label="Delete submission">&times;</button>
    </article>
  `;
}

function renderFeedbackList() {
  const open = feedbackItems.filter((f) => f.status !== "answered").length;
  if (statsLabelEl) {
    statsLabelEl.textContent = `${feedbackItems.length} submission${feedbackItems.length === 1 ? "" : "s"} · ${open} pending`;
  }

  if (feedbackItems.length === 0) {
    feedbackListEl.innerHTML = "";
    feedbackEmptyEl.hidden = false;
    return;
  }

  feedbackEmptyEl.hidden = true;
  feedbackListEl.innerHTML = feedbackItems
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(renderFeedbackItem)
    .join("");
}

function handleSubmit(e) {
  e.preventDefault();

  const category = categorySelect.value;
  const subject = document.getElementById("feedback-subject").value.trim();
  const message = document.getElementById("feedback-message").value.trim();

  if (!subject || !message) return;

  feedbackItems.unshift({
    id: generateId(),
    category,
    subject,
    message,
    status: "pending",
    response: "",
    createdAt: new Date().toISOString(),
    respondedAt: null,
  });

  saveFeedback(feedbackItems);
  logActivity("create", `Submitted feedback: ${subject}`);
  awardXP("feedback_sent", subject);
  feedbackForm.reset();
  populateCategories();
  renderFeedbackList();
  announce("Feedback submitted — we'll get back to you soon");
}

function init() {
  feedbackItems = getOrSeedFeedback();
  populateCategories();
  renderFAQ();
  renderFeedbackList();

  feedbackForm.addEventListener("submit", handleSubmit);

  feedbackListEl.addEventListener("click", (e) => {
    if (!e.target.classList.contains("feedback-delete-btn")) return;
    const itemEl = e.target.closest(".feedback-item");
    const id = itemEl.dataset.id;
    feedbackItems = feedbackItems.filter((f) => f.id !== id);
    saveFeedback(feedbackItems);
    renderFeedbackList();
    announce("Submission removed");
  });
}

init();

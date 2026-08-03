let billingItems = [];
let activeFilter = "all";

const billingListEl = document.getElementById("billing-list");
const billingEmptyEl = document.getElementById("billing-empty");
const billingFiltersEl = document.getElementById("billing-filters");
const billingSummaryEl = document.getElementById("billing-summary");
const statsLabelEl = document.getElementById("stats-label");

const STATUS_LABELS = { paid: "Paid", pending: "Pending", overdue: "Overdue" };
const STATUS_BADGE = {
  paid: "badge--social",
  pending: "badge--class",
  overdue: "badge--assignment",
};

function formatMoney(amount) {
  return `$${amount.toLocaleString()}`;
}

function formatDueDate(iso) {
  const date = parseISODate(iso);
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function getFilteredBilling() {
  if (activeFilter === "all") return billingItems;
  return billingItems.filter((b) => b.status === activeFilter);
}

function renderSummary() {
  const total = billingItems.reduce((sum, b) => sum + b.amount, 0);
  const paid = billingItems.filter((b) => b.status === "paid").reduce((sum, b) => sum + b.amount, 0);
  const outstanding = billingItems
    .filter((b) => b.status === "pending" || b.status === "overdue")
    .reduce((sum, b) => sum + b.amount, 0);
  const pendingCount = billingItems.filter((b) => b.status === "pending" || b.status === "overdue").length;

  if (statsLabelEl) {
    statsLabelEl.textContent = `${billingItems.length} subjects · ${formatMoney(outstanding)} outstanding`;
  }

  billingSummaryEl.innerHTML = `
    <div class="stat-card card">
      <span class="stat-card__label">Semester total</span>
      <span class="stat-card__value">${formatMoney(total)}</span>
      <span class="stat-card__sub">${billingItems.length} subjects</span>
    </div>
    <div class="stat-card card stat-card--highlight">
      <span class="stat-card__label">Paid</span>
      <span class="stat-card__value">${formatMoney(paid)}</span>
      <span class="stat-card__sub">${billingItems.filter((b) => b.status === "paid").length} settled</span>
    </div>
    <div class="stat-card card${outstanding > 0 ? " stat-card--warn" : ""}">
      <span class="stat-card__label">Outstanding</span>
      <span class="stat-card__value">${formatMoney(outstanding)}</span>
      <span class="stat-card__sub">${pendingCount} due</span>
    </div>
  `;
}

function renderBillingItem(item) {
  const badgeClass = STATUS_BADGE[item.status] || "badge--class";
  const dueLabel = item.status === "paid"
    ? `Paid ${item.paidAt ? formatActivityTime(item.paidAt) : ""}`
    : `Due ${formatDueDate(item.dueDate)}`;

  return `
    <article class="billing-card card billing-card--${item.status}" data-id="${item.id}">
      <div class="billing-card__main">
        <div class="billing-card__top">
          <h3 class="billing-card__course">${escapeHtml(item.course)}</h3>
          <span class="billing-card__amount">${formatMoney(item.amount)}</span>
        </div>
        <p class="billing-card__title">${escapeHtml(item.title)}</p>
        <div class="item__meta">
          <span class="badge ${badgeClass}">${STATUS_LABELS[item.status] || item.status}</span>
          <span class="item__note">${dueLabel}</span>
        </div>
      </div>
      <div class="billing-card__actions">
        ${item.status !== "paid"
          ? `<button type="button" class="btn btn--sm btn--billing pay-btn" data-id="${item.id}">Mark paid</button>`
          : `<span class="billing-card__paid-icon" aria-hidden="true">✓</span>`}
      </div>
    </article>
  `;
}

function renderBilling() {
  renderSummary();
  const filtered = getFilteredBilling();

  if (filtered.length === 0) {
    billingListEl.innerHTML = "";
    billingEmptyEl.style.display = "block";
    return;
  }

  billingEmptyEl.style.display = "none";
  billingListEl.innerHTML = filtered.map(renderBillingItem).join("");
}

function markPaid(id) {
  const item = billingItems.find((b) => b.id === id);
  if (!item || item.status === "paid") return;
  item.status = "paid";
  item.paidAt = new Date().toISOString();
  saveBilling(billingItems);
  logActivity("complete", `Paid ${item.course} fee (${formatMoney(item.amount)})`);
  awardXP("billing_paid", item.course);
  renderBilling();
  announce(`${item.course} marked as paid`);
}

function init() {
  billingItems = getOrSeedBilling();
  renderBilling();

  billingFiltersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    billingFiltersEl.querySelectorAll(".filter-btn").forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("filter-btn--active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    renderBilling();
  });

  billingListEl.addEventListener("click", (e) => {
    if (e.target.classList.contains("pay-btn")) markPaid(e.target.dataset.id);
  });
}

init();

const greetingEl = document.getElementById("dashboard-greeting");
const weekEl = document.getElementById("dashboard-week");

if (weekEl) weekEl.textContent = formatWeekLabel();

const user = getCurrentUser();
const dashProfile = loadUserProfile();
const name = dashProfile?.name || user?.name;

if (greetingEl && name) {
  greetingEl.textContent = `${getGreeting()}, ${name}`;
} else if (greetingEl) {
  greetingEl.textContent = getGreeting();
}

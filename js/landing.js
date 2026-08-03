const landingWeekLabel = document.getElementById("landing-week-label");
if (landingWeekLabel) {
  landingWeekLabel.textContent = formatWeekLabel();
}

const user = getCurrentUser();
if (user) {
  const appHome = pageHref("dashboard.html");
  document.querySelectorAll('a[href="pages/login.html"]').forEach((link) => {
    link.href = appHome;
    if (link.classList.contains("btn--hero")) {
      link.textContent = "Go to dashboard";
    } else if (link.classList.contains("btn--sm")) {
      link.textContent = "Dashboard";
    }
  });
}

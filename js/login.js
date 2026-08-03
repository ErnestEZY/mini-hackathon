const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const emailInput = document.getElementById("login-email");
const passwordInput = document.getElementById("login-password");

const DEMO_ACCOUNTS = {
  alex: { email: "alex@surviveuni.edu", password: "student123", name: "Alex Mercer" },
  sam: { email: "sam@surviveuni.edu", password: "squad456", name: "Sam Chen" },
};

function attemptLogin(email, password) {
  const session = loginUser(email, password);
  if (!session) {
    if (loginError) loginError.hidden = false;
    announce("Sign in failed");
    return false;
  }

  if (loginError) loginError.hidden = true;
  pushNotification("profile", `Welcome back, ${session.name}!`, "Your campus survival dashboard is ready.");
  announce(`Welcome, ${session.name}`);
  window.location.href = "dashboard.html";
  return true;
}

function loginWithDemo(key) {
  const account = DEMO_ACCOUNTS[key];
  if (!account) return;
  if (emailInput) emailInput.value = account.email;
  if (passwordInput) passwordInput.value = account.password;
  attemptLogin(account.email, account.password);
}

if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    attemptLogin(emailInput.value, passwordInput.value);
  });
}

document.querySelectorAll(".login-demo__btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    attemptLogin(btn.dataset.email, btn.dataset.password);
  });
});

if (getCurrentUser()) {
  window.location.href = "dashboard.html";
} else {
  const params = new URLSearchParams(window.location.search);
  const demoKey = params.get("demo");
  if (demoKey && DEMO_ACCOUNTS[demoKey]) {
    loginWithDemo(demoKey);
  } else if (emailInput && passwordInput) {
    emailInput.value = DEMO_ACCOUNTS.alex.email;
    passwordInput.value = DEMO_ACCOUNTS.alex.password;
  }
}

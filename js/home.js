const setupForm = document.getElementById("setup-form");
const avatarSelector = document.getElementById("avatar-selector");
const setupEmojiInput = document.getElementById("setup-emoji");
const editProfileBtn = document.getElementById("edit-profile-btn");
const profileChip = document.getElementById("profile-chip");
const chipAvatar = document.getElementById("chip-avatar");
const chipName = document.getElementById("chip-name");
const profileSaveBtn = document.getElementById("profile-save-btn");

if (avatarSelector) {
  avatarSelector.addEventListener("click", (e) => {
    const chip = e.target.closest(".avatar-chip");
    if (!chip) return;
    avatarSelector.querySelectorAll(".avatar-chip").forEach((el) => el.classList.remove("is-selected"));
    chip.classList.add("is-selected");
    setupEmojiInput.value = chip.dataset.emoji;
  });
}

function fillProfileForm(profile) {
  document.getElementById("setup-name").value = profile.name || "";
  document.getElementById("setup-major").value = profile.major || "";
  document.getElementById("setup-uni").value = profile.campus || "";
  setupEmojiInput.value = profile.avatarEmoji || "🎓";
  avatarSelector.querySelectorAll(".avatar-chip").forEach((el) => {
    el.classList.toggle("is-selected", el.dataset.emoji === setupEmojiInput.value);
  });
}

function renderProfileSection() {
  const profile = loadUserProfile();
  const formVisible = setupForm && !setupForm.hidden;

  if (profile && profile.name) {
    if (profileChip) {
      profileChip.hidden = false;
      chipAvatar.textContent = profile.avatarEmoji || "🎓";
      chipName.textContent = profile.name;
    }
    if (setupForm && !formVisible) {
      fillProfileForm(profile);
    }
    if (profileSaveBtn) profileSaveBtn.textContent = "Update profile";
  } else if (profileChip) {
    profileChip.hidden = true;
    if (profileSaveBtn) profileSaveBtn.textContent = "Save profile";
  }
}

if (setupForm) {
  setupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("setup-name").value.trim();
    if (!name) {
      announce("Please enter your name");
      return;
    }

    const profile = {
      name,
      major: document.getElementById("setup-major").value.trim(),
      campus: document.getElementById("setup-uni").value.trim(),
      avatarEmoji: setupEmojiInput.value,
    };

    saveUserProfile(profile);
    initPageHeader();
    logActivity("profile", profile.name);
    awardXP("profile_saved", profile.name);
    renderProfileSection();
    renderRewardsPanel();
    announce(`Welcome, ${profile.name}!`);
  });
}

if (editProfileBtn) {
  editProfileBtn.addEventListener("click", () => {
    const profile = loadUserProfile();
    if (profile) fillProfileForm(profile);
    setupForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.getElementById("setup-name").focus();
  });
}

const profile = loadUserProfile();
if (profile) fillProfileForm(profile);
renderProfileSection();

function renderRewardsPanel() {
  const panel = document.getElementById("rewards-panel");
  if (!panel) return;

  const state = getGamifyState();
  const { level, xpInLevel, title } = getLevelInfo(state.xp);

  const badgesHtml = BADGE_DEFS.map((b) => {
    const earned = state.badges.includes(b.id);
    return `
      <div class="badge-card${earned ? " badge-card--earned" : ""}">
        <span class="badge-card__icon">${b.icon}</span>
        <span class="badge-card__name">${b.name}</span>
        <span class="badge-card__desc">${b.desc}</span>
      </div>
    `;
  }).join("");

  panel.innerHTML = `
    <div class="rewards-hero">
      <div>
        <p class="landing-eyebrow">Gamification</p>
        <h2 class="landing-section__title landing-section__title--inset" style="font-size:1.4rem;text-transform:none;letter-spacing:-0.02em;color:var(--text);">Your survival progress</h2>
        <p class="landing-profile__sub">Earn XP for completing tasks, exploring campus, and joining clubs. Collect badges along the way.</p>
      </div>
      <div class="rewards-level card">
        <span class="rewards-level__num">Lv ${level}</span>
        <span class="rewards-level__title">${title}</span>
        <div class="page-progress" style="margin:0.75rem 0;">
          <div class="progress"><div class="progress__bar" style="width:${xpInLevel}%"></div></div>
          <span class="progress__label">${xpInLevel}/100 XP</span>
        </div>
        <p class="rewards-level__meta">${state.xp} total XP · 🔥 ${state.streak} day streak</p>
      </div>
    </div>
    <div class="badge-grid">${badgesHtml}</div>
  `;
}

renderRewardsPanel();
updateGamifyWidget();

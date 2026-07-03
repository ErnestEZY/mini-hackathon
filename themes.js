const Theme = {
  init() {
    const data = Store.getData();
    const theme = data.theme || 'dark';
    this.apply(theme);

    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.textContent = theme === 'dark' ? '🌙' : '☀️';
      toggle.addEventListener('click', () => this.toggle());
    }
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.textContent = theme === 'dark' ? '🌙' : '☀️';
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    this.apply(next);
    Store.setTheme(next);
    Activity.log('theme', `switched to ${next} mode`);
  },

  get() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
  }
};

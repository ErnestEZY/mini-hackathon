const App = {
  weekOffset: 0,
  currentSection: 'dashboard',

  SECTIONS: {
    dashboard: { title: 'Dashboard', render: (el) => Dashboard.render(el) },
    classes: { title: 'Classes', render: (el) => Classes.render(el) },
    assignments: { title: 'Assignments', render: (el) => Assignments.render(el) },
    'study-plan': { title: 'Study Plan', render: (el) => StudyPlan.render(el) },
    resources: { title: 'Resources', render: (el) => Resources.render(el) },
    groups: { title: 'Groups', render: (el) => Groups.render(el) },
    grades: { title: 'Grades', render: (el) => Grades.render(el) },
    activity: { title: 'Activity', render: (el) => Activity.renderFullPage(el) },
    settings: { title: 'Settings', render: (el) => App._renderSettings(el) }
  },

  init() {
    Store.init();
    Theme.init();
    this._setupUserSwitcher();
    this._setupWeekPicker();
    this._setupNavigation();
    this._setupGlobalEvents();

    const hash = location.hash.slice(1) || 'dashboard';
    this.navigate(hash);
  },

  navigate(section) {
    if (!this.SECTIONS[section]) section = 'dashboard';
    this.currentSection = section;

    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    const sectionEl = document.getElementById(`section-${section}`);
    const navLink = document.querySelector(`[data-section="${section}"]`);
    if (sectionEl) sectionEl.classList.add('active');
    if (navLink) navLink.classList.add('active');

    const pageTitle = document.getElementById('page-title');
    if (pageTitle) pageTitle.textContent = this.SECTIONS[section].title;

    const contentEl = document.getElementById(`${section}-content`);
    if (contentEl) this.SECTIONS[section].render(contentEl);

    location.hash = section;
  },

  _setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.navigate(link.dataset.section);
      });
    });

    window.addEventListener('hashchange', () => {
      const section = location.hash.slice(1) || 'dashboard';
      if (section !== this.currentSection) this.navigate(section);
    });
  },

  _setupWeekPicker() {
    document.getElementById('week-prev')?.addEventListener('click', () => {
      this.weekOffset--;
      this._updateWeekLabel();
      this._refreshWeekSections();
    });

    document.getElementById('week-next')?.addEventListener('click', () => {
      this.weekOffset++;
      this._updateWeekLabel();
      this._refreshWeekSections();
    });

    document.getElementById('week-today')?.addEventListener('click', () => {
      this.weekOffset = 0;
      this._updateWeekLabel();
      this._refreshWeekSections();
    });

    this._updateWeekLabel();
  },

  _updateWeekLabel() {
    const label = document.getElementById('week-label');
    if (!label) return;

    const start = this.getWeekStart();
    const end = this.getWeekEnd();

    if (this.weekOffset === 0) {
      label.textContent = 'This Week';
    } else {
      const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      label.textContent = `${fmt(start)} – ${fmt(end)}`;
    }
  },

  _refreshWeekSections() {
    if (this.currentSection === 'dashboard') {
      Dashboard.render(document.getElementById('dashboard-content'));
    }
    if (this.currentSection === 'assignments') {
      Assignments.render(document.getElementById('assignments-content'));
    }
    if (this.currentSection === 'study-plan') {
      StudyPlan.render(document.getElementById('study-plan-content'));
    }
  },

  getWeekStart() {
    const now = new Date();
    const day = now.getDay();
    const start = new Date(now);
    start.setDate(now.getDate() - day + this.weekOffset * 7);
    start.setHours(0, 0, 0, 0);
    return start;
  },

  getWeekEnd() {
    const start = this.getWeekStart();
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  },

  getDayName(dayOrDate) {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const index = typeof dayOrDate === 'number' ? dayOrDate : dayOrDate.getDay();
    return names[index];
  },

  formatTime(time24) {
    if (!time24) return '';
    const [h, m] = time24.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  },

  _setupUserSwitcher() {
    const select = document.getElementById('user-select');
    const avatar = document.getElementById('user-avatar');
    const users = Store.getUsers();
    const current = Store.getData().currentUser;

    select.innerHTML = users.map(u =>
      `<option value="${u.id}" ${u.id === current.id ? 'selected' : ''}>${u.name}</option>`
    ).join('');

    if (avatar) avatar.textContent = current.avatar;

    select.addEventListener('change', () => {
      Store.setCurrentUser(select.value);
      const user = Store.getUser(select.value);
      if (avatar) avatar.textContent = user.avatar;
      App.toast(`Switched to ${user.name}`, 'success');
      this.navigate(this.currentSection);
    });
  },

  _setupGlobalEvents() {
    document.addEventListener('data-updated', () => {
      if (this.currentSection === 'dashboard') {
        Dashboard.render(document.getElementById('dashboard-content'));
      }
    });

    document.addEventListener('activity-updated', () => {
      if (this.currentSection === 'dashboard') {
        const el = document.querySelector('#dashboard-activity');
        if (el) Activity.render(el, { limit: 10 });
      }
      if (this.currentSection === 'activity') {
        Activity.renderFullPage(document.getElementById('activity-content'));
      }
    });
  },

  _renderSettings(container) {
    container.innerHTML = `
      <div class="section-header">
        <h2>Settings</h2>
      </div>
      <div class="card settings-panel">
        <h3 style="margin-bottom: var(--spacing-md);">Data Management</h3>
        <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:var(--spacing-md);">
          Reset all data to the original seed values. Your custom entries will be lost.
        </p>
        <button class="btn btn--danger" id="reset-data-btn">Reset to Seed Data</button>
      </div>`;

    container.querySelector('#reset-data-btn').addEventListener('click', () => {
      if (confirm('Reset all data to defaults? This cannot be undone.')) {
        Store.reset();
        Theme.apply(Store.getData().theme);
        App.toast('Data reset to defaults', 'success');
        this.navigate(this.currentSection);
      }
    });
  },

  showModal(title, bodyHtml, onReady) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-overlay" id="modal-overlay">
        <div class="modal">
          <div class="modal__header">
            <h3 class="modal__title">${title}</h3>
            <button class="btn btn--icon" onclick="App.closeModal()">✕</button>
          </div>
          ${bodyHtml}
        </div>
      </div>`;

    root.querySelector('#modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') this.closeModal();
    });

    if (onReady) onReady();
  },

  closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  },

  toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  },

  validateForm(form) {
    let valid = true;
    form.querySelectorAll('[required]').forEach(field => {
      const errorEl = field.parentElement.querySelector('.form-error');
      if (errorEl) errorEl.remove();
      field.classList.remove('error');

      if (!field.value.trim()) {
        valid = false;
        field.classList.add('error');
        const err = document.createElement('div');
        err.className = 'form-error';
        err.textContent = 'This field is required';
        field.parentElement.appendChild(err);
      }
    });
    return valid;
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());

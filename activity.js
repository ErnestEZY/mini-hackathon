const Activity = {
  log(action, detail) {
    Store.addActivity({ action, detail });
    document.dispatchEvent(new CustomEvent('activity-updated'));
  },

  render(container, options = {}) {
    const { limit = 10, filterAction = '', filterDate = '' } = options;
    let items = Store.getActivity();

    if (filterAction) {
      items = items.filter(a => a.action === filterAction);
    }
    if (filterDate) {
      items = items.filter(a => a.timestamp.startsWith(filterDate));
    }

    items = items.slice(0, limit);

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">🔔</div>
          <div class="empty-state__title">No activity yet</div>
          <div class="empty-state__text">Actions you take will appear here.</div>
        </div>`;
      return;
    }

    container.innerHTML = `<div class="activity-feed">${items.map(item => this._renderItem(item)).join('')}</div>`;
  },

  _renderItem(item) {
    const user = Store.getUser(item.userId);
    const avatar = user ? user.avatar : '??';
    const name = user ? user.name : 'Unknown';
    const time = this._formatTime(item.timestamp);
    const actionLabel = this._actionLabel(item.action);

    return `
      <div class="activity-item">
        <div class="activity-item__avatar">
          <div class="user-avatar user-avatar--sm">${avatar}</div>
        </div>
        <div class="activity-item__body">
          <strong>${name}</strong> ${actionLabel} ${item.detail}
        </div>
        <div class="activity-item__time">${time}</div>
      </div>`;
  },

  _actionLabel(action) {
    const labels = {
      create: 'created',
      update: 'updated',
      delete: 'removed',
      share: 'shared',
      complete: 'completed',
      grade: 'logged',
      theme: 'switched'
    };
    return labels[action] || action;
  },

  _formatTime(iso) {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  },

  renderFullPage(container) {
    const actions = ['', 'create', 'update', 'delete', 'share', 'complete', 'grade', 'theme'];

    container.innerHTML = `
      <div class="section-header">
        <h2>Activity Feed</h2>
      </div>
      <div class="filter-bar" id="activity-filters">
        <select class="form-control" id="activity-filter-action">
          <option value="">All actions</option>
          ${actions.filter(a => a).map(a => `<option value="${a}">${this._actionLabel(a)}</option>`).join('')}
        </select>
        <input type="date" class="form-control" id="activity-filter-date" placeholder="Filter by date">
      </div>
      <div class="card">
        <div id="activity-feed-list"></div>
      </div>`;

    const feedList = container.querySelector('#activity-feed-list');
    const filterAction = container.querySelector('#activity-filter-action');
    const filterDate = container.querySelector('#activity-filter-date');

    const refresh = () => {
      this.render(feedList, {
        limit: 50,
        filterAction: filterAction.value,
        filterDate: filterDate.value
      });
    };

    filterAction.addEventListener('change', refresh);
    filterDate.addEventListener('change', refresh);
    refresh();
  }
};

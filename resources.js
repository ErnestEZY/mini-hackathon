const Resources = {
  TYPE_ICONS: { pdf: '📄', slides: '📊', link: '🔗', doc: '📝', other: '📁' },

  render(container) {
    const courses = [...new Set(Store.getResources().map(r => r.course))];
    const uploaders = Store.getUsers();

    container.innerHTML = `
      <div class="section-header">
        <h2>Shared Resources</h2>
        <div class="section-header__actions">
          <button class="btn btn--primary" id="share-resource-btn">+ Share Resource</button>
        </div>
      </div>
      <div class="filter-bar">
        <select class="form-control" id="resource-filter-course">
          <option value="">All courses</option>
          ${courses.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <select class="form-control" id="resource-filter-uploader">
          <option value="">All uploaders</option>
          ${uploaders.map(u => `<option value="${u.id}">${u.name}</option>`).join('')}
        </select>
      </div>
      <div id="resources-list"></div>`;

    const refresh = () => this._renderList(container.querySelector('#resources-list'), {
      course: container.querySelector('#resource-filter-course').value,
      uploader: container.querySelector('#resource-filter-uploader').value
    });

    container.querySelector('#resource-filter-course').addEventListener('change', refresh);
    container.querySelector('#resource-filter-uploader').addEventListener('change', refresh);
    container.querySelector('#share-resource-btn').addEventListener('click', () => this._showForm());
    refresh();
  },

  _renderList(container, filters) {
    let resources = Store.getResources();

    if (filters.course) resources = resources.filter(r => r.course === filters.course);
    if (filters.uploader) resources = resources.filter(r => r.uploadedBy === filters.uploader);

    resources.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (resources.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📁</div>
          <div class="empty-state__title">No resources yet</div>
          <div class="empty-state__text">Share notes, slides, or links with your study group.</div>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="resource-list">
        ${resources.map(r => {
          const uploader = Store.getUser(r.uploadedBy);
          const icon = this.TYPE_ICONS[r.type] || this.TYPE_ICONS.other;
          return `
            <div class="resource-item">
              <div class="resource-item__icon">${icon}</div>
              <div class="resource-item__info">
                <div class="resource-item__title">${r.title}</div>
                <div class="resource-item__meta">${r.course} · ${r.type} · by ${uploader?.name || 'Unknown'} · ${new Date(r.createdAt).toLocaleDateString()}</div>
              </div>
              <button class="btn btn--secondary btn--sm" onclick="Resources._download('${r.id}')">Download</button>
              ${r.uploadedBy === Store.getData().currentUser.id ? `<button class="btn btn--danger btn--sm" onclick="Resources._delete('${r.id}')">Delete</button>` : ''}
            </div>`;
        }).join('')}
      </div>`;
  },

  _download(id) {
    const resource = Store.getResources().find(r => r.id === id);
    if (!resource) return;
    Activity.log('share', `accessed ${resource.title}`);
    App.toast(`Downloading "${resource.title}"...`, 'success');
  },

  _showForm() {
    App.showModal('Share Resource', `
      <form id="resource-form">
        <div class="form-group">
          <label for="resource-title">Title *</label>
          <input class="form-control" id="resource-title" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="resource-course">Course *</label>
            <input class="form-control" id="resource-course" required>
          </div>
          <div class="form-group">
            <label for="resource-type">Type</label>
            <select class="form-control" id="resource-type">
              <option value="pdf">PDF</option>
              <option value="slides">Slides</option>
              <option value="link">Link</option>
              <option value="doc">Document</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label for="resource-url">URL / File Name *</label>
          <input class="form-control" id="resource-url" required placeholder="notes.pdf or https://...">
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">Share</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('resource-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        Store.addResource({
          title: document.getElementById('resource-title').value.trim(),
          course: document.getElementById('resource-course').value.trim(),
          type: document.getElementById('resource-type').value,
          url: document.getElementById('resource-url').value.trim()
        });

        App.toast('Resource shared', 'success');
        App.closeModal();
        this.render(document.getElementById('resources-content'));
      });
    });
  },

  _delete(id) {
    if (confirm('Delete this resource?')) {
      Store.deleteResource(id);
      App.toast('Resource deleted', 'success');
      this.render(document.getElementById('resources-content'));
    }
  }
};

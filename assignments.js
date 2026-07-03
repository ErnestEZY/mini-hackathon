const Assignments = {
  render(container) {
    const courses = [...new Set(Store.getAssignments().map(a => a.course))];

    container.innerHTML = `
      <div class="section-header">
        <h2>Assignments & Deadlines</h2>
        <div class="section-header__actions">
          <button class="btn btn--primary" id="add-assignment-btn">+ Add Assignment</button>
        </div>
      </div>
      <div class="filter-bar">
        <select class="form-control" id="filter-course">
          <option value="">All courses</option>
          ${courses.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <select class="form-control" id="filter-status">
          <option value="">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="submitted">Submitted</option>
          <option value="graded">Graded</option>
        </select>
        <label style="display:flex;align-items:center;gap:var(--spacing-xs);font-size:0.875rem;color:var(--text-secondary);">
          <input type="checkbox" id="filter-week"> This week only
        </label>
      </div>
      <div id="assignments-list"></div>`;

    const refresh = () => this._renderList(container.querySelector('#assignments-list'), {
      course: container.querySelector('#filter-course').value,
      status: container.querySelector('#filter-status').value,
      weekOnly: container.querySelector('#filter-week').checked
    });

    container.querySelector('#filter-course').addEventListener('change', refresh);
    container.querySelector('#filter-status').addEventListener('change', refresh);
    container.querySelector('#filter-week').addEventListener('change', refresh);
    container.querySelector('#add-assignment-btn').addEventListener('click', () => this._showForm());

    refresh();
  },

  _renderList(container, filters) {
    let assignments = Store.getAssignments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filters.course) assignments = assignments.filter(a => a.course === filters.course);
    if (filters.status) assignments = assignments.filter(a => a.status === filters.status);
    if (filters.weekOnly) {
      const weekStart = App.getWeekStart();
      const weekEnd = App.getWeekEnd();
      assignments = assignments.filter(a => {
        const due = new Date(a.dueDate);
        return due >= weekStart && due <= weekEnd;
      });
    }

    assignments.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    if (assignments.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📝</div>
          <div class="empty-state__title">No assignments found</div>
          <div class="empty-state__text">Add an assignment or adjust your filters.</div>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="card">
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Course</th>
                <th>Due Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${assignments.map(a => {
                const due = new Date(a.dueDate);
                const isOverdue = due < today && a.status !== 'submitted' && a.status !== 'graded';
                const dueSoon = !isOverdue && (due - today) / 86400000 <= 2 && a.status !== 'submitted' && a.status !== 'graded';
                return `
                  <tr class="${isOverdue ? 'overdue' : ''}">
                    <td><strong>${a.title}</strong></td>
                    <td>${a.course}</td>
                    <td>
                      ${due.toLocaleDateString()}
                      ${isOverdue ? '<span class="badge badge--overdue">Overdue</span>' : ''}
                      ${dueSoon ? '<span class="badge badge--due-soon">Due soon</span>' : ''}
                    </td>
                    <td><span class="badge badge--${a.priority}">${a.priority}</span></td>
                    <td><span class="badge badge--${a.status}">${a.status}</span></td>
                    <td>
                      <button class="btn btn--secondary btn--sm" onclick="Assignments._showForm('${a.id}')">Edit</button>
                      <button class="btn btn--danger btn--sm" onclick="Assignments._delete('${a.id}')">Delete</button>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  },

  _showForm(editId) {
    const existing = editId ? Store.getAssignments().find(a => a.id === editId) : null;

    App.showModal(existing ? 'Edit Assignment' : 'Add Assignment', `
      <form id="assignment-form">
        <div class="form-group">
          <label for="assign-title">Title *</label>
          <input class="form-control" id="assign-title" value="${existing?.title || ''}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="assign-course">Course *</label>
            <input class="form-control" id="assign-course" value="${existing?.course || ''}" required>
          </div>
          <div class="form-group">
            <label for="assign-due">Due Date *</label>
            <input class="form-control" id="assign-due" type="date" value="${existing?.dueDate || ''}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="assign-priority">Priority</label>
            <select class="form-control" id="assign-priority">
              <option value="low" ${existing?.priority === 'low' ? 'selected' : ''}>Low</option>
              <option value="medium" ${existing?.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${existing?.priority === 'high' ? 'selected' : ''}>High</option>
            </select>
          </div>
          <div class="form-group">
            <label for="assign-status">Status</label>
            <select class="form-control" id="assign-status">
              <option value="todo" ${existing?.status === 'todo' ? 'selected' : ''}>To Do</option>
              <option value="in-progress" ${existing?.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="submitted" ${existing?.status === 'submitted' ? 'selected' : ''}>Submitted</option>
              <option value="graded" ${existing?.status === 'graded' ? 'selected' : ''}>Graded</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">${existing ? 'Save' : 'Add Assignment'}</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('assignment-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        const data = {
          title: document.getElementById('assign-title').value.trim(),
          course: document.getElementById('assign-course').value.trim(),
          dueDate: document.getElementById('assign-due').value,
          priority: document.getElementById('assign-priority').value,
          status: document.getElementById('assign-status').value
        };

        if (existing) {
          Store.updateAssignment(editId, data);
          App.toast('Assignment updated', 'success');
        } else {
          Store.addAssignment(data);
          App.toast('Assignment added', 'success');
        }

        App.closeModal();
        this.render(document.getElementById('assignments-content'));
        document.dispatchEvent(new CustomEvent('data-updated'));
      });
    });
  },

  _delete(id) {
    if (confirm('Delete this assignment?')) {
      Store.deleteAssignment(id);
      App.toast('Assignment deleted', 'success');
      this.render(document.getElementById('assignments-content'));
      document.dispatchEvent(new CustomEvent('data-updated'));
    }
  }
};

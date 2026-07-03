const Groups = {
  render(container) {
    container.innerHTML = `
      <div class="section-header">
        <h2>Group Tasks</h2>
      </div>
      <div id="groups-list"></div>`;

    this._renderList(container.querySelector('#groups-list'));
  },

  _renderList(container) {
    const groups = Store.getGroups();

    if (groups.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">👥</div>
          <div class="empty-state__title">No groups yet</div>
          <div class="empty-state__text">Group projects will appear here.</div>
        </div>`;
      return;
    }

    container.innerHTML = groups.map(group => this._renderGroup(group)).join('');
  },

  _renderGroup(group) {
    const members = group.members.map(id => Store.getUser(id)).filter(Boolean);
    const totalTasks = group.tasks.length;
    const doneTasks = group.tasks.filter(t => t.status === 'done').length;
    const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return `
      <div class="card group-card">
        <div class="group-card__header">
          <div>
            <h3>${group.name}</h3>
            <div style="font-size:0.8125rem;color:var(--text-secondary);margin-top:var(--spacing-xs);">
              ${doneTasks}/${totalTasks} tasks complete
            </div>
          </div>
          <button class="btn btn--primary btn--sm" onclick="Groups._showAddTask('${group.id}')">+ Add Task</button>
        </div>
        <div class="group-card__members">
          ${members.map(m => `<div class="user-avatar user-avatar--sm" title="${m.name}">${m.avatar}</div>`).join('')}
        </div>
        <div style="margin-bottom:var(--spacing-md);">
          <div class="progress-bar">
            <div class="progress-bar__fill" style="width:${progress}%"></div>
          </div>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:var(--spacing-xs);">${progress}% complete</div>
        </div>
        <div class="group-card__tasks">
          ${group.tasks.length === 0 ? '<div class="empty-state" style="padding:var(--spacing-md);"><div class="empty-state__text">No tasks in this group.</div></div>' :
            group.tasks.map(task => this._renderTask(group, task)).join('')}
        </div>
      </div>`;
  },

  _renderTask(group, task) {
    const assignee = Store.getUser(task.assignee);
    const isDone = task.status === 'done';
    const members = group.members.map(id => Store.getUser(id)).filter(Boolean);

    return `
      <div class="group-task ${isDone ? 'done' : ''}">
        <input type="checkbox" ${isDone ? 'checked' : ''} onchange="Groups._toggleTask('${group.id}', '${task.id}', this.checked)">
        <div style="flex:1;">
          <div class="group-task__title">${task.title}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">
            Due ${new Date(task.dueDate).toLocaleDateString()} ·
            <select class="form-control" style="display:inline;width:auto;padding:0 4px;border:none;background:transparent;font-size:0.75rem;" onchange="Groups._reassign('${group.id}', '${task.id}', this.value)">
              ${members.map(m => `<option value="${m.id}" ${task.assignee === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <span class="badge badge--${isDone ? 'graded' : task.status === 'in-progress' ? 'in-progress' : 'todo'}">${isDone ? 'done' : task.status}</span>
        <button class="btn btn--danger btn--sm" onclick="Groups._deleteTask('${group.id}', '${task.id}')">✕</button>
      </div>`;
  },

  _toggleTask(groupId, taskId, checked) {
    Store.updateGroupTask(groupId, taskId, { status: checked ? 'done' : 'todo' });
    App.toast(checked ? 'Task completed' : 'Task reopened', 'success');
    this.render(document.getElementById('groups-content'));
    document.dispatchEvent(new CustomEvent('data-updated'));
  },

  _reassign(groupId, taskId, assigneeId) {
    Store.updateGroupTask(groupId, taskId, { assignee: assigneeId });
    App.toast('Task reassigned', 'success');
  },

  _deleteTask(groupId, taskId) {
    if (confirm('Delete this task?')) {
      Store.deleteGroupTask(groupId, taskId);
      App.toast('Task deleted', 'success');
      this.render(document.getElementById('groups-content'));
      document.dispatchEvent(new CustomEvent('data-updated'));
    }
  },

  _showAddTask(groupId) {
    const group = Store.getGroups().find(g => g.id === groupId);
    const members = group.members.map(id => Store.getUser(id)).filter(Boolean);

    App.showModal('Add Group Task', `
      <form id="group-task-form">
        <div class="form-group">
          <label for="gt-title">Title *</label>
          <input class="form-control" id="gt-title" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="gt-assignee">Assignee</label>
            <select class="form-control" id="gt-assignee">
              ${members.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="gt-due">Due Date *</label>
            <input class="form-control" id="gt-due" type="date" required>
          </div>
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">Add Task</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('group-task-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        Store.addGroupTask(groupId, {
          title: document.getElementById('gt-title').value.trim(),
          assignee: document.getElementById('gt-assignee').value,
          dueDate: document.getElementById('gt-due').value
        });

        App.toast('Task added', 'success');
        App.closeModal();
        this.render(document.getElementById('groups-content'));
        document.dispatchEvent(new CustomEvent('data-updated'));
      });
    });
  }
};

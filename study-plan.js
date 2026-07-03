const StudyPlan = {
  DAYS: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

  render(container) {
    const suggestions = this._getSuggestedFocus();

    container.innerHTML = `
      <div class="section-header">
        <h2>Study Plan</h2>
        <div class="section-header__actions">
          <button class="btn btn--primary" id="add-study-btn">+ Add Study Block</button>
        </div>
      </div>
      ${suggestions.length > 0 ? `
        <div class="suggested-focus">
          <div class="suggested-focus__title">💡 Suggested Focus</div>
          <ul class="suggested-focus__list">
            ${suggestions.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>` : ''}
      <div id="study-grid"></div>
      <div id="study-list" style="margin-top: var(--spacing-lg);"></div>`;

    this._renderGrid(container.querySelector('#study-grid'));
    this._renderList(container.querySelector('#study-list'));
    container.querySelector('#add-study-btn').addEventListener('click', () => this._showForm());
  },

  _getSuggestedFocus() {
    const assignments = Store.getAssignments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return assignments
      .filter(a => a.status !== 'submitted' && a.status !== 'graded')
      .map(a => ({ ...a, due: new Date(a.dueDate) }))
      .filter(a => a.due >= today)
      .sort((a, b) => a.due - b.due)
      .slice(0, 3)
      .map(a => {
        const daysLeft = Math.ceil((a.due - today) / 86400000);
        return `"${a.title}" (${a.course}) — due in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`;
      });
  },

  _renderGrid(container) {
    const blocks = Store.getStudyBlocks();
    const assignments = Store.getAssignments();
    const today = new Date().getDay();
    const hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

    let html = '<div class="weekly-grid">';
    html += '<div class="weekly-grid__header"></div>';
    for (let d = 0; d < 7; d++) {
      html += `<div class="weekly-grid__header${d === today ? ' today' : ''}">${this.DAYS[d]}</div>`;
    }

    hours.forEach(hour => {
      html += `<div class="weekly-grid__time">${App.formatTime(hour)}</div>`;
      for (let d = 0; d < 7; d++) {
        const cellBlocks = blocks.filter(b => b.day === d && b.startTime.startsWith(hour.slice(0, 2)));
        html += `<div class="weekly-grid__cell">${cellBlocks.map(b => {
          const linked = b.assignmentId ? assignments.find(a => a.id === b.assignmentId) : null;
          const label = linked ? `${b.subject} → ${linked.title}` : b.subject;
          return `<div class="weekly-grid__event weekly-grid__event--study" title="${label}">${b.subject}</div>`;
        }).join('')}</div>`;
      }
    });

    html += '</div>';
    container.innerHTML = html;
  },

  _renderList(container) {
    const blocks = Store.getStudyBlocks();
    const assignments = Store.getAssignments();

    if (blocks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📖</div>
          <div class="empty-state__title">No study blocks planned</div>
          <div class="empty-state__text">Schedule study sessions to stay on track.</div>
        </div>`;
      return;
    }

    const sorted = [...blocks].sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime));

    container.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom: var(--spacing-md);">Study Sessions</h3>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Day</th>
                <th>Time</th>
                <th>Linked Assignment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map(b => {
                const linked = b.assignmentId ? assignments.find(a => a.id === b.assignmentId) : null;
                return `
                  <tr>
                    <td><strong>${b.subject}</strong></td>
                    <td>${Classes.DAYS[b.day]}</td>
                    <td>${App.formatTime(b.startTime)} – ${App.formatTime(b.endTime)}</td>
                    <td>${linked ? linked.title : '—'}</td>
                    <td>
                      <button class="btn btn--secondary btn--sm" onclick="StudyPlan._showForm('${b.id}')">Edit</button>
                      <button class="btn btn--danger btn--sm" onclick="StudyPlan._delete('${b.id}')">Delete</button>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  },

  _showForm(editId) {
    const existing = editId ? Store.getStudyBlocks().find(b => b.id === editId) : null;
    const assignments = Store.getAssignments().filter(a => a.status !== 'graded');

    App.showModal(existing ? 'Edit Study Block' : 'Add Study Block', `
      <form id="study-form">
        <div class="form-group">
          <label for="study-subject">Subject *</label>
          <input class="form-control" id="study-subject" value="${existing?.subject || ''}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="study-day">Day *</label>
            <select class="form-control" id="study-day" required>
              ${Classes.DAYS.map((d, i) => `<option value="${i}" ${existing?.day === i ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="study-start">Start *</label>
            <input class="form-control" id="study-start" type="time" value="${existing?.startTime || '14:00'}" required>
          </div>
          <div class="form-group">
            <label for="study-end">End *</label>
            <input class="form-control" id="study-end" type="time" value="${existing?.endTime || '16:00'}" required>
          </div>
        </div>
        <div class="form-group">
          <label for="study-assignment">Link to Assignment</label>
          <select class="form-control" id="study-assignment">
            <option value="">None</option>
            ${assignments.map(a => `<option value="${a.id}" ${existing?.assignmentId === a.id ? 'selected' : ''}>${a.title} (${a.course})</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">${existing ? 'Save' : 'Add Block'}</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('study-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        const assignmentId = document.getElementById('study-assignment').value || null;
        const data = {
          subject: document.getElementById('study-subject').value.trim(),
          day: parseInt(document.getElementById('study-day').value),
          startTime: document.getElementById('study-start').value,
          endTime: document.getElementById('study-end').value,
          assignmentId
        };

        if (existing) {
          Store.updateStudyBlock(editId, data);
          App.toast('Study block updated', 'success');
        } else {
          Store.addStudyBlock(data);
          App.toast('Study block added', 'success');
        }

        App.closeModal();
        this.render(document.getElementById('study-plan-content'));
      });
    });
  },

  _delete(id) {
    if (confirm('Delete this study block?')) {
      Store.deleteStudyBlock(id);
      App.toast('Study block deleted', 'success');
      this.render(document.getElementById('study-plan-content'));
    }
  }
};

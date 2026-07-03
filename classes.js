const Classes = {
  DAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],

  render(container) {
    container.innerHTML = `
      <div class="section-header">
        <h2>Class Schedule</h2>
        <div class="section-header__actions">
          <button class="btn btn--primary" id="add-class-btn">+ Add Class</button>
        </div>
      </div>
      <div id="classes-grid"></div>
      <div id="classes-list" style="margin-top: var(--spacing-lg);"></div>`;

    this._renderGrid(container.querySelector('#classes-grid'));
    this._renderList(container.querySelector('#classes-list'));

    container.querySelector('#add-class-btn').addEventListener('click', () => this._showForm());
  },

  _renderGrid(container) {
    const classes = Store.getClasses();
    const today = new Date().getDay();
    const hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

    let html = '<div class="weekly-grid">';
    html += '<div class="weekly-grid__header"></div>';
    for (let d = 0; d < 7; d++) {
      const isToday = d === today;
      html += `<div class="weekly-grid__header${isToday ? ' today' : ''}">${this.DAYS[d].slice(0, 3)}</div>`;
    }

    hours.forEach(hour => {
      html += `<div class="weekly-grid__time">${App.formatTime(hour)}</div>`;
      for (let d = 0; d < 7; d++) {
        const dayClasses = classes.filter(c => c.day === d && c.startTime.startsWith(hour.slice(0, 2)));
        html += `<div class="weekly-grid__cell">${dayClasses.map(c =>
          `<div class="weekly-grid__event" title="${c.name}">${c.name}</div>`
        ).join('')}</div>`;
      }
    });

    html += '</div>';
    container.innerHTML = html;
  },

  _renderList(container) {
    const classes = Store.getClasses();

    if (classes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📅</div>
          <div class="empty-state__title">No classes yet</div>
          <div class="empty-state__text">Add your weekly class schedule to get started.</div>
          <button class="btn btn--primary" onclick="Classes._showForm()">Add Class</button>
        </div>`;
      return;
    }

    const sorted = [...classes].sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime));

    container.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom: var(--spacing-md);">All Classes</h3>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Day</th>
                <th>Time</th>
                <th>Room</th>
                <th>Instructor</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map(c => `
                <tr>
                  <td><strong>${c.name}</strong></td>
                  <td>${this.DAYS[c.day]}</td>
                  <td>${App.formatTime(c.startTime)} – ${App.formatTime(c.endTime)}</td>
                  <td>${c.room}</td>
                  <td>${c.instructor}</td>
                  <td>
                    <button class="btn btn--secondary btn--sm" onclick="Classes._showForm('${c.id}')">Edit</button>
                    <button class="btn btn--danger btn--sm" onclick="Classes._delete('${c.id}')">Delete</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  },

  _showForm(editId) {
    const existing = editId ? Store.getClasses().find(c => c.id === editId) : null;

    App.showModal(existing ? 'Edit Class' : 'Add Class', `
      <form id="class-form">
        <div class="form-group">
          <label for="class-name">Class Name *</label>
          <input class="form-control" id="class-name" value="${existing?.name || ''}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="class-day">Day *</label>
            <select class="form-control" id="class-day" required>
              ${this.DAYS.map((d, i) => `<option value="${i}" ${existing?.day === i ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="class-start">Start Time *</label>
            <input class="form-control" id="class-start" type="time" value="${existing?.startTime || '09:00'}" required>
          </div>
          <div class="form-group">
            <label for="class-end">End Time *</label>
            <input class="form-control" id="class-end" type="time" value="${existing?.endTime || '10:30'}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="class-room">Room</label>
            <input class="form-control" id="class-room" value="${existing?.room || ''}">
          </div>
          <div class="form-group">
            <label for="class-instructor">Instructor</label>
            <input class="form-control" id="class-instructor" value="${existing?.instructor || ''}">
          </div>
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">${existing ? 'Save' : 'Add Class'}</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('class-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        const data = {
          name: document.getElementById('class-name').value.trim(),
          day: parseInt(document.getElementById('class-day').value),
          startTime: document.getElementById('class-start').value,
          endTime: document.getElementById('class-end').value,
          room: document.getElementById('class-room').value.trim(),
          instructor: document.getElementById('class-instructor').value.trim()
        };

        if (existing) {
          Store.updateClass(editId, data);
          App.toast('Class updated', 'success');
        } else {
          Store.addClass(data);
          App.toast('Class added', 'success');
        }

        App.closeModal();
        this.render(document.getElementById('classes-content'));
      });
    });
  },

  _delete(id) {
    if (confirm('Delete this class?')) {
      Store.deleteClass(id);
      App.toast('Class deleted', 'success');
      this.render(document.getElementById('classes-content'));
    }
  }
};

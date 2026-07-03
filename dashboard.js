const Dashboard = {
  render(container) {
    const weekStart = App.getWeekStart();
    const weekEnd = App.getWeekEnd();
    const stats = this._computeStats(weekStart, weekEnd);

    container.innerHTML = `
      <div class="grid-4" style="margin-bottom: var(--spacing-lg);">
        ${this._statCard('Assignments Due', stats.assignmentsDue, 'This week', '📝')}
        ${this._statCard('Classes Today', stats.classesToday, App.getDayName(new Date()), '📅')}
        ${this._statCard('Group Tasks', stats.groupTasksPending, 'Pending', '👥')}
        ${this._statCard('Average Grade', stats.avgGrade + '%', 'Overall', '📊')}
      </div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-bottom: var(--spacing-md);">Weekly Timeline</h3>
          <div id="dashboard-timeline"></div>
        </div>
        <div class="card">
          <h3 style="margin-bottom: var(--spacing-md);">Recent Activity</h3>
          <div id="dashboard-activity"></div>
        </div>
      </div>`;

    this._renderTimeline(container.querySelector('#dashboard-timeline'), weekStart, weekEnd);
    Activity.render(container.querySelector('#dashboard-activity'), { limit: 10 });
  },

  _statCard(title, value, subtitle, icon) {
    return `
      <div class="card card--compact">
        <div class="card__title">${icon} ${title}</div>
        <div class="card__value">${value}</div>
        <div class="card__subtitle">${subtitle}</div>
      </div>`;
  },

  _computeStats(weekStart, weekEnd) {
    const assignments = Store.getAssignments();
    const classes = Store.getClasses();
    const groups = Store.getGroups();
    const grades = Store.getGrades();
    const today = new Date().getDay();

    const assignmentsDue = assignments.filter(a => {
      const due = new Date(a.dueDate);
      return due >= weekStart && due <= weekEnd && a.status !== 'graded' && a.status !== 'submitted';
    }).length;

    const classesToday = classes.filter(c => c.day === today).length;

    const groupTasksPending = groups.reduce((sum, g) => {
      return sum + g.tasks.filter(t => t.status !== 'done').length;
    }, 0);

    let avgGrade = 0;
    if (grades.length > 0) {
      const total = grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0);
      avgGrade = Math.round(total / grades.length);
    }

    return { assignmentsDue, classesToday, groupTasksPending, avgGrade };
  },

  _renderTimeline(container, weekStart, weekEnd) {
    const items = [];
    const classes = Store.getClasses();
    const assignments = Store.getAssignments();

    for (let d = 0; d < 7; d++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + d);
      const dayNum = date.getDay();

      classes.filter(c => c.day === dayNum).forEach(c => {
        items.push({
          date,
          time: c.startTime,
          type: 'class',
          title: c.name,
          meta: `${c.room} · ${c.instructor}`,
          sortKey: `${date.toISOString().split('T')[0]}_${c.startTime}`
        });
      });
    }

    assignments.forEach(a => {
      const due = new Date(a.dueDate);
      if (due >= weekStart && due <= weekEnd) {
        const isOverdue = due < new Date() && a.status !== 'submitted' && a.status !== 'graded';
        items.push({
          date: due,
          time: '23:59',
          type: isOverdue ? 'overdue' : 'assignment',
          title: a.title,
          meta: `${a.course} · ${a.status}`,
          sortKey: `${a.dueDate}_23:59`
        });
      }
    });

    items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📅</div>
          <div class="empty-state__title">Nothing scheduled</div>
          <div class="empty-state__text">No classes or deadlines this week.</div>
        </div>`;
      return;
    }

    container.innerHTML = `<div class="timeline">${items.map(item => `
      <div class="timeline-item timeline-item--${item.type}">
        <div class="timeline-item__time">
          ${item.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          ${item.type === 'class' ? '<br>' + App.formatTime(item.time) : ''}
        </div>
        <div class="timeline-item__content">
          <div class="timeline-item__title">${item.title}</div>
          <div class="timeline-item__meta">${item.meta}</div>
        </div>
      </div>`).join('')}</div>`;
  }
};

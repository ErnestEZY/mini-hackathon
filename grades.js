const Grades = {
  render(container) {
    const grades = Store.getGrades();
    const courseStats = this._computeCourseStats(grades);
    const overallGPA = this._computeGPA(grades);

    container.innerHTML = `
      <div class="section-header">
        <h2>Grades Monitor</h2>
        <div class="section-header__actions">
          <button class="btn btn--primary" id="add-grade-btn">+ Add Grade</button>
        </div>
      </div>
      <div class="grid-4" style="margin-bottom: var(--spacing-lg);">
        <div class="card card--compact">
          <div class="card__title">📊 Overall GPA</div>
          <div class="card__value">${overallGPA.toFixed(1)}%</div>
        </div>
        ${courseStats.map(cs => `
          <div class="card card--compact">
            <div class="card__title">${cs.course}</div>
            <div class="card__value">${cs.average}%</div>
            <div class="card__subtitle">${cs.count} grade${cs.count !== 1 ? 's' : ''}</div>
          </div>`).join('')}
      </div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-bottom: var(--spacing-md);">Grade Trend</h3>
          <div id="grade-chart"></div>
        </div>
        <div class="card">
          <h3 style="margin-bottom: var(--spacing-md);">All Grades</h3>
          <div id="grades-table"></div>
        </div>
      </div>`;

    this._renderChart(container.querySelector('#grade-chart'), grades);
    this._renderTable(container.querySelector('#grades-table'), grades);
    container.querySelector('#add-grade-btn').addEventListener('click', () => this._showForm());
  },

  _computeCourseStats(grades) {
    const byCourse = {};
    grades.forEach(g => {
      if (!byCourse[g.course]) byCourse[g.course] = [];
      byCourse[g.course].push((g.score / g.maxScore) * 100);
    });

    return Object.entries(byCourse).map(([course, scores]) => ({
      course,
      average: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      count: scores.length
    }));
  },

  _computeGPA(grades) {
    if (grades.length === 0) return 0;
    let weightedSum = 0;
    let totalWeight = 0;
    grades.forEach(g => {
      weightedSum += (g.score / g.maxScore) * 100 * g.weight;
      totalWeight += g.weight;
    });
    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  },

  _renderChart(container, grades) {
    if (grades.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:var(--spacing-md);"><div class="empty-state__text">No grades to chart yet.</div></div>`;
      return;
    }

    const assignments = Store.getAssignments();
    const data = grades.map(g => {
      const assignment = g.assignmentId ? assignments.find(a => a.id === g.assignmentId) : null;
      const label = assignment ? assignment.title.slice(0, 8) : g.course;
      const pct = Math.round((g.score / g.maxScore) * 100);
      return { label, pct };
    });

    const maxPct = Math.max(...data.map(d => d.pct), 100);

    container.innerHTML = `
      <div class="grade-chart">
        ${data.map(d => `
          <div class="grade-chart__bar">
            <div class="grade-chart__value">${d.pct}%</div>
            <div class="grade-chart__fill" style="height:${(d.pct / maxPct) * 100}px"></div>
            <div class="grade-chart__label">${d.label}</div>
          </div>`).join('')}
      </div>`;
  },

  _renderTable(container, grades) {
    const assignments = Store.getAssignments();

    if (grades.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:var(--spacing-md);"><div class="empty-state__text">No grades recorded.</div></div>`;
      return;
    }

    container.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Assignment</th>
              <th>Score</th>
              <th>Weight</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${grades.map(g => {
              const assignment = g.assignmentId ? assignments.find(a => a.id === g.assignmentId) : null;
              const pct = Math.round((g.score / g.maxScore) * 100);
              return `
                <tr>
                  <td>${g.course}</td>
                  <td>${assignment ? assignment.title : '—'}</td>
                  <td><strong>${g.score}/${g.maxScore}</strong> (${pct}%)</td>
                  <td>${Math.round(g.weight * 100)}%</td>
                  <td>
                    <button class="btn btn--danger btn--sm" onclick="Grades._delete('${g.id}')">Delete</button>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  },

  _showForm() {
    const assignments = Store.getAssignments();

    App.showModal('Add Grade', `
      <form id="grade-form">
        <div class="form-row">
          <div class="form-group">
            <label for="grade-course">Course *</label>
            <input class="form-control" id="grade-course" required>
          </div>
          <div class="form-group">
            <label for="grade-assignment">Link to Assignment</label>
            <select class="form-control" id="grade-assignment">
              <option value="">None</option>
              ${assignments.map(a => `<option value="${a.id}">${a.title} (${a.course})</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="grade-score">Score *</label>
            <input class="form-control" id="grade-score" type="number" min="0" required>
          </div>
          <div class="form-group">
            <label for="grade-max">Max Score *</label>
            <input class="form-control" id="grade-max" type="number" min="1" value="100" required>
          </div>
          <div class="form-group">
            <label for="grade-weight">Weight (0–1)</label>
            <input class="form-control" id="grade-weight" type="number" min="0" max="1" step="0.05" value="0.1">
          </div>
        </div>
        <div style="display:flex;gap:var(--spacing-sm);margin-top:var(--spacing-lg);">
          <button type="submit" class="btn btn--primary">Add Grade</button>
          <button type="button" class="btn btn--secondary" onclick="App.closeModal()">Cancel</button>
        </div>
      </form>`, () => {
      document.getElementById('grade-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!App.validateForm(e.target)) return;

        const assignmentId = document.getElementById('grade-assignment').value || null;
        const score = parseFloat(document.getElementById('grade-score').value);
        const maxScore = parseFloat(document.getElementById('grade-max').value);

        if (score > maxScore) {
          App.toast('Score cannot exceed max score', 'error');
          return;
        }

        Store.addGrade({
          course: document.getElementById('grade-course').value.trim(),
          assignmentId,
          score,
          maxScore,
          weight: parseFloat(document.getElementById('grade-weight').value) || 0.1
        });

        App.toast('Grade added', 'success');
        App.closeModal();
        this.render(document.getElementById('grades-content'));
        document.dispatchEvent(new CustomEvent('data-updated'));
      });
    });
  },

  _delete(id) {
    if (confirm('Delete this grade?')) {
      Store.deleteGrade(id);
      App.toast('Grade deleted', 'success');
      this.render(document.getElementById('grades-content'));
      document.dispatchEvent(new CustomEvent('data-updated'));
    }
  }
};

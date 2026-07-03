const STORAGE_KEY = 'studentLifeHub';

const Store = {
  _data: null,

  init() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        this._data = this._mergeWithSeed(parsed);
      } catch {
        this._data = this._buildFromSeed();
      }
    } else {
      this._data = this._buildFromSeed();
    }
    this.save();
    return this._data;
  },

  _buildFromSeed() {
    const user = MOCK_DATA.users.find(u => u.id === MOCK_DATA.currentUserId);
    return {
      currentUser: user,
      theme: MOCK_DATA.theme,
      classes: [...MOCK_DATA.classes],
      assignments: [...MOCK_DATA.assignments],
      studyBlocks: [...MOCK_DATA.studyBlocks],
      resources: [...MOCK_DATA.resources],
      groups: JSON.parse(JSON.stringify(MOCK_DATA.groups)),
      grades: [...MOCK_DATA.grades],
      activity: [...MOCK_DATA.activity]
    };
  },

  _mergeWithSeed(stored) {
    const seed = this._buildFromSeed();
    return {
      currentUser: stored.currentUser || seed.currentUser,
      theme: stored.theme || seed.theme,
      classes: stored.classes?.length ? stored.classes : seed.classes,
      assignments: stored.assignments?.length ? stored.assignments : seed.assignments,
      studyBlocks: stored.studyBlocks?.length ? stored.studyBlocks : seed.studyBlocks,
      resources: stored.resources?.length ? stored.resources : seed.resources,
      groups: stored.groups?.length ? stored.groups : seed.groups,
      grades: stored.grades?.length ? stored.grades : seed.grades,
      activity: stored.activity?.length ? stored.activity : seed.activity
    };
  },

  getData() {
    if (!this._data) this.init();
    return this._data;
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
  },

  reset() {
    localStorage.removeItem(STORAGE_KEY);
    this._data = this._buildFromSeed();
    this.save();
  },

  generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  },

  getUser(id) {
    return MOCK_DATA.users.find(u => u.id === id);
  },

  getUsers() {
    return MOCK_DATA.users;
  },

  setCurrentUser(userId) {
    const user = this.getUser(userId);
    if (user) {
      this._data.currentUser = user;
      this.save();
    }
  },

  setTheme(theme) {
    this._data.theme = theme;
    this.save();
  },

  // Classes CRUD
  getClasses() { return this._data.classes; },

  addClass(item) {
    const cls = { id: this.generateId('c'), ...item };
    this._data.classes.push(cls);
    this.save();
    Activity.log('create', `added class "${cls.name}"`);
    return cls;
  },

  updateClass(id, updates) {
    const idx = this._data.classes.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this._data.classes[idx] = { ...this._data.classes[idx], ...updates };
    this.save();
    Activity.log('update', `updated class "${this._data.classes[idx].name}"`);
    return this._data.classes[idx];
  },

  deleteClass(id) {
    const cls = this._data.classes.find(c => c.id === id);
    this._data.classes = this._data.classes.filter(c => c.id !== id);
    this.save();
    if (cls) Activity.log('delete', `removed class "${cls.name}"`);
  },

  // Assignments CRUD
  getAssignments() { return this._data.assignments; },

  addAssignment(item) {
    const assignment = { id: this.generateId('a'), ...item };
    this._data.assignments.push(assignment);
    this.save();
    Activity.log('create', `created assignment "${assignment.title}"`);
    return assignment;
  },

  updateAssignment(id, updates) {
    const idx = this._data.assignments.findIndex(a => a.id === id);
    if (idx === -1) return null;
    this._data.assignments[idx] = { ...this._data.assignments[idx], ...updates };
    this.save();
    Activity.log('update', `updated assignment "${this._data.assignments[idx].title}"`);
    return this._data.assignments[idx];
  },

  deleteAssignment(id) {
    const a = this._data.assignments.find(x => x.id === id);
    this._data.assignments = this._data.assignments.filter(x => x.id !== id);
    this.save();
    if (a) Activity.log('delete', `removed assignment "${a.title}"`);
  },

  // Study Blocks CRUD
  getStudyBlocks() { return this._data.studyBlocks; },

  addStudyBlock(item) {
    const block = { id: this.generateId('sb'), ...item };
    this._data.studyBlocks.push(block);
    this.save();
    Activity.log('create', `added study block "${block.subject}"`);
    return block;
  },

  updateStudyBlock(id, updates) {
    const idx = this._data.studyBlocks.findIndex(b => b.id === id);
    if (idx === -1) return null;
    this._data.studyBlocks[idx] = { ...this._data.studyBlocks[idx], ...updates };
    this.save();
    return this._data.studyBlocks[idx];
  },

  deleteStudyBlock(id) {
    const b = this._data.studyBlocks.find(x => x.id === id);
    this._data.studyBlocks = this._data.studyBlocks.filter(x => x.id !== id);
    this.save();
    if (b) Activity.log('delete', `removed study block "${b.subject}"`);
  },

  // Resources CRUD
  getResources() { return this._data.resources; },

  addResource(item) {
    const resource = {
      id: this.generateId('r'),
      createdAt: new Date().toISOString().split('T')[0],
      uploadedBy: this._data.currentUser.id,
      ...item
    };
    this._data.resources.push(resource);
    this.save();
    Activity.log('share', `shared ${resource.title}`);
    return resource;
  },

  deleteResource(id) {
    const r = this._data.resources.find(x => x.id === id);
    this._data.resources = this._data.resources.filter(x => x.id !== id);
    this.save();
    if (r) Activity.log('delete', `removed resource "${r.title}"`);
  },

  // Groups
  getGroups() { return this._data.groups; },

  addGroupTask(groupId, task) {
    const group = this._data.groups.find(g => g.id === groupId);
    if (!group) return null;
    const newTask = { id: Store.generateId('gt'), status: 'todo', ...task };
    group.tasks.push(newTask);
    this.save();
    Activity.log('create', `added group task "${newTask.title}"`);
    return newTask;
  },

  updateGroupTask(groupId, taskId, updates) {
    const group = this._data.groups.find(g => g.id === groupId);
    if (!group) return null;
    const idx = group.tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return null;
    const wasDone = group.tasks[idx].status === 'done';
    group.tasks[idx] = { ...group.tasks[idx], ...updates };
    this.save();
    if (!wasDone && group.tasks[idx].status === 'done') {
      Activity.log('complete', `completed "${group.tasks[idx].title}"`);
    } else {
      Activity.log('update', `updated "${group.tasks[idx].title}"`);
    }
    return group.tasks[idx];
  },

  deleteGroupTask(groupId, taskId) {
    const group = this._data.groups.find(g => g.id === groupId);
    if (!group) return;
    const task = group.tasks.find(t => t.id === taskId);
    group.tasks = group.tasks.filter(t => t.id !== taskId);
    this.save();
    if (task) Activity.log('delete', `removed group task "${task.title}"`);
  },

  // Grades CRUD
  getGrades() { return this._data.grades; },

  addGrade(item) {
    const grade = { id: this.generateId('g'), ...item };
    this._data.grades.push(grade);
    this.save();
    Activity.log('grade', `added grade ${grade.score}/${grade.maxScore} for ${grade.course}`);
    return grade;
  },

  updateGrade(id, updates) {
    const idx = this._data.grades.findIndex(g => g.id === id);
    if (idx === -1) return null;
    this._data.grades[idx] = { ...this._data.grades[idx], ...updates };
    this.save();
    return this._data.grades[idx];
  },

  deleteGrade(id) {
    this._data.grades = this._data.grades.filter(g => g.id !== id);
    this.save();
  },

  // Activity
  getActivity() { return this._data.activity; },

  addActivity(entry) {
    const act = { id: this.generateId('act'), timestamp: new Date().toISOString(), userId: this._data.currentUser.id, ...entry };
    this._data.activity.unshift(act);
    if (this._data.activity.length > 100) {
      this._data.activity = this._data.activity.slice(0, 100);
    }
    this.save();
    return act;
  }
};

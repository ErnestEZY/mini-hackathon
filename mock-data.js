const MOCK_DATA = {
  users: [
    { id: 'u1', name: 'Alex Young', avatar: 'AY' },
    { id: 'u2', name: 'Alice Chen', avatar: 'AC' },
    { id: 'u3', name: 'Bob Martinez', avatar: 'BM' }
  ],

  currentUserId: 'u1',
  theme: 'dark',

  classes: [
    { id: 'c1', name: 'Intro to Computer Science', day: 1, startTime: '09:00', endTime: '10:30', room: 'Hall A-201', instructor: 'Dr. Smith' },
    { id: 'c2', name: 'Calculus II', day: 1, startTime: '11:00', endTime: '12:30', room: 'Math B-105', instructor: 'Prof. Johnson' },
    { id: 'c3', name: 'English Literature', day: 2, startTime: '10:00', endTime: '11:30', room: 'Lib C-302', instructor: 'Dr. Williams' },
    { id: 'c4', name: 'Biology Lab', day: 3, startTime: '14:00', endTime: '17:00', room: 'Sci D-101', instructor: 'Dr. Patel' },
    { id: 'c5', name: 'World History', day: 4, startTime: '13:00', endTime: '14:30', room: 'Hall E-204', instructor: 'Prof. Garcia' }
  ],

  assignments: [
    { id: 'a1', title: 'CS101 Problem Set 3', course: 'CS101', dueDate: getRelativeDate(2), priority: 'high', status: 'in-progress' },
    { id: 'a2', title: 'Calculus Integration Quiz', course: 'MATH201', dueDate: getRelativeDate(5), priority: 'medium', status: 'todo' },
    { id: 'a3', title: 'Literature Essay Draft', course: 'ENG102', dueDate: getRelativeDate(-1), priority: 'high', status: 'todo' },
    { id: 'a4', title: 'Bio Lab Report', course: 'BIO101', dueDate: getRelativeDate(7), priority: 'medium', status: 'todo' },
    { id: 'a5', title: 'History Research Paper', course: 'HIST150', dueDate: getRelativeDate(10), priority: 'low', status: 'todo' },
    { id: 'a6', title: 'CS101 Midterm Project', course: 'CS101', dueDate: getRelativeDate(-3), priority: 'high', status: 'submitted', gradeId: 'g1' },
    { id: 'a7', title: 'Calculus Homework 5', course: 'MATH201', dueDate: getRelativeDate(-7), priority: 'medium', status: 'graded', gradeId: 'g2' }
  ],

  studyBlocks: [
    { id: 'sb1', day: 1, startTime: '15:00', endTime: '17:00', subject: 'CS101 Review', assignmentId: 'a1' },
    { id: 'sb2', day: 2, startTime: '14:00', endTime: '16:00', subject: 'Calculus Practice', assignmentId: 'a2' },
    { id: 'sb3', day: 3, startTime: '09:00', endTime: '11:00', subject: 'Essay Writing', assignmentId: 'a3' },
    { id: 'sb4', day: 5, startTime: '10:00', endTime: '12:00', subject: 'History Research', assignmentId: 'a5' }
  ],

  resources: [
    { id: 'r1', title: 'CS101 Lecture Notes Ch.5', type: 'pdf', course: 'CS101', uploadedBy: 'u2', url: 'cs101-notes-ch5.pdf', createdAt: getRelativeDate(-5) },
    { id: 'r2', title: 'Calculus Formula Sheet', type: 'pdf', course: 'MATH201', uploadedBy: 'u3', url: 'calc-formulas.pdf', createdAt: getRelativeDate(-3) },
    { id: 'r3', title: 'Bio Lab Safety Slides', type: 'slides', course: 'BIO101', uploadedBy: 'u2', url: 'bio-safety-slides.pptx', createdAt: getRelativeDate(-2) },
    { id: 'r4', title: 'Khan Academy - Integration', type: 'link', course: 'MATH201', uploadedBy: 'u1', url: 'https://khanacademy.org/integration', createdAt: getRelativeDate(-1) }
  ],

  groups: [
    {
      id: 'g1',
      name: 'CS101 Project Team',
      members: ['u1', 'u2', 'u3'],
      tasks: [
        { id: 'gt1', title: 'Set up project repository', assignee: 'u1', dueDate: getRelativeDate(-2), status: 'done' },
        { id: 'gt2', title: 'Design UI mockups', assignee: 'u2', dueDate: getRelativeDate(1), status: 'in-progress' },
        { id: 'gt3', title: 'Implement backend API', assignee: 'u3', dueDate: getRelativeDate(4), status: 'todo' },
        { id: 'gt4', title: 'Write documentation', assignee: 'u1', dueDate: getRelativeDate(6), status: 'todo' }
      ]
    },
    {
      id: 'g2',
      name: 'Bio Lab Group',
      members: ['u1', 'u2'],
      tasks: [
        { id: 'gt5', title: 'Prepare lab samples', assignee: 'u2', dueDate: getRelativeDate(0), status: 'in-progress' },
        { id: 'gt6', title: 'Record experiment data', assignee: 'u1', dueDate: getRelativeDate(2), status: 'todo' },
        { id: 'gt7', title: 'Draft group report', assignee: 'u1', dueDate: getRelativeDate(5), status: 'todo' }
      ]
    }
  ],

  grades: [
    { id: 'g1', assignmentId: 'a6', score: 88, maxScore: 100, weight: 0.25, course: 'CS101' },
    { id: 'g2', assignmentId: 'a7', score: 92, maxScore: 100, weight: 0.1, course: 'MATH201' },
    { id: 'g3', assignmentId: null, score: 85, maxScore: 100, weight: 0.15, course: 'ENG102' },
    { id: 'g4', assignmentId: null, score: 78, maxScore: 100, weight: 0.2, course: 'BIO101' }
  ],

  activity: [
    { id: 'act1', timestamp: getRelativeDateTime(-1, 10), userId: 'u2', action: 'share', detail: 'shared CS101 Lecture Notes Ch.5' },
    { id: 'act2', timestamp: getRelativeDateTime(-1, 14), userId: 'u3', action: 'complete', detail: 'completed "Set up project repository"' },
    { id: 'act3', timestamp: getRelativeDateTime(-2, 9), userId: 'u1', action: 'create', detail: 'created assignment "CS101 Problem Set 3"' },
    { id: 'act4', timestamp: getRelativeDateTime(-2, 16), userId: 'u3', action: 'share', detail: 'shared Calculus Formula Sheet' },
    { id: 'act5', timestamp: getRelativeDateTime(-3, 11), userId: 'u2', action: 'update', detail: 'updated "Design UI mockups" to in-progress' },
    { id: 'act6', timestamp: getRelativeDateTime(-4, 8), userId: 'u1', action: 'grade', detail: 'received grade 92% on Calculus Homework 5' }
  ]
};

function getRelativeDate(daysFromNow) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function getRelativeDateTime(daysFromNow, hour) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

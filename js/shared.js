const STORAGE_KEYS = {
  items: "campusweek_items",
  study: "campusweek_study",
  resources: "campusweek_resources",
  group: "campusweek_group",
  classes: "campusweek_classes",
  grades: "campusweek_grades",
  activity: "campusweek_activity",
  clubs: "campusweek_clubs",
  library: "campusweek_library",
  gamify: "campusweek_gamify",
  profile: "campusweek_profile",
  coffee: "campusweek_coffee",
  auth: "campusweek_auth",
  theme: "campusweek_theme",
  notifications: "campusweek_notifications",
  billing: "campusweek_billing",
  sosNotes: "campusweek_sos_notes",
  cgpa: "campusweek_cgpa",
  attendance: "campusweek_attendance",
  squadChat: "campusweek_squad_chat",
  feedback: "campusweek_feedback",
  bulletin: "campusweek_bulletin",
  exams: "campusweek_exams",
};

const FEEDBACK_CATEGORIES = {
  general: { label: "General", icon: "💬" },
  academics: { label: "Academics", icon: "📚" },
  facilities: { label: "Facilities", icon: "🏛️" },
  billing: { label: "Billing & fees", icon: "💳" },
  support: { label: "IT & support", icon: "💻" },
};

const FEEDBACK_FAQ = [
  { q: "How do I add or drop a class?", a: "Use the Registrar portal or visit Student Union ground floor during office hours (Mon–Fri, 9 AM–4 PM). Add/drop deadlines are listed on the academic calendar." },
  { q: "Where can I pay semester subject fees?", a: "Open Billing in Survive Uni to see pending payments, or pay through the university finance portal linked from your student email." },
  { q: "How do I book a library group room?", a: "Central Library Level 3 rooms can be booked online with your student login. Bring your ID for after-hours access." },
  { q: "Who do I contact about Wi‑Fi or email issues?", a: "IT Help Desk in Hall A (A-110) or submit a ticket under IT & support feedback below — typical response within 1 business day." },
  { q: "How is my CGPA calculated?", a: "Your cumulative GPA uses the 4.0 scale: sum of (grade points × credits) ÷ total credits. See Transcript for semester breakdowns." },
];

const TRANSCRIPT_SEMESTERS = ["Fall 2025", "Spring 2025", "Fall 2024", "Spring 2024"];

const DEMO_USERS = [
  { email: "alex@surviveuni.edu", password: "student123", name: "Alex Mercer", major: "Computer Science", university: "State University", avatarEmoji: "🎓" },
  { email: "sam@surviveuni.edu", password: "squad456", name: "Sam Chen", major: "Mathematics", university: "State University", avatarEmoji: "📚" },
];

const CATEGORIES = {
  class: { label: "Class", badgeClass: "badge--class" },
  assignment: { label: "Assignment", badgeClass: "badge--assignment" },
  club: { label: "Club", badgeClass: "badge--club" },
  social: { label: "Social", badgeClass: "badge--social" },
};

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_NAMES_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return String(Date.now()) + Math.random().toString(36).slice(2);
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getWeekBounds(referenceDate = new Date()) {
  const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { monday, sunday };
}

function getWeekDays() {
  const { monday } = getWeekBounds();
  return DAY_NAMES.map((name, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return { name, iso: toISODate(date), date };
  });
}

function formatWeekLabel() {
  const { monday, sunday } = getWeekBounds();
  const startMonth = MONTH_NAMES[monday.getMonth()];
  const endMonth = MONTH_NAMES[sunday.getMonth()];
  const startDay = monday.getDate();
  const endDay = sunday.getDate();
  return `Week of ${startMonth} ${startDay} \u2013 ${endMonth} ${endDay}`;
}

function updateTopBarWeekLabel() {
  const el = document.getElementById("topbar-week-label");
  if (!el) return;
  el.textContent = formatWeekLabel();
}

function isInCurrentWeek(isoDate) {
  const { monday, sunday } = getWeekBounds();
  const date = parseISODate(isoDate);
  return date >= monday && date <= sunday;
}

function isToday(isoDate) {
  return isoDate === toISODate(new Date());
}

function isTomorrow(isoDate) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return isoDate === toISODate(tomorrow);
}

function getUrgencyLabel(isoDate) {
  if (isToday(isoDate)) return { text: "Due today", class: "badge--urgent" };
  if (isTomorrow(isoDate)) return { text: "Tomorrow", class: "badge--soon" };
  return null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function announce(message) {
  const region = document.getElementById("status-region");
  if (!region) return;
  region.textContent = message;
  setTimeout(() => {
    if (region.textContent === message) region.textContent = "";
  }, 3000);
}

function getCurrentPageName() {
  let path = window.location.pathname.split("/").pop() || "index.html";
  if (path.indexOf(".") === -1) path += ".html";
  if (path === ".html") path = "index.html";
  return path;
}

function isInPagesFolder() {
  return window.location.pathname.includes("/pages/");
}

function rootHref() {
  return isInPagesFolder() ? "../index.html" : "index.html";
}

function pageHref(filename) {
  return isInPagesFolder() ? filename : `pages/${filename}`;
}

function brandHref() {
  if (getCurrentUser()) return pageHref("dashboard.html");
  return rootHref();
}

function renderHeaderUtilitiesHtml(options = {}) {
  const { showNotif = true, variant = "sidebar" } = options;
  const unreadCount = getUnreadBulletinCount();
  const toolClass = variant === "topbar" ? "topbar-tool-btn" : "header-tool-btn";

  return `
    <div class="${variant === "topbar" ? "topbar__utilities" : "header__utilities"}">
      <button type="button" class="${toolClass}" id="theme-toggle-btn" aria-label="Toggle theme">
        <span aria-hidden="true">🌙</span>
      </button>
      ${showNotif ? `
      <a href="${pageHref("bulletin.html")}?tab=daily" class="${toolClass} ${toolClass}--notif" aria-label="Notifications${unreadCount ? `, ${unreadCount} unread` : ""}">
        <span aria-hidden="true">🔔</span>
        ${unreadCount ? `<span class="${toolClass}__badge">${unreadCount}</span>` : ""}
      </a>` : ""}
      ${renderAccountDropdownHtml({ variant })}
    </div>
  `;
}

function renderTopBarGamifyHtml() {
  const state = getGamifyState();
  const level = Math.floor(state.xp / 100) + 1;
  const xpInLevel = state.xp % 100;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return `
    <a href="${pageHref("dashboard.html")}#rewards-panel" class="topbar-gamify" aria-label="Level ${level}, ${state.xp} XP">
      <span class="topbar-gamify__level">Lv ${level}</span>
      <span class="topbar-gamify__title">${title}</span>
      <span class="topbar-gamify__bar"><span class="topbar-gamify__fill" style="width:${xpInLevel}%"></span></span>
      <span class="topbar-gamify__xp">${state.xp} XP</span>
    </a>
  `;
}

function renderTopBarHtml() {
  return `
    <div class="topbar__inner">
      <button type="button" class="topbar-menu-btn" id="nav-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="app-sidebar">
        <span class="topbar-menu-btn__icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
      <p class="topbar__week" id="topbar-week-label">${formatWeekLabel()}</p>
      <div class="topbar__actions">
        ${renderTopBarGamifyHtml()}
        ${renderHeaderUtilitiesHtml({ variant: "topbar" })}
      </div>
    </div>
  `;
}

function initTopBar() {
  const path = getCurrentPageName();
  if (path === "login.html") return;

  let topbar = document.getElementById("topbar");
  if (!topbar) {
    topbar = document.createElement("header");
    topbar.className = "topbar";
    topbar.id = "topbar";
    const mainEl = document.querySelector(".main");
    if (mainEl) mainEl.parentNode.insertBefore(topbar, mainEl);
    else document.body.insertBefore(topbar, document.body.firstChild);
  }

  topbar.innerHTML = renderTopBarHtml();
  updateTopBarWeekLabel();
}

function setActiveNav() {
  const path = getCurrentPageName();
  document.querySelectorAll(".site-nav__link").forEach((link) => {
    const href = link.getAttribute("href");
    const linkPage = href.split("/").pop();
    const isActive = linkPage === path;
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function populateDaySelect(selectEl) {
  if (!selectEl) return;
  const weekDays = getWeekDays();
  const todayIso = toISODate(new Date());

  selectEl.innerHTML = weekDays
    .map((day, i) => {
      const label = `${DAY_NAMES_SHORT[i]} (${MONTH_NAMES[day.date.getMonth()]} ${day.date.getDate()})`;
      const selected = day.iso === todayIso ? " selected" : "";
      return `<option value="${day.iso}"${selected}>${label}</option>`;
    })
    .join("");
}

function loadFromStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fall through */
  }
  return null;
}

function saveToStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function loadItems() {
  const stored = loadFromStorage(STORAGE_KEYS.items);
  if (stored) {
    return stored.map((item) => ({ assignee: "", ...item }));
  }
  return null;
}

function saveItems(items) {
  saveToStorage(STORAGE_KEYS.items, items);
}

function createSeedItems() {
  const weekDays = getWeekDays();
  const pick = (index) => weekDays[Math.min(index, weekDays.length - 1)].iso;
  const now = new Date().toISOString();

  return [
    { id: generateId(), title: "CS101 Lecture", category: "class", dueDate: pick(0), note: "Room B204, 9:00 AM", assignee: "", done: false, createdAt: now },
    { id: generateId(), title: "MATH201 Tutorial", category: "class", dueDate: pick(1), note: "Bring problem set 4", assignee: "", done: false, createdAt: now },
    { id: generateId(), title: "Lab Report \u2014 Sorting Algorithms", category: "assignment", dueDate: pick(2), note: "Submit on Canvas by 11:59 PM", assignee: "Sam", done: false, createdAt: now },
    { id: generateId(), title: "Essay draft \u2014 Modern Philosophy", category: "assignment", dueDate: pick(3), note: "Min. 1,500 words", assignee: "", done: false, createdAt: now },
    { id: generateId(), title: "Debate Club signup", category: "club", dueDate: pick(4), note: "Student union booth", assignee: "Alex", done: true, createdAt: now },
    { id: generateId(), title: "Coffee with Alex", category: "social", dueDate: pick(5), note: "Campus caf\u00e9, 3 PM", assignee: "", done: false, createdAt: now },
  ];
}

function getOrSeedItems() {
  let items = loadItems();
  if (!items) {
    items = createSeedItems();
    saveItems(items);
  }
  return items;
}

function createSeedStudy() {
  const weekDays = getWeekDays();
  const pick = (index) => weekDays[Math.min(index, weekDays.length - 1)].iso;
  const now = new Date().toISOString();

  return [
    { id: generateId(), title: "Revise CS101 sorting algorithms", day: pick(1), duration: 60, done: false, createdAt: now },
    { id: generateId(), title: "MATH201 problem set practice", day: pick(2), duration: 90, done: false, createdAt: now },
    { id: generateId(), title: "Philosophy essay reading", day: pick(4), duration: 30, done: false, createdAt: now },
  ];
}

function getOrSeedStudy() {
  let blocks = loadFromStorage(STORAGE_KEYS.study);
  if (!blocks) {
    blocks = createSeedStudy();
    saveToStorage(STORAGE_KEYS.study, blocks);
  }
  return blocks;
}

function createSeedResources() {
  const now = new Date().toISOString();

  return [
    { id: generateId(), title: "MIT OpenCourseWare \u2014 Introduction to Algorithms", url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/", subject: "CS101", type: "link", uploadedBy: "Alice", done: false, createdAt: now },
    { id: generateId(), title: "Khan Academy \u2014 Calculus basics", url: "https://www.khanacademy.org/math/calculus-1", subject: "MATH201", type: "link", uploadedBy: "Bob", done: false, createdAt: now },
    { id: generateId(), title: "Purdue OWL \u2014 MLA formatting guide", url: "https://owl.purdue.edu/owl/research_and_citation/mla_style/mla_formatting_and_style_guide/mla_general_format.html", subject: "Philosophy", type: "doc", uploadedBy: "Sam", done: true, createdAt: now },
    { id: generateId(), title: "CS101 Lecture Slides Ch.5", url: "cs101-slides-ch5.pdf", subject: "CS101", type: "slides", uploadedBy: "Alex", done: false, createdAt: now },
  ];
}

function getOrSeedResources() {
  let resources = loadFromStorage(STORAGE_KEYS.resources);
  if (!resources) {
    resources = createSeedResources();
    saveToStorage(STORAGE_KEYS.resources, resources);
  }
  return resources.map((r) => ({
    type: "link",
    uploadedBy: "You",
    ...r,
  }));
}

function createSeedGroup() {
  const weekDays = getWeekDays();
  const pick = (index) => weekDays[Math.min(index, weekDays.length - 1)].iso;
  const now = new Date().toISOString();

  return [
    { id: generateId(), title: "Split lab report sections", assignee: "Sam", dueDate: pick(2), note: "Sam: intro + methods", done: false, createdAt: now },
    { id: generateId(), title: "Print poster for club fair", assignee: "Alex", dueDate: pick(3), note: "Student union print shop", done: false, createdAt: now },
    { id: generateId(), title: "Book study room for revision", assignee: "Jordan", dueDate: pick(4), note: "Library level 3", done: true, createdAt: now },
  ];
}

function getOrSeedGroup() {
  let tasks = loadFromStorage(STORAGE_KEYS.group);
  if (!tasks) {
    tasks = createSeedGroup();
    saveToStorage(STORAGE_KEYS.group, tasks);
  }
  return tasks.map((task) => ({ note: "", ...task }));
}

function saveGroupTasks(tasks) {
  saveToStorage(STORAGE_KEYS.group, tasks);
}

const CAMPUS_BUILDINGS = [
  {
    id: "quad",
    name: "Main Quad",
    short: "Quad",
    icon: "🌳",
    x: 50, y: 50,
    description: "The heart of campus — meet friends, find event boards, and orient yourself.",
    tips: "Stand facing north: Hall A is ahead, Library is to your left, Student Union is behind you.",
    facilities: ["Event board", "Outdoor seating", "Campus info kiosk"],
    rooms: [],
  },
  {
    id: "hall-a",
    name: "Hall A",
    short: "A",
    icon: "🏛️",
    x: 50, y: 16,
    description: "Main lecture halls for CS, Engineering, and large intro courses.",
    tips: "Room A-2xx is on the 2nd floor. Arrive 5 min early — lecture halls fill fast.",
    facilities: ["Lecture halls", "Projector rooms", "Faculty office wing"],
    rooms: ["A-201", "A-204"],
  },
  {
    id: "math-b",
    name: "Math Building B",
    short: "B",
    icon: "📐",
    x: 82, y: 38,
    description: "Tutorials and seminars for mathematics and statistics.",
    tips: "Enter from the east walkway. Tutorial rooms B-1xx are on the ground floor.",
    facilities: ["Tutorial rooms", "Whiteboard study nooks"],
    rooms: ["B-105"],
  },
  {
    id: "library",
    name: "Central Library",
    short: "Lib",
    icon: "📚",
    x: 18, y: 38,
    description: "Quiet study zones, group rooms, and the main campus collection.",
    tips: "Level 3 has bookable group study rooms. Bring your student ID for after-hours access.",
    facilities: ["Silent study", "Group rooms", "Printing", "C-302 seminar room"],
    rooms: ["C-302"],
  },
  {
    id: "sci-d",
    name: "Science Block D",
    short: "D",
    icon: "🔬",
    x: 50, y: 82,
    description: "Labs for biology, chemistry, and hands-on science courses.",
    tips: "Wear closed-toe shoes for labs. Check the timetable board outside D-101.",
    facilities: ["Teaching labs", "Prep rooms", "Safety station"],
    rooms: ["D-101"],
  },
  {
    id: "union",
    name: "Student Union",
    short: "SU",
    icon: "🎉",
    x: 78, y: 72,
    description: "Clubs, societies, print shop, and the main student hangout space.",
    tips: "Club sign-ups happen at the ground-floor booth during welcome week.",
    facilities: ["Club booths", "Print shop", "Common room"],
    rooms: ["E-204"],
  },
  {
    id: "cafe",
    name: "Campus Café",
    short: "☕",
    icon: "☕",
    x: 22, y: 72,
    description: "Coffee, snacks, and the unofficial meeting point between classes.",
    tips: "Peak hours are 10–11 AM and 2–3 PM. Mobile order if you're in a rush.",
    facilities: ["Coffee bar", "Grab-and-go food", "Outdoor terrace"],
    rooms: [],
  },
];

function getTodayDayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

function formatTime(time24) {
  if (!time24) return "";
  const [h, m] = time24.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${ampm}`;
}

function getBuilding(buildingId) {
  return CAMPUS_BUILDINGS.find((b) => b.id === buildingId) || null;
}

function createSeedClasses() {
  const now = new Date().toISOString();
  return [
    { id: generateId(), name: "Intro to Computer Science", day: 0, startTime: "09:00", endTime: "10:30", buildingId: "hall-a", room: "A-201", instructor: "Dr. Smith", createdAt: now },
    { id: generateId(), name: "Calculus II", day: 0, startTime: "11:00", endTime: "12:30", buildingId: "math-b", room: "B-105", instructor: "Prof. Johnson", createdAt: now },
    { id: generateId(), name: "English Literature", day: 1, startTime: "10:00", endTime: "11:30", buildingId: "library", room: "C-302", instructor: "Dr. Williams", createdAt: now },
    { id: generateId(), name: "Biology Lab", day: 2, startTime: "14:00", endTime: "17:00", buildingId: "sci-d", room: "D-101", instructor: "Dr. Patel", createdAt: now },
    { id: generateId(), name: "World History", day: 3, startTime: "13:00", endTime: "14:30", buildingId: "union", room: "E-204", instructor: "Prof. Garcia", createdAt: now },
  ];
}

function getOrSeedClasses() {
  let classes = loadFromStorage(STORAGE_KEYS.classes);
  if (!classes) {
    classes = createSeedClasses();
    saveToStorage(STORAGE_KEYS.classes, classes);
  }
  return classes;
}

function saveClasses(classes) {
  saveToStorage(STORAGE_KEYS.classes, classes);
}

const CAMPUS_QUICK_INFO = [
  {
    id: "about-uni",
    icon: "🏫",
    label: "About the university",
    x: 32, y: 58,
    title: "State University at a glance",
    summary: "18,000 students · 120+ programs · main campus since 1892.",
    details: "State University is a public research campus with strong CS, engineering, and liberal arts paths. Most first-years live within a 10-minute walk of the Main Quad.",
    links: [
      { label: "Virtual campus tour", href: "#" },
      { label: "History & mission", href: "#" },
    ],
    relatedBuilding: "quad",
  },
  {
    id: "registrar",
    icon: "📋",
    label: "Registrar & enrollment",
    x: 72, y: 68,
    title: "Registrar & enrollment",
    summary: "Add/drop deadlines, transcripts, and course registration.",
    details: "Visit the Student Union ground floor during office hours (Mon–Fri 9 AM–4 PM). Bring your student ID for transcript requests.",
    links: [
      { label: "Academic calendar", href: "#" },
      { label: "Request a transcript", href: "#" },
    ],
    relatedBuilding: "union",
  },
  {
    id: "library-hours",
    icon: "📚",
    label: "Library hours & rooms",
    x: 12, y: 48,
    title: "Central Library",
    summary: "Open 7 AM–11 PM weekdays · group rooms on Level 3.",
    details: "Book study rooms online with your student login. Printing and scanning are available at the front desk. After-hours access requires your ID card.",
    links: [
      { label: "Book a group room", href: "#" },
      { label: "Browse catalog", href: "library.html" },
    ],
    relatedBuilding: "library",
  },
  {
    id: "it-help",
    icon: "💻",
    label: "IT & Wi‑Fi help",
    x: 62, y: 28,
    title: "IT Help Desk",
    summary: "Campus Wi‑Fi, email, and laptop loaner support.",
    details: "Connect to SU-Student network with your university email. For password resets, visit Hall A room A-110 or chat with IT online.",
    links: [
      { label: "Reset password", href: "#" },
      { label: "Software downloads", href: "#" },
    ],
    relatedBuilding: "hall-a",
  },
  {
    id: "safety",
    icon: "🛡️",
    label: "Campus safety",
    x: 88, y: 55,
    title: "Campus safety & emergency",
    summary: "Blue-light phones on every path · 24/7 security escort.",
    details: "Call campus security from any blue-light phone or dial the emergency line saved in your student app. SafeWalk escorts are free after dark.",
    links: [
      { label: "Emergency contacts", href: "#" },
      { label: "Report an incident", href: "#" },
    ],
    relatedBuilding: "union",
  },
  {
    id: "dining",
    icon: "🍽️",
    label: "Dining & meal plans",
    x: 28, y: 78,
    title: "Dining on campus",
    summary: "Campus Café, Union food court, and meal-plan kiosks.",
    details: "Peak lunch is 12–1:30 PM. Mobile order at the Campus Café to skip the line between classes. Vegetarian and halal options at the Union food court.",
    links: [
      { label: "Today's menu", href: "#" },
      { label: "Meal plan balance", href: "#" },
    ],
    relatedBuilding: "cafe",
  },
];

function getCampusInfo(infoId) {
  return CAMPUS_QUICK_INFO.find((i) => i.id === infoId) || null;
}

function toISODateOnly(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPastClassDate(dayIdx, weeksAgo) {
  const today = new Date();
  const todayIdx = getTodayDayIndex();
  const diff = todayIdx - dayIdx + weeksAgo * 7;
  const date = new Date(today);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - diff);
  return date;
}

function createSeedAttendance(classes) {
  const records = [];
  const patterns = [true, true, true, true, false, true, true, false, true, true];
  let patternIdx = 0;

  classes.forEach((cls) => {
    for (let w = 1; w <= 4; w++) {
      const date = getPastClassDate(cls.day, w);
      if (date > new Date()) continue;
      records.push({
        id: generateId(),
        classId: cls.id,
        date: toISODateOnly(date),
        present: patterns[patternIdx % patterns.length],
      });
      patternIdx += 1;
    }
  });

  return records;
}

function getOrSeedAttendance(classes) {
  let records = loadFromStorage(STORAGE_KEYS.attendance);
  if (!records) {
    records = createSeedAttendance(classes);
    saveToStorage(STORAGE_KEYS.attendance, records);
  }
  return records;
}

function saveAttendance(records) {
  saveToStorage(STORAGE_KEYS.attendance, records);
}

function computeAttendanceStats(records) {
  if (!records.length) return { rate: 0, present: 0, total: 0, absent: 0 };
  const present = records.filter((r) => r.present).length;
  const total = records.length;
  return {
    rate: Math.round((present / total) * 100),
    present,
    total,
    absent: total - present,
  };
}

function createSeedSquadChat() {
  const now = Date.now();
  return [
    { id: generateId(), author: "Sam Chen", avatar: "📚", text: "Anyone have the CS101 lecture slides from Tuesday?", createdAt: new Date(now - 7200000).toISOString() },
    { id: generateId(), author: "Alex Mercer", avatar: "🎓", text: "Just uploaded them to Campus Shelf — check the CS101 link.", createdAt: new Date(now - 5400000).toISOString() },
    { id: generateId(), author: "Jordan Lee", avatar: "✏️", text: "Who's handling the history essay intro?", createdAt: new Date(now - 3600000).toISOString() },
    { id: generateId(), author: "Sam Chen", avatar: "📚", text: "I can draft it tonight if someone proofreads tomorrow.", createdAt: new Date(now - 1800000).toISOString() },
  ];
}

function getOrSeedSquadChat() {
  let messages = loadFromStorage(STORAGE_KEYS.squadChat);
  if (!messages) {
    messages = createSeedSquadChat();
    saveToStorage(STORAGE_KEYS.squadChat, messages);
  }
  return messages;
}

function saveSquadChat(messages) {
  saveToStorage(STORAGE_KEYS.squadChat, messages);
}

function createSeedFeedback() {
  const now = new Date().toISOString();
  return [
    {
      id: generateId(),
      category: "facilities",
      subject: "Library AC too cold on Level 3",
      message: "The group study rooms on Level 3 are freezing after 6 PM. Could facilities adjust the thermostat?",
      status: "answered",
      response: "Thanks for reporting this — facilities will adjust HVAC in Zone C from next week.",
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      respondedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: generateId(),
      category: "academics",
      subject: "CS101 lecture recording access",
      message: "Where can I find recordings if I miss a lecture?",
      status: "answered",
      response: "Recordings are posted within 24 hours on the CS101 Canvas page under Lectures → Recordings.",
      createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
      respondedAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    },
  ];
}

function getOrSeedFeedback() {
  let items = loadFromStorage(STORAGE_KEYS.feedback);
  if (!items) {
    items = createSeedFeedback();
    saveToStorage(STORAGE_KEYS.feedback, items);
  }
  return items;
}

function saveFeedback(items) {
  saveToStorage(STORAGE_KEYS.feedback, items);
}

function createSeedBulletin() {
  const now = Date.now();
  return [
    {
      id: generateId(),
      title: "Final exam timetable released",
      body: "The Fall 2025 final exam schedule is now live. Check the Exam Schedule tab for your dates, rooms, and seat numbers.",
      category: "exam",
      pinned: true,
      read: false,
      publishedAt: new Date(now - 3600000).toISOString(),
    },
    {
      id: generateId(),
      title: "Library extended hours — exam period",
      body: "Central Library will stay open until 1 AM from Dec 1–15. Group rooms must still be booked online.",
      category: "general",
      pinned: false,
      read: false,
      publishedAt: new Date(now - 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: "Add/drop deadline reminder",
      body: "Last day to add or drop courses without a W grade is Friday. See the Registrar in Student Union if you need help.",
      category: "academic",
      pinned: false,
      read: true,
      publishedAt: new Date(now - 172800000).toISOString(),
    },
    {
      id: generateId(),
      title: "Campus Wi‑Fi maintenance",
      body: "SU-Student network will be down Sunday 2–4 AM for upgrades. Use mobile data as backup if studying overnight.",
      category: "general",
      pinned: false,
      read: true,
      publishedAt: new Date(now - 259200000).toISOString(),
    },
  ];
}

function getOrSeedBulletin() {
  let items = loadFromStorage(STORAGE_KEYS.bulletin);
  if (!items) {
    items = createSeedBulletin();
    saveToStorage(STORAGE_KEYS.bulletin, items);
  }
  return items;
}

function saveBulletin(items) {
  saveToStorage(STORAGE_KEYS.bulletin, items);
}

function createSeedExams() {
  const now = new Date().toISOString();
  return [
    { id: generateId(), course: "CS101", title: "Final Examination", examDate: "2025-12-12", startTime: "14:00", endTime: "16:00", buildingId: "hall-a", room: "A-201", seat: "24", status: "scheduled", createdAt: now },
    { id: generateId(), course: "MATH201", title: "Final Examination", examDate: "2025-12-10", startTime: "09:00", endTime: "11:00", buildingId: "math-b", room: "B-105", seat: "11", status: "scheduled", createdAt: now },
    { id: generateId(), course: "ENG102", title: "Final Examination", examDate: "2025-12-14", startTime: "10:00", endTime: "12:00", buildingId: "library", room: "C-302", seat: "7", status: "scheduled", createdAt: now },
    { id: generateId(), course: "BIO101", title: "Lab Practical", examDate: "2025-12-08", startTime: "13:00", endTime: "15:00", buildingId: "sci-d", room: "D-101", seat: "3", status: "scheduled", createdAt: now },
  ];
}

function getOrSeedExams() {
  let items = loadFromStorage(STORAGE_KEYS.exams);
  if (!items) {
    items = createSeedExams();
    saveToStorage(STORAGE_KEYS.exams, items);
  }
  return items;
}

function saveExams(items) {
  saveToStorage(STORAGE_KEYS.exams, items);
}

function getUnreadBulletinCount() {
  const uniUnread = getOrSeedBulletin().filter((b) => !b.read).length;
  const dailyUnread = getOrSeedNotifications().filter((n) => !n.read).length;
  return uniUnread + dailyUnread;
}

function saveResources(resources) {
  saveToStorage(STORAGE_KEYS.resources, resources);
}

const RESOURCE_TYPE_ICONS = { pdf: "📄", slides: "📊", link: "🔗", doc: "📝", other: "📁" };

function createSeedGrades() {
  const now = new Date().toISOString();
  return [
    { id: generateId(), course: "CS101", title: "Midterm Project", score: 88, maxScore: 100, weight: 0.25, createdAt: now },
    { id: generateId(), course: "MATH201", title: "Homework 5", score: 92, maxScore: 100, weight: 0.1, createdAt: now },
    { id: generateId(), course: "ENG102", title: "Essay draft", score: 85, maxScore: 100, weight: 0.15, createdAt: now },
    { id: generateId(), course: "BIO101", title: "Lab quiz", score: 78, maxScore: 100, weight: 0.2, createdAt: now },
  ];
}

function getOrSeedGrades() {
  let grades = loadFromStorage(STORAGE_KEYS.grades);
  if (!grades) {
    grades = createSeedGrades();
    saveToStorage(STORAGE_KEYS.grades, grades);
  }
  return grades.map((g) => ({ title: "", ...g }));
}

function saveGrades(grades) {
  saveToStorage(STORAGE_KEYS.grades, grades);
}

function pctToGradePoint(pct) {
  if (pct >= 93) return 4.0;
  if (pct >= 90) return 3.7;
  if (pct >= 87) return 3.3;
  if (pct >= 83) return 3.0;
  if (pct >= 80) return 2.7;
  if (pct >= 77) return 2.3;
  if (pct >= 73) return 2.0;
  if (pct >= 70) return 1.7;
  if (pct >= 60) return 1.0;
  return 0;
}

function gradePointToLetter(gp) {
  if (gp >= 3.95) return "A";
  if (gp >= 3.65) return "A-";
  if (gp >= 3.25) return "B+";
  if (gp >= 2.85) return "B";
  if (gp >= 2.55) return "B-";
  if (gp >= 2.15) return "C+";
  if (gp >= 1.85) return "C";
  if (gp >= 1.55) return "C-";
  if (gp >= 0.5) return "D";
  return "F";
}

function computeCGPA(courses) {
  if (!courses.length) return 0;
  let points = 0;
  let credits = 0;
  courses.forEach((c) => {
    const cr = parseFloat(c.credits) || 0;
    const gp = parseFloat(c.gradePoint) || 0;
    if (cr > 0) {
      points += cr * gp;
      credits += cr;
    }
  });
  return credits > 0 ? points / credits : 0;
}

function createSeedCGPA() {
  return [
    { id: generateId(), course: "CS101", credits: 3, gradePoint: 3.7, semester: "Fall 2025" },
    { id: generateId(), course: "MATH201", credits: 4, gradePoint: 4.0, semester: "Fall 2025" },
    { id: generateId(), course: "ENG102", credits: 3, gradePoint: 3.3, semester: "Spring 2025" },
    { id: generateId(), course: "BIO101", credits: 4, gradePoint: 2.7, semester: "Spring 2025" },
    { id: generateId(), course: "HIST110", credits: 3, gradePoint: 3.0, semester: "Fall 2024" },
    { id: generateId(), course: "PHYS101", credits: 4, gradePoint: 3.3, semester: "Fall 2024" },
  ];
}

function getOrSeedCGPA() {
  let courses = loadFromStorage(STORAGE_KEYS.cgpa);
  if (!courses) {
    courses = createSeedCGPA();
    saveToStorage(STORAGE_KEYS.cgpa, courses);
  }
  return courses.map((c, i) => ({
    semester: TRANSCRIPT_SEMESTERS[Math.min(i, TRANSCRIPT_SEMESTERS.length - 1)],
    ...c,
  }));
}

function groupCGPABySemester(courses) {
  const groups = {};
  courses.forEach((c) => {
    const sem = c.semester || "Other";
    if (!groups[sem]) groups[sem] = [];
    groups[sem].push(c);
  });
  return Object.entries(groups).sort((a, b) => {
    const ai = TRANSCRIPT_SEMESTERS.indexOf(a[0]);
    const bi = TRANSCRIPT_SEMESTERS.indexOf(b[0]);
    if (ai === -1 && bi === -1) return b[0].localeCompare(a[0]);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

function computeTermGPA(courses) {
  return computeCGPA(courses);
}

function saveCGPA(courses) {
  saveToStorage(STORAGE_KEYS.cgpa, courses);
}

function importCGPAFromGrades(gradeEntries) {
  const byCourse = {};
  gradeEntries.forEach((g) => {
    if (!byCourse[g.course]) byCourse[g.course] = { total: 0, weight: 0 };
    const pct = (g.score / g.maxScore) * 100;
    const w = g.weight || 0.1;
    byCourse[g.course].total += pct * w;
    byCourse[g.course].weight += w;
  });

  return Object.entries(byCourse).map(([course, data]) => {
    const pct = data.weight > 0 ? data.total / data.weight : 0;
    const gradePoint = Math.round(pctToGradePoint(pct) * 10) / 10;
    return {
      id: generateId(),
      course,
      credits: 3,
      gradePoint,
      semester: TRANSCRIPT_SEMESTERS[0],
    };
  });
}

function createSeedBilling() {
  const now = new Date().toISOString();
  return [
    { id: generateId(), course: "CS101", title: "Intro to Computer Science", amount: 1250, dueDate: "2025-09-15", status: "paid", paidAt: now, createdAt: now },
    { id: generateId(), course: "MATH201", title: "Calculus II", amount: 1180, dueDate: "2025-09-15", status: "paid", paidAt: now, createdAt: now },
    { id: generateId(), course: "ENG102", title: "English Literature", amount: 980, dueDate: "2025-09-15", status: "paid", paidAt: now, createdAt: now },
    { id: generateId(), course: "BIO101", title: "Biology Lab", amount: 1420, dueDate: "2026-01-20", status: "pending", paidAt: null, createdAt: now },
    { id: generateId(), course: "HIST110", title: "World History", amount: 890, dueDate: "2026-01-20", status: "pending", paidAt: null, createdAt: now },
    { id: generateId(), course: "PHYS101", title: "Physics I", amount: 1350, dueDate: "2025-08-01", status: "overdue", paidAt: null, createdAt: now },
  ];
}

function getOrSeedBilling() {
  let items = loadFromStorage(STORAGE_KEYS.billing);
  if (!items) {
    items = createSeedBilling();
    saveToStorage(STORAGE_KEYS.billing, items);
  }
  return items;
}

function saveBilling(items) {
  saveToStorage(STORAGE_KEYS.billing, items);
}

function getPendingBillingCount() {
  return getOrSeedBilling().filter((b) => b.status === "pending" || b.status === "overdue").length;
}

function createSeedActivity() {
  const now = Date.now();
  return [
    { id: generateId(), action: "share", detail: "Alice shared CS101 Lecture Slides", timestamp: new Date(now - 3600000).toISOString() },
    { id: generateId(), action: "complete", detail: "Bob completed a squad task", timestamp: new Date(now - 86400000).toISOString() },
    { id: generateId(), action: "grade", detail: "Logged grade for MATH201 Homework 5", timestamp: new Date(now - 172800000).toISOString() },
  ];
}

function getOrSeedActivity() {
  let activity = loadFromStorage(STORAGE_KEYS.activity);
  if (!activity) {
    activity = createSeedActivity();
    saveToStorage(STORAGE_KEYS.activity, activity);
  }
  return activity;
}

function logActivity(action, detail) {
  const activity = getOrSeedActivity();
  activity.unshift({
    id: generateId(),
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  if (activity.length > 100) activity.length = 100;
  saveToStorage(STORAGE_KEYS.activity, activity);
}

function formatActivityTime(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function activityActionLabel(action) {
  const labels = {
    create: "added",
    complete: "completed",
    delete: "removed",
    share: "shared",
    grade: "logged",
    join: "joined",
    explore: "explored",
    profile: "updated",
  };
  return labels[action] || action;
}

function createSeedClubs() {
  const weekDays = getWeekDays();
  const pick = (index) => weekDays[Math.min(index, weekDays.length - 1)].iso;
  return [
    { id: generateId(), name: "Debate Club", description: "Weekly debates on campus issues. Great for public speaking — beginners welcome.", location: "Student Union", day: 4, time: "17:00", spotsTotal: 20, spotsTaken: 12, signupDeadline: pick(4), joined: false, category: "academic" },
    { id: generateId(), name: "Photography Society", description: "Photo walks, darkroom access, and end-of-semester exhibitions.", location: "Arts Block", day: 2, time: "16:00", spotsTotal: 15, spotsTaken: 13, signupDeadline: pick(3), joined: false, category: "arts" },
    { id: generateId(), name: "CS Hackathon Team", description: "Build a project for the inter-uni hackathon. Coders and designers needed.", location: "Hall A-201", day: 5, time: "14:00", spotsTotal: 10, spotsTaken: 8, signupDeadline: pick(5), joined: false, category: "academic" },
    { id: generateId(), name: "Yoga & Wellness", description: "De-stress sessions between classes. Mats provided.", location: "Campus Gym", day: 1, time: "07:30", spotsTotal: 25, spotsTaken: 18, signupDeadline: pick(6), joined: false, category: "sports" },
    { id: generateId(), name: "Film Night Crew", description: "Curate weekly movie nights at the union.", location: "Student Union", day: 5, time: "19:00", spotsTotal: 12, spotsTaken: 12, signupDeadline: pick(4), joined: false, category: "social" },
    { id: generateId(), name: "Robotics Society", description: "Build and program robots for the annual competition.", location: "Engineering Lab", day: 3, time: "15:00", spotsTotal: 16, spotsTaken: 9, signupDeadline: pick(5), joined: false, category: "academic" },
    { id: generateId(), name: "Basketball Intramurals", description: "Casual 5v5 leagues — all skill levels.", location: "Sports Hall", day: 0, time: "18:00", spotsTotal: 30, spotsTaken: 22, signupDeadline: pick(2), joined: false, category: "sports" },
    { id: generateId(), name: "Creative Writing Circle", description: "Share fiction, poetry, and essay drafts in a friendly group.", location: "Library C-302", day: 1, time: "17:30", spotsTotal: 14, spotsTaken: 6, signupDeadline: pick(6), joined: false, category: "arts" },
    { id: generateId(), name: "Volunteer Outreach", description: "Community service projects around the city.", location: "Student Union", day: 6, time: "10:00", spotsTotal: 20, spotsTaken: 11, signupDeadline: pick(6), joined: false, category: "social" },
  ];
}

function getOrSeedClubs() {
  let clubs = loadFromStorage(STORAGE_KEYS.clubs);
  if (!clubs) {
    clubs = createSeedClubs();
    saveToStorage(STORAGE_KEYS.clubs, clubs);
  }
  return clubs;
}

function saveClubs(clubs) {
  saveToStorage(STORAGE_KEYS.clubs, clubs);
}

const LIBRARY_TYPE_ICONS = { book: "📚", journal: "📰", research: "🔬" };

function createSeedLibrary() {
  const now = new Date().toISOString();
  return [
    { id: generateId(), title: "Introduction to Algorithms", authors: "Cormen, Leiserson, Rivest & Stein", type: "book", subject: "CS101", source: "Central Library", url: "https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/", year: "2022", saved: true, read: false, createdAt: now },
    { id: generateId(), title: "Calculus: Early Transcendentals", authors: "Stewart", type: "book", subject: "MATH201", source: "Central Library", url: "https://www.cengage.com/", year: "2020", saved: false, read: false, createdAt: now },
    { id: generateId(), title: "Deep Learning for Computer Vision: A Survey", authors: "Li et al.", type: "journal", subject: "CS101", source: "IEEE Access", url: "https://ieeexplore.ieee.org/", year: "2024", saved: false, read: false, createdAt: now },
    { id: generateId(), title: "The Effect of Sleep on Academic Performance", authors: "Walker & Morgan", type: "research", subject: "General", source: "Nature Human Behaviour", url: "https://www.nature.com/", year: "2023", saved: false, read: false, createdAt: now },
    { id: generateId(), title: "Modern Philosophy: An Anthology", authors: "Kuhlmann & Gray", type: "book", subject: "Philosophy", source: "Central Library", url: "https://www.wiley.com/", year: "2021", saved: false, read: false, createdAt: now },
    { id: generateId(), title: "CRISPR Gene Editing — Recent Advances", authors: "Doudna & Charpentier", type: "journal", subject: "BIO101", source: "Cell Press", url: "https://www.cell.com/", year: "2024", saved: false, read: false, createdAt: now },
    { id: generateId(), title: "Meta-Analysis of Growth Mindset Interventions", authors: "Yeager et al.", type: "research", subject: "Psychology", source: "PNAS", url: "https://www.pnas.org/", year: "2022", saved: false, read: false, createdAt: now },
  ];
}

function getOrSeedLibrary() {
  let items = loadFromStorage(STORAGE_KEYS.library);
  if (!items) {
    items = createSeedLibrary();
    saveToStorage(STORAGE_KEYS.library, items);
  }
  return items.map((item) => ({ saved: false, read: false, ...item }));
}

function saveLibrary(items) {
  saveToStorage(STORAGE_KEYS.library, items);
}

function getOrSeedSOSNotes() {
  let notes = loadFromStorage(STORAGE_KEYS.sosNotes);
  if (!notes) notes = [];
  return notes;
}

function saveSOSNotes(notes) {
  saveToStorage(STORAGE_KEYS.sosNotes, notes);
}

const XP_REWARDS = {
  deadline_done: 10,
  study_done: 15,
  squad_task_done: 10,
  resource_reviewed: 5,
  grade_added: 8,
  club_joined: 12,
  building_explored: 5,
  profile_saved: 5,
  deadline_added: 3,
  resource_shared: 8,
  library_saved: 6,
  library_read: 10,
  class_attended: 8,
  billing_paid: 10,
  feedback_sent: 6,
};

const LEVEL_TITLES = ["Rookie", "Regular", "Survivor", "Campus Pro", "Uni Legend"];

const BADGE_DEFS = [
  { id: "first_done", name: "First Step", icon: "✅", desc: "Complete your first deadline" },
  { id: "week_clear", name: "Week Warrior", icon: "🏆", desc: "Clear 100% of this week's deadlines" },
  { id: "study_streak", name: "Focus Finder", icon: "📖", desc: "Complete 3 study blocks" },
  { id: "squad_player", name: "Squad Player", icon: "👥", desc: "Complete a squad task" },
  { id: "explorer", name: "Campus Explorer", icon: "🗺️", desc: "Explore 3 buildings on the map" },
  { id: "clubber", name: "Clubber", icon: "🎉", desc: "Join a club or society" },
  { id: "grade_tracker", name: "Grade Tracker", icon: "📊", desc: "Log your first grade" },
  { id: "resource_sharer", name: "Helpful Friend", icon: "🔗", desc: "Share a resource with your squad" },
  { id: "library_scholar", name: "Library Scholar", icon: "📚", desc: "Save 3 academic resources" },
];

function defaultGamifyState() {
  return {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    badges: [],
    stats: {
      deadlinesDone: 0,
      studyDone: 0,
      squadDone: 0,
      gradesAdded: 0,
      clubsJoined: 0,
      resourcesShared: 0,
      librarySaved: 0,
      buildingsExplored: [],
    },
  };
}

function getGamifyState() {
  let state = loadFromStorage(STORAGE_KEYS.gamify);
  if (!state) {
    state = defaultGamifyState();
    saveToStorage(STORAGE_KEYS.gamify, state);
  }
  if (!state.stats) state.stats = defaultGamifyState().stats;
  if (!state.badges) state.badges = [];
  return state;
}

function saveGamifyState(state) {
  saveToStorage(STORAGE_KEYS.gamify, state);
}

function getLevelInfo(xp) {
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return { level, xpInLevel, title, nextAt: 100 - xpInLevel };
}

function checkBadges(state) {
  const earned = new Set(state.badges);
  const s = state.stats;
  const checks = {
    first_done: s.deadlinesDone >= 1,
    week_clear: getWeekCompletionPct() === 100 && getOrSeedItems().filter((i) => isInCurrentWeek(i.dueDate)).length > 0,
    study_streak: s.studyDone >= 3,
    squad_player: s.squadDone >= 1,
    explorer: (s.buildingsExplored || []).length >= 3,
    clubber: s.clubsJoined >= 1,
    grade_tracker: s.gradesAdded >= 1,
    resource_sharer: s.resourcesShared >= 1,
    library_scholar: s.librarySaved >= 3,
  };
  BADGE_DEFS.forEach((b) => {
    if (checks[b.id] && !earned.has(b.id)) {
      state.badges.push(b.id);
      logActivity("complete", `Earned badge: ${b.name}`);
    }
  });
}

function awardXP(reason, detail, statKey) {
  const amount = XP_REWARDS[reason] || 5;
  const state = getGamifyState();
  const today = toISODate(new Date());

  if (state.lastActiveDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    state.streak = state.lastActiveDate === toISODate(yesterday) ? (state.streak || 0) + 1 : 1;
    state.lastActiveDate = today;
  }

  if (statKey) {
    if (statKey === "buildingsExplored" && detail) {
      if (!state.stats.buildingsExplored.includes(detail)) {
        state.stats.buildingsExplored.push(detail);
      }
    } else {
      state.stats[statKey] = (state.stats[statKey] || 0) + 1;
    }
  }

  state.xp += amount;
  checkBadges(state);
  saveGamifyState(state);
  updateGamifyWidget();
  return amount;
}

function renderGamifyWidgetHtml() {
  const state = getGamifyState();
  const { level, xpInLevel, title } = getLevelInfo(state.xp);
  const badgeCount = state.badges.length;

  return `
    <a href="${pageHref("dashboard.html")}#rewards-panel" class="gamify-widget">
      <div class="gamify-widget__top">
        <span class="gamify-widget__level">Lv ${level}</span>
        <span class="gamify-widget__title">${title}</span>
      </div>
      <div class="gamify-widget__bar"><div class="gamify-widget__fill" style="width:${xpInLevel}%"></div></div>
      <div class="gamify-widget__meta">${state.xp} XP · ${state.streak} day streak · ${badgeCount} badges</div>
    </a>
  `;
}

function updateGamifyWidget() {
  const el = document.getElementById("gamify-widget-mount");
  if (el) el.innerHTML = renderGamifyWidgetHtml();
  const topbar = document.getElementById("topbar");
  if (topbar) {
    const actions = topbar.querySelector(".topbar__actions");
    if (actions) {
      const utilities = actions.querySelector(".topbar__utilities");
      actions.innerHTML = `${renderTopBarGamifyHtml()}${utilities ? utilities.outerHTML : renderHeaderUtilitiesHtml({ variant: "topbar" })}`;
      initAccountMenu();
      initThemeToggle();
    }
  }
  const homeEl = document.getElementById("rewards-panel");
  if (homeEl && typeof renderRewardsPanel === "function") renderRewardsPanel();
}

function computeGradeAverage(grades) {
  if (grades.length === 0) return 0;
  let weighted = 0;
  let totalWeight = 0;
  grades.forEach((g) => {
    weighted += (g.score / g.maxScore) * 100 * (g.weight || 0.1);
    totalWeight += g.weight || 0.1;
  });
  return totalWeight > 0 ? Math.round(weighted / totalWeight) : 0;
}

/* Load user profile */
function loadUserProfile() {
  return loadFromStorage(STORAGE_KEYS.profile) || null;
}

/* Save user profile */
function saveUserProfile(profile) {
  saveToStorage(STORAGE_KEYS.profile, profile);
}

function getCurrentUser() {
  return loadFromStorage(STORAGE_KEYS.auth) || null;
}

function loginUser(email, password) {
  const user = DEMO_USERS.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  if (!user) return null;

  const session = {
    email: user.email,
    name: user.name,
    major: user.major,
    university: user.university,
    avatarEmoji: user.avatarEmoji,
    loggedInAt: new Date().toISOString(),
  };
  saveToStorage(STORAGE_KEYS.auth, session);
  saveUserProfile({
    name: user.name,
    major: user.major,
    university: user.university,
    avatarEmoji: user.avatarEmoji,
  });
  logActivity("profile", `Signed in as ${user.name}`);
  return session;
}

function logoutUser() {
  const user = getCurrentUser();
  if (user) logActivity("profile", `Signed out (${user.name})`);
  localStorage.removeItem(STORAGE_KEYS.auth);
}

function createSeedNotifications() {
  const now = Date.now();
  return [
    { id: generateId(), type: "deadline", title: "CS101 Lab Report due tomorrow", body: "Submit on Canvas before 11:59 PM.", read: false, timestamp: new Date(now - 1800000).toISOString() },
    { id: generateId(), type: "submission", title: "Philosophy essay — submission open", body: "Upload your draft to the portal by Friday 5 PM. Late penalty applies after that.", read: false, timestamp: new Date(now - 2400000).toISOString() },
    { id: generateId(), type: "club", title: "Debate Club — 3 spots left", body: "Sign-up closes Friday. Join before it fills up.", read: false, timestamp: new Date(now - 7200000).toISOString() },
    { id: generateId(), type: "squad", title: "Sam sent a squad message", body: "\"Anyone have the CS101 slides from Tuesday?\" — open Squad Hub to reply.", read: false, timestamp: new Date(now - 5400000).toISOString() },
    { id: generateId(), type: "social", title: "Coffee with Alex today", body: "You planned to meet at Campus Café at 3 PM — don't forget!", read: false, timestamp: new Date(now - 10800000).toISOString() },
    { id: generateId(), type: "study", title: "Focus block reminder", body: "You planned 60 min of CS101 revision today.", read: false, timestamp: new Date(now - 3600000).toISOString() },
    { id: generateId(), type: "grade", title: "MATH201 Homework 5 graded", body: "You scored 88/100. Check Life Hub for details.", read: true, timestamp: new Date(now - 86400000).toISOString() },
    { id: generateId(), type: "club", title: "Photography Society — outing this Saturday", body: "Meet at Main Quad 10 AM. Bring your student ID.", read: true, timestamp: new Date(now - 172800000).toISOString() },
    { id: generateId(), type: "squad", title: "Jordan completed a squad task", body: "Book study room for revision — marked done.", read: true, timestamp: new Date(now - 259200000).toISOString() },
  ];
}

function getOrSeedNotifications() {
  let items = loadFromStorage(STORAGE_KEYS.notifications);
  if (!items) {
    items = createSeedNotifications();
    saveToStorage(STORAGE_KEYS.notifications, items);
  }
  return items;
}

function saveNotifications(items) {
  saveToStorage(STORAGE_KEYS.notifications, items);
}

function getUnreadNotificationCount() {
  return getOrSeedNotifications().filter((n) => !n.read).length;
}

function pushNotification(type, title, body) {
  const items = getOrSeedNotifications();
  items.unshift({
    id: generateId(),
    type,
    title,
    body,
    read: false,
    timestamp: new Date().toISOString(),
  });
  if (items.length > 50) items.length = 50;
  saveNotifications(items);
}

function getTheme() {
  return loadFromStorage(STORAGE_KEYS.theme) || "light";
}

function setTheme(theme) {
  saveToStorage(STORAGE_KEYS.theme, theme);
  document.documentElement.setAttribute("data-theme", theme);
}

function initTheme() {
  setTheme(getTheme());
}

function renderAccountDropdownHtml(options = {}) {
  const { variant = "sidebar" } = options;
  const user = getCurrentUser();
  const profile = loadUserProfile();
  const triggerClass = variant === "topbar" ? "account-menu__trigger account-menu__trigger--topbar" : "account-menu__trigger";
  const signInClass = variant === "topbar" ? "topbar-tool-btn topbar-tool-btn--signin" : "header-tool-btn header-tool-btn--signin";

  if (user) {
    const displayName = profile?.name || user.name;
    const emoji = profile?.avatarEmoji || user.avatarEmoji || "🎓";
    return `
      <div class="account-menu account-menu--${variant}" id="account-menu">
        <button type="button" class="${triggerClass}" id="account-menu-trigger" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">
          ${variant === "topbar" ? `
          <span class="account-menu__avatar account-menu__avatar--profile">${escapeHtml(emoji)}</span>
          <span class="account-menu__avatar account-menu__avatar--icon" aria-hidden="true">👤</span>` : `
          <span class="account-menu__avatar">${escapeHtml(emoji)}</span>`}
          <span class="account-menu__name">${escapeHtml(displayName)}</span>
          <span class="account-menu__chevron" aria-hidden="true">▾</span>
        </button>
        <div class="account-menu__panel" id="account-menu-panel" hidden>
          <div class="account-menu__info">
            <strong>${escapeHtml(displayName)}</strong>
            <span>${escapeHtml(user.email)}</span>
            ${user.major ? `<span>${escapeHtml(user.major)}</span>` : ""}
          </div>
          <a href="${pageHref("dashboard.html")}#profile-section" class="account-menu__link">Edit profile</a>
          <a href="${pageHref("billing.html")}" class="account-menu__link">Billing</a>
          <a href="${pageHref("transcript.html")}" class="account-menu__link">Transcript</a>
          <button type="button" class="account-menu__link account-menu__logout" id="logout-btn">Sign out</button>
        </div>
      </div>
    `;
  }

  return `
    <a href="${pageHref("login.html")}" class="${signInClass}">
      <span aria-hidden="true">👤</span>
      <span>Sign in</span>
    </a>
  `;
}

function initAccountMenu() {
  const trigger = document.getElementById("account-menu-trigger");
  const panel = document.getElementById("account-menu-panel");
  const logoutBtn = document.getElementById("logout-btn");
  if (!trigger || !panel) return;

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    document.body.classList.remove("nav-open");
    const navBackdrop = document.getElementById("nav-backdrop");
    const menuBtn = document.getElementById("nav-menu-btn");
    if (navBackdrop) navBackdrop.hidden = true;
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
    }
    const open = panel.hidden;
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", () => {
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  });

  panel.addEventListener("click", (e) => e.stopPropagation());

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      logoutUser();
      window.location.href = rootHref();
    });
  }
}

function initThemeToggle() {
  const btn = document.getElementById("theme-toggle-btn");
  if (!btn) return;

  function syncLabel() {
    const dark = getTheme() === "dark";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    btn.innerHTML = `<span aria-hidden="true">${dark ? "☀️" : "🌙"}</span>`;
  }

  syncLabel();
  btn.addEventListener("click", () => {
    setTheme(getTheme() === "dark" ? "light" : "dark");
    syncLabel();
    announce(getTheme() === "dark" ? "Dark mode on" : "Light mode on");
  });
}

function initScrollTop() {
  let btn = document.getElementById("scroll-top-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "scroll-top-btn";
    btn.className = "scroll-top";
    btn.hidden = true;
    btn.setAttribute("aria-label", "Scroll to top");
    btn.innerHTML = "↑";
    document.body.appendChild(btn);
  }

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", () => {
    btn.hidden = window.scrollY < 320;
  }, { passive: true });
}

function initMobileNav() {
  const path = getCurrentPageName();
  if (path === "login.html") return;

  const header = document.querySelector("header.header");
  const menuBtn = document.getElementById("nav-menu-btn");
  if (!header || !menuBtn) return;

  header.id = "app-sidebar";

  let backdrop = document.getElementById("nav-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "nav-backdrop";
    backdrop.className = "nav-backdrop";
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
  }

  function closeNav() {
    document.body.classList.remove("nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    backdrop.hidden = true;
  }

  function openNav() {
    document.body.classList.add("nav-open");
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "Close menu");
    backdrop.hidden = false;
  }

  menuBtn.addEventListener("click", () => {
    if (document.body.classList.contains("nav-open")) closeNav();
    else openNav();
  });

  backdrop.addEventListener("click", closeNav);

  header.querySelectorAll(".site-nav__link").forEach((link) => {
    link.addEventListener("click", closeNav);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });

  window.matchMedia("(min-width: 769px)").addEventListener("change", (e) => {
    if (e.matches) closeNav();
  });
}

function initGlobalUI() {
  initTopBar();
  initMobileNav();
  initAccountMenu();
  initThemeToggle();
  initScrollTop();
}

/* Set global theme based on mood */
function applyUserTheme() {
  document.body.className = document.body.className.replace(/\bpage-\S+/g, "").trim();
}

/* Update Header details dynamically */
function updateHeaderStats() {
  const items = getOrSeedItems();
  const weekItems = items.filter((item) => isInCurrentWeek(item.dueDate));
  
  const total = weekItems.length;
  const done = weekItems.filter((item) => item.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const due = total - done;

  const bar = document.getElementById("progress-bar");
  const progressEl = bar ? bar.closest(".progress") : null;
  const label = document.getElementById("progress-label");
  const statsLabelEl = document.getElementById("stats-label");

  if (bar) bar.style.width = `${pct}%`;
  if (progressEl) progressEl.setAttribute("aria-valuenow", String(pct));
  if (label) label.textContent = `${pct}%`;
  if (statsLabelEl) statsLabelEl.textContent = `${due} due · ${done} done`;
}

/* Initialize & Inject unified page header */
function initPageHeader() {
  const headerEl = document.querySelector("header.header");
  if (!headerEl) return;

  const path = getCurrentPageName();
  const isLogin = path === "login.html";
  const isDashboard = path === "dashboard.html";

  if (!isLogin) headerEl.id = "app-sidebar";

  headerEl.innerHTML = `
    <a href="${brandHref()}" class="brand">
      <span class="brand__mark" aria-hidden="true">
        <span class="brand__mark-icon">🎓</span>
        <span class="brand__mark-abbr">SU</span>
      </span>
      <span class="brand__text">
        <span class="brand__name">Survive Uni</span>
        <span class="brand__tagline">Survive the week, not the semester.</span>
      </span>
    </a>
    ${isLogin ? `
    <div class="login-header__tools">
      ${renderHeaderUtilitiesHtml({ showNotif: false, variant: "topbar" })}
    </div>` : `
    <nav class="site-nav" aria-label="Main">
      <a href="${pageHref("dashboard.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">🏠</span>
        <span class="site-nav__label">Home</span>
      </a>
      <a href="${pageHref("life.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📊</span>
        <span class="site-nav__label">Life Hub</span>
      </a>
      <a href="${pageHref("week.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📅</span>
        <span class="site-nav__label">This Week</span>
      </a>
      <a href="${pageHref("bulletin.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📢</span>
        <span class="site-nav__label">Bulletin</span>
      </a>
      <a href="${pageHref("study.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📖</span>
        <span class="site-nav__label">Study Plan</span>
      </a>
      <a href="${pageHref("squad.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">👥</span>
        <span class="site-nav__label">Squad Hub</span>
      </a>
      <a href="${pageHref("classes.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">🎓</span>
        <span class="site-nav__label">Classes</span>
      </a>
      <a href="${pageHref("transcript.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📜</span>
        <span class="site-nav__label">Transcript</span>
      </a>
      <a href="${pageHref("billing.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">💳</span>
        <span class="site-nav__label">Billing</span>
      </a>
      <a href="${pageHref("clubs.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">🎉</span>
        <span class="site-nav__label">Clubs</span>
      </a>
      <a href="${pageHref("library.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">📚</span>
        <span class="site-nav__label">Library</span>
      </a>
      <a href="${pageHref("feedback.html")}" class="site-nav__link">
        <span class="site-nav__icon" aria-hidden="true">✉️</span>
        <span class="site-nav__label">Feedback</span>
      </a>
    </nav>`}
  `;

  setActiveNav();

  if (!isDashboard && !isLogin) {
    updateHeaderStats();
  }
}

function initMobileFormToggle() {
  const toggles = document.querySelectorAll("[data-form-toggle]");
  const mq = window.matchMedia("(max-width: 640px)");

  function apply() {
    toggles.forEach((btn) => {
      const target = document.getElementById(btn.dataset.formToggle);
      if (!target) return;
      if (mq.matches) {
        target.classList.remove("is-open");
        btn.hidden = false;
      } else {
        target.classList.add("is-open");
        btn.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.formToggle);
      if (!target) return;
      const open = !target.classList.contains("is-open");
      target.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  mq.addEventListener("change", apply);
  apply();
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getWeekCompletionPct() {
  const items = getOrSeedItems().filter((item) => isInCurrentWeek(item.dueDate));
  if (items.length === 0) return 0;
  return Math.round((items.filter((i) => i.done).length / items.length) * 100);
}

function isValidUrl(str) {
  try {
    const url = new URL(str);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function getInitial(name) {
  return (name.trim()[0] || "?").toUpperCase();
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();

  const appHeader = document.querySelector("header.header");
  const landingHeader = document.querySelector("header.landing-header");

  if (appHeader) {
    initPageHeader();
    initGlobalUI();
    initMobileFormToggle();
  } else if (landingHeader) {
    initThemeToggle();
    initScrollTop();
  }
});
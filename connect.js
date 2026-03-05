// ===== CONSTANTS =====
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const COLORS = [
  "#7C3AED",
  "#06B6D4",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#8B5CF6",
];

// ===== STATE =====
let currentUser = null;
let currentDay = new Date().getDay();
let currentFilter = "all";
let isDark = false;

let scheduleData = [];
let tasksData = [];
let announcementsData = []; // student-posted announcements
let notificationsData = []; // system notifications

// ===== LOCAL STORAGE =====
function saveData() {
  if (!currentUser) return;
  localStorage.setItem(
    "cc_data_" + currentUser.email,
    JSON.stringify({
      scheduleData,
      tasksData,
      announcementsData,
      notificationsData,
    }),
  );
}

function loadData() {
  var saved = localStorage.getItem("cc_data_" + currentUser.email);
  if (saved) {
    var d = JSON.parse(saved);
    scheduleData = d.scheduleData || [];
    tasksData = d.tasksData || [];
    announcementsData = d.announcementsData || [];
    notificationsData = d.notificationsData || [];
  } else {
    scheduleData = [];
    tasksData = [];
    announcementsData = [];
    notificationsData = [
      {
        id: 1,
        title: "Welcome to CampusConnect!",
        body: "Start by adding your classes, assignments and announcements.",
        time: "Just now",
        read: false,
      },
    ];
    saveData();
  }
}

function getUsers() {
  return JSON.parse(localStorage.getItem("cc_users") || "{}");
}
function saveUsers(u) {
  localStorage.setItem("cc_users", JSON.stringify(u));
}
function saveSession(u) {
  localStorage.setItem("cc_session", JSON.stringify(u));
}
function clearSession() {
  localStorage.removeItem("cc_session");
}
function getSession() {
  var s = localStorage.getItem("cc_session");
  return s ? JSON.parse(s) : null;
}
function saveDarkPref(v) {
  localStorage.setItem("cc_dark", v ? "1" : "0");
}
function loadDarkPref() {
  return localStorage.getItem("cc_dark") === "1";
}

// ===== AUTH =====
function switchAuth(mode) {
  document
    .getElementById("tab-login")
    .classList.toggle("active", mode === "login");
  document
    .getElementById("tab-signup")
    .classList.toggle("active", mode === "signup");
  document.getElementById("login-form").style.display =
    mode === "login" ? "block" : "none";
  document.getElementById("signup-form").style.display =
    mode === "signup" ? "block" : "none";
  document.getElementById("login-error").style.display = "none";
  document.getElementById("signup-error").style.display = "none";
}

function togglePass(id) {
  var el = document.getElementById(id);
  el.type = el.type === "password" ? "text" : "password";
}

function showAuthError(id, msg) {
  var el = document.getElementById(id);
  el.textContent = msg;
  el.style.display = "block";
}

function setLoading(btnId, loading) {
  var btn = document.getElementById(btnId);
  btn.classList.toggle("loading", loading);
  btn.textContent = loading
    ? "Please wait..."
    : btnId === "btn-login"
      ? "Log In"
      : "Create Account";
}

function doLogin() {
  var email = document.getElementById("login-email").value.trim().toLowerCase();
  var pass = document.getElementById("login-pass").value;
  document.getElementById("login-error").style.display = "none";

  if (!email || !pass) {
    showAuthError("login-error", "Please fill in all fields.");
    return;
  }
  if (!email.includes("@")) {
    showAuthError("login-error", "Please enter a valid email address.");
    return;
  }
  if (pass.length < 6) {
    showAuthError("login-error", "Password must be at least 6 characters.");
    return;
  }

  setLoading("btn-login", true);
  setTimeout(function () {
    var users = getUsers();
    if (!users[email]) {
      setLoading("btn-login", false);
      showAuthError("login-error", "No account found. Please sign up first.");
      return;
    }
    if (users[email].password !== btoa(pass)) {
      setLoading("btn-login", false);
      showAuthError("login-error", "Incorrect password. Please try again.");
      return;
    }
    currentUser = { name: users[email].name, email: email };
    saveSession(currentUser);
    setLoading("btn-login", false);
    launchApp();
  }, 600);
}

function doSignup() {
  var name = document.getElementById("signup-name").value.trim();
  var email = document
    .getElementById("signup-email")
    .value.trim()
    .toLowerCase();
  var pass = document.getElementById("signup-pass").value;
  var confirm = document.getElementById("signup-confirm").value;
  document.getElementById("signup-error").style.display = "none";

  if (!name || !email || !pass || !confirm) {
    showAuthError("signup-error", "Please fill in all fields.");
    return;
  }
  if (!email.includes("@")) {
    showAuthError("signup-error", "Please enter a valid email address.");
    return;
  }
  if (pass.length < 6) {
    showAuthError("signup-error", "Password must be at least 6 characters.");
    return;
  }
  if (pass !== confirm) {
    showAuthError("signup-error", "Passwords do not match.");
    return;
  }

  setLoading("btn-signup", true);
  setTimeout(function () {
    var users = getUsers();
    if (users[email]) {
      setLoading("btn-signup", false);
      showAuthError(
        "signup-error",
        "An account with this email already exists.",
      );
      return;
    }
    users[email] = { name: name, password: btoa(pass) };
    saveUsers(users);
    currentUser = { name: name, email: email };
    saveSession(currentUser);
    setLoading("btn-signup", false);
    launchApp();
  }, 600);
}

function doLogout() {
  clearSession();
  currentUser = null;
  scheduleData = [];
  tasksData = [];
  announcementsData = [];
  notificationsData = [];
  document.getElementById("screen-login").classList.add("active");
  document.getElementById("screen-app").classList.remove("active");
  document.getElementById("login-email").value = "";
  document.getElementById("login-pass").value = "";
  document.getElementById("login-error").style.display = "none";
  showToast("Logged out successfully");
}

// ===== DARK MODE =====
function toggleDarkMode() {
  isDark = !isDark;
  applyTheme();
  saveDarkPref(isDark);
  showToast(isDark ? "🌙 Dark mode on" : "☀️ Light mode on");
}
function applyTheme() {
  document.documentElement.setAttribute(
    "data-theme",
    isDark ? "dark" : "light",
  );
  document.getElementById("icon-moon").style.display = isDark
    ? "none"
    : "block";
  document.getElementById("icon-sun").style.display = isDark ? "block" : "none";
}

// ===== TOAST =====
var toastTimer = null;
function showToast(msg) {
  var t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    t.classList.remove("show");
  }, 2500);
}

// ===== NOTIFICATION PANEL =====
function openNotifPanel() {
  document.getElementById("notif-overlay").classList.add("open");
  document.getElementById("notif-panel").classList.add("open");
  renderNotifList();
}
function closeNotifPanel() {
  document.getElementById("notif-overlay").classList.remove("open");
  document.getElementById("notif-panel").classList.remove("open");
}
function renderNotifList() {
  var list = document.getElementById("notif-list");
  if (!notificationsData.length) {
    list.innerHTML = '<div class="empty-state">No notifications yet</div>';
    return;
  }
  list.innerHTML = notificationsData
    .map(function (n, i) {
      return (
        '<div class="notif-item ' +
        (n.read ? "" : "unread") +
        '" onclick="markNotifRead(' +
        n.id +
        ')" style="animation-delay:' +
        i * 0.04 +
        's">' +
        '<div class="notif-dot ' +
        (n.read ? "read" : "") +
        '"></div>' +
        "<div>" +
        '<div class="notif-item-title">' +
        n.title +
        "</div>" +
        '<div class="notif-item-body">' +
        n.body +
        "</div>" +
        '<div class="notif-item-time">' +
        n.time +
        "</div>" +
        "</div>" +
        "</div>"
      );
    })
    .join("");
}
function markNotifRead(id) {
  var n = notificationsData.find(function (n) {
    return n.id === id;
  });
  if (n && !n.read) {
    n.read = true;
    saveData();
    renderNotifList();
    updateNotifBadge();
  }
}
function markAllNotifsRead() {
  notificationsData.forEach(function (n) {
    n.read = true;
  });
  saveData();
  renderNotifList();
  updateNotifBadge();
  showToast("All notifications marked as read");
}
function updateNotifBadge() {
  var unread = notificationsData.filter(function (n) {
    return !n.read;
  }).length;
  var badge = document.getElementById("notif-badge");
  if (unread > 0) {
    badge.textContent = unread > 9 ? "9+" : unread;
    badge.style.display = "flex";
  } else {
    badge.style.display = "none";
  }
}
function addNotification(title, body) {
  var now = new Date();
  var time =
    now.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    " at " +
    now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  notificationsData.unshift({
    id: Date.now(),
    title: title,
    body: body,
    time: time,
    read: false,
  });
  saveData();
  updateNotifBadge();
}

// ===== APP LAUNCH =====
function launchApp() {
  loadData();
  document.getElementById("screen-login").classList.remove("active");
  document.getElementById("screen-app").classList.add("active");
  setGreeting();
  setGreetingDate();
  renderStats();
  renderDashSchedule();
  renderDashTasks();
  renderDashAnn();
  renderDays();
  renderScheduleList();
  renderTasks("all");
  renderAnnouncements();
  updateNotifBadge();
  goTo("home");
}

// ===== GREETING =====
function setGreeting() {
  var h = new Date().getHours();
  var g = h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
  document.getElementById("greeting-text").textContent =
    g + ", " + currentUser.name + "!";
}
function setGreetingDate() {
  var opts = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  document.getElementById("greeting-date").textContent =
    new Date().toLocaleDateString("en-US", opts);
}

// ===== NAVIGATION =====
function goTo(page) {
  ["home", "schedule", "tasks", "announcements"].forEach(function (p) {
    var el = document.getElementById("page-" + p);
    el.style.display = "none";
    el.classList.remove("slide-in");
  });
  var target = document.getElementById("page-" + page);
  target.style.display = "block";
  requestAnimationFrame(function () {
    target.classList.add("slide-in");
  });

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  var titles = {
    home: "Dashboard",
    schedule: "Schedule",
    tasks: "Assignments",
    announcements: "Announcements",
  };
  document.getElementById("topbar-title").textContent =
    titles[page] || "CampusConnect";
}

// ===== STATS =====
function renderStats() {
  document.getElementById("stat-classes").textContent = scheduleData.filter(
    function (s) {
      return s.days.includes(currentDay);
    },
  ).length;
  document.getElementById("stat-tasks").textContent = tasksData.filter(
    function (t) {
      return t.status !== "done";
    },
  ).length;
  document.getElementById("stat-announcements").textContent =
    announcementsData.length;
}

// ===== DASHBOARD =====
function renderDashSchedule() {
  var today = scheduleData.filter(function (s) {
    return s.days.includes(currentDay);
  });
  var el = document.getElementById("dash-schedule-list");
  if (!today.length) {
    el.innerHTML = '<div class="empty-state">No classes today!</div>';
    return;
  }
  el.innerHTML = today
    .map(function (s, i) {
      return (
        '<div class="schedule-item" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<span class="sched-time">' +
        s.time +
        "</span>" +
        '<div class="sched-dot" style="background:' +
        s.color +
        '"></div>' +
        '<div><div class="sched-name">' +
        s.name +
        '</div><div class="sched-room">' +
        s.room +
        "</div></div>" +
        "</div>"
      );
    })
    .join("");
}

function renderDashTasks() {
  var pending = tasksData
    .filter(function (t) {
      return t.status !== "done";
    })
    .slice(0, 3);
  var el = document.getElementById("dash-tasks-list");
  if (!pending.length) {
    el.innerHTML = '<div class="empty-state">All caught up!</div>';
    return;
  }
  el.innerHTML = pending
    .map(function (t, i) {
      return (
        '<div class="schedule-item" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<div style="flex:1"><div class="sched-name">' +
        t.name +
        '</div><div class="sched-room">' +
        t.course +
        "</div></div>" +
        '<div style="font-size:0.75rem;color:#EF4444;font-weight:600">Due ' +
        t.due +
        "</div>" +
        "</div>"
      );
    })
    .join("");
}

function renderDashAnn() {
  var el = document.getElementById("dash-ann-list");
  if (!announcementsData.length) {
    el.innerHTML = '<div class="empty-state">No announcements yet</div>';
    return;
  }
  el.innerHTML = announcementsData
    .slice(0, 3)
    .map(function (a, i) {
      return (
        '<div class="ann-item" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<div class="ann-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg></div>' +
        '<div><div class="ann-title">' +
        a.title +
        '</div><div class="ann-body">' +
        a.body.substring(0, 80) +
        (a.body.length > 80 ? "..." : "") +
        "</div></div>" +
        "</div>"
      );
    })
    .join("");
}

// ===== SCHEDULE PAGE =====
function renderDays() {
  document.getElementById("days-row").innerHTML = DAYS.map(function (d, i) {
    return (
      '<div class="day-pill ' +
      (i === currentDay ? "active" : "") +
      '" onclick="selectDay(' +
      i +
      ')">' +
      d +
      "</div>"
    );
  }).join("");
}

function selectDay(day) {
  currentDay = day;
  document.querySelectorAll(".day-pill").forEach(function (el, i) {
    el.classList.toggle("active", i === day);
  });
  renderScheduleList();
  renderDashSchedule();
  renderStats();
}

function setView(v) {
  document.getElementById("vt-daily").classList.toggle("active", v === "daily");
  document
    .getElementById("vt-weekly")
    .classList.toggle("active", v === "weekly");
}

function renderScheduleList() {
  var list = document.getElementById("schedule-list");
  var items = scheduleData.filter(function (s) {
    return s.days.includes(currentDay);
  });
  if (!items.length) {
    list.innerHTML =
      '<div class="empty-state">No classes on ' +
      DAYS_FULL[currentDay] +
      "</div>";
    return;
  }
  list.innerHTML = items
    .map(function (s, i) {
      return (
        '<div class="sched-full-item" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<div class="sched-color-bar" style="background:' +
        s.color +
        '"></div>' +
        '<div style="flex:1"><div class="sched-full-name">' +
        s.name +
        '</div><div class="sched-full-meta">' +
        s.time +
        " &nbsp;·&nbsp; " +
        s.room +
        "</div></div>" +
        '<button onclick="deleteSchedule(' +
        s.id +
        ')" style="background:none;border:none;cursor:pointer;color:var(--muted);font-size:1rem;padding:4px;">🗑</button>' +
        "</div>"
      );
    })
    .join("");
}

function deleteSchedule(id) {
  scheduleData = scheduleData.filter(function (s) {
    return s.id !== id;
  });
  saveData();
  renderScheduleList();
  renderDashSchedule();
  renderStats();
  showToast("Class removed");
}

// ===== TASKS =====
function filterTasks(f, el) {
  currentFilter = f;
  document.querySelectorAll(".filter-pill").forEach(function (p) {
    p.classList.remove("active");
  });
  el.classList.add("active");
  renderTasks(f);
}

function renderTasks(filter) {
  var list = document.getElementById("tasks-list");
  var items =
    filter === "all"
      ? tasksData
      : tasksData.filter(function (t) {
          return t.status === filter;
        });
  if (!items.length) {
    list.innerHTML = '<div class="empty-state">No assignments found</div>';
    return;
  }
  list.innerHTML = items
    .map(function (t, i) {
      return (
        '<div class="task-item" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<div class="task-check ' +
        (t.status === "done" ? "done" : "") +
        '" onclick="toggleTask(' +
        t.id +
        ')"></div>' +
        '<div class="task-info">' +
        '<div class="task-name ' +
        (t.status === "done" ? "done" : "") +
        '">' +
        t.name +
        "</div>" +
        '<div class="task-meta">' +
        t.course +
        " &nbsp;·&nbsp; " +
        (t.status === "done" ? "Completed" : "Due " + t.due) +
        "</div>" +
        "</div>" +
        (t.status !== "done"
          ? '<div class="task-due">Due ' + t.due + "</div>"
          : "") +
        '<button onclick="deleteTask(' +
        t.id +
        ')" style="background:none;border:none;cursor:pointer;color:var(--muted);font-size:0.9rem;padding:4px;margin-left:4px;">🗑</button>' +
        "</div>"
      );
    })
    .join("");
}

function toggleTask(id) {
  var t = tasksData.find(function (t) {
    return t.id === id;
  });
  if (!t) return;
  t.status = t.status === "done" ? "pending" : "done";
  saveData();
  renderTasks(currentFilter);
  renderDashTasks();
  renderStats();
  showToast(t.status === "done" ? "✅ Marked as done!" : "Marked as pending");
}

function deleteTask(id) {
  tasksData = tasksData.filter(function (t) {
    return t.id !== id;
  });
  saveData();
  renderTasks(currentFilter);
  renderDashTasks();
  renderStats();
  showToast("Assignment removed");
}

// ===== ANNOUNCEMENTS PAGE =====
function renderAnnouncements() {
  var list = document.getElementById("announcements-list");
  if (!announcementsData.length) {
    list.innerHTML =
      '<div class="empty-state">No announcements yet.<br>Be the first to post one!</div>';
    return;
  }
  list.innerHTML = announcementsData
    .map(function (a, i) {
      return (
        '<div class="ann-card" style="animation-delay:' +
        i * 0.05 +
        's">' +
        '<div class="ann-card-header">' +
        '<div class="ann-card-title">' +
        a.title +
        "</div>" +
        '<button class="ann-card-delete" onclick="deleteAnnouncement(' +
        a.id +
        ')">🗑</button>' +
        "</div>" +
        '<div class="ann-card-body">' +
        a.body +
        "</div>" +
        '<div class="ann-card-footer">' +
        '<span class="ann-card-author">📢 ' +
        a.author +
        "</span>" +
        '<span class="ann-card-time">' +
        a.time +
        "</span>" +
        "</div>" +
        "</div>"
      );
    })
    .join("");
}

function deleteAnnouncement(id) {
  announcementsData = announcementsData.filter(function (a) {
    return a.id !== id;
  });
  saveData();
  renderAnnouncements();
  renderDashAnn();
  renderStats();
  showToast("Announcement deleted");
}

// ===== MODAL =====
function openModal(type) {
  var title = document.getElementById("modal-title");
  var body = document.getElementById("modal-body");

  if (type === "schedule") {
    title.textContent = "Add Class";
    body.innerHTML =
      '<div class="m-form-group"><label>Class Name</label><input type="text" id="m-name" placeholder="e.g. Computer Science 101"/></div>' +
      '<div class="m-row">' +
      '<div class="m-form-group"><label>Time</label><input type="time" id="m-time"/></div>' +
      '<div class="m-form-group"><label>Room</label><input type="text" id="m-room" placeholder="e.g. Room 204"/></div>' +
      "</div>" +
      '<div class="m-form-group"><label>Days</label><div class="day-checks">' +
      DAYS.map(function (d, i) {
        return (
          '<label class="day-check-label" id="dlbl-' +
          i +
          '" onclick="toggleDayCheck(' +
          i +
          ')">' +
          '<input type="checkbox" value="' +
          i +
          '" class="day-check" id="dchk-' +
          i +
          '"> ' +
          d +
          "</label>"
        );
      }).join("") +
      "</div></div>" +
      '<button class="btn-submit" onclick="submitSchedule()">Add Class</button>';
  } else if (type === "task") {
    title.textContent = "Add Assignment";
    body.innerHTML =
      '<div class="m-form-group"><label>Assignment Name</label><input type="text" id="m-task-name" placeholder="e.g. Lab Report"/></div>' +
      '<div class="m-form-group"><label>Course</label><input type="text" id="m-task-course" placeholder="e.g. Physics"/></div>' +
      '<div class="m-row">' +
      '<div class="m-form-group"><label>Due Date</label><input type="date" id="m-task-due"/></div>' +
      '<div class="m-form-group"><label>Status</label>' +
      '<select id="m-task-status">' +
      '<option value="pending">Pending</option>' +
      '<option value="inprogress">In Progress</option>' +
      '<option value="done">Done</option>' +
      "</select>" +
      "</div>" +
      "</div>" +
      '<button class="btn-submit" onclick="submitTask()">Add Assignment</button>';
  } else if (type === "announcement") {
    title.textContent = "Post Announcement";
    body.innerHTML =
      '<div class="m-form-group"><label>Title</label><input type="text" id="m-ann-title" placeholder="e.g. Study group this Friday"/></div>' +
      '<div class="m-form-group"><label>Message</label><textarea id="m-ann-body" rows="4" placeholder="Write your announcement here..."></textarea></div>' +
      '<button class="btn-submit" onclick="submitAnnouncement()">Post Announcement</button>';
  }

  document.getElementById("modal-overlay").classList.add("open");
}

function toggleDayCheck(i) {
  var chk = document.getElementById("dchk-" + i);
  var lbl = document.getElementById("dlbl-" + i);
  chk.checked = !chk.checked;
  lbl.classList.toggle("checked", chk.checked);
}

function closeModalOutside(e) {
  if (e.target === document.getElementById("modal-overlay")) closeModal();
}
function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
}

function submitSchedule() {
  var name = document.getElementById("m-name").value.trim();
  var time = document.getElementById("m-time").value;
  var room = document.getElementById("m-room").value.trim();
  var days = [];
  document.querySelectorAll(".day-check:checked").forEach(function (c) {
    days.push(+c.value);
  });
  if (!name || !time || !days.length) {
    showToast("⚠️ Fill all fields & pick a day");
    return;
  }
  var parts = time.split(":");
  var h = +parts[0];
  var mm = parts[1];
  var h12 = h % 12 || 12;
  var ampm = h >= 12 ? "pm" : "am";
  var color = COLORS[scheduleData.length % COLORS.length];
  scheduleData.push({
    id: Date.now(),
    name: name,
    room: room,
    time: h12 + ":" + mm + " " + ampm,
    days: days,
    color: color,
  });
  saveData();
  closeModal();
  renderDays();
  renderScheduleList();
  renderDashSchedule();
  renderStats();
  addNotification(
    "New Class Added",
    name + " has been added to your schedule.",
  );
  showToast("✅ Class added!");
}

function submitTask() {
  var name = document.getElementById("m-task-name").value.trim();
  var course = document.getElementById("m-task-course").value.trim();
  var dueRaw = document.getElementById("m-task-due").value;
  var status = document.getElementById("m-task-status").value;
  if (!name || !course || !dueRaw) {
    showToast("⚠️ Please fill all fields");
    return;
  }
  var due = new Date(dueRaw).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  tasksData.unshift({
    id: Date.now(),
    name: name,
    course: course,
    due: due,
    status: status,
  });
  saveData();
  closeModal();
  renderTasks(currentFilter);
  renderDashTasks();
  renderStats();
  addNotification("New Assignment Added", name + " is due " + due + ".");
  showToast("✅ Assignment added!");
}

function submitAnnouncement() {
  var annTitle = document.getElementById("m-ann-title").value.trim();
  var annBody = document.getElementById("m-ann-body").value.trim();
  if (!annTitle || !annBody) {
    showToast("⚠️ Please fill all fields");
    return;
  }
  var now = new Date();
  var time =
    now.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    " at " +
    now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  announcementsData.unshift({
    id: Date.now(),
    title: annTitle,
    body: annBody,
    author: currentUser.name,
    time: time,
  });
  saveData();
  closeModal();
  renderAnnouncements();
  renderDashAnn();
  renderStats();
  addNotification(
    "New Announcement",
    currentUser.name + ' posted: "' + annTitle + '"',
  );
  showToast("📢 Announcement posted!");
}

// ===== INIT =====
isDark = loadDarkPref();
applyTheme();
setGreetingDate();

var session = getSession();
if (session) {
  currentUser = session;
  launchApp();
}

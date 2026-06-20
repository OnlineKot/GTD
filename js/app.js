// ---------------------------------------------------------------------------
//  app.js — interfejs i logika widoków GTD
// ---------------------------------------------------------------------------

import * as store from "./store.js";

// --- elementy DOM ----------------------------------------------------------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const appEl = $("#app");
const splash = $("#splash");
const taskList = $("#taskList");
const emptyState = $("#emptyState");
const viewTitle = $("#viewTitle");
const searchInput = $("#search");
const captureForm = $("#captureForm");
const captureInput = $("#captureInput");
const dialog = $("#taskDialog");
const projectDatalist = $("#projectList");

const VIEW_META = {
  inbox: { title: "Inbox", empty: "Pusto tutaj. Zacznij od złapania pierwszej myśli." },
  next: { title: "Kolejne działania", empty: "Brak kolejnych działań. Przejrzyj Inbox." },
  waiting: { title: "Oczekiwane", empty: "Nie czekasz na nic — świetnie." },
  scheduled: { title: "Zaplanowane", empty: "Brak zadań z terminem." },
  someday: { title: "Kiedyś / Może", empty: "Brak pomysłów na później." },
  projects: { title: "Projekty", empty: "Brak projektów. Dodaj projekt w szczegółach zadania." },
  done: { title: "Ukończone", empty: "Nic jeszcze nie ukończono." },
};

let state = {
  view: "inbox",
  search: "",
  tasks: [],
  editingId: null,
};

// --- filtrowanie zadań do widoku ------------------------------------------
function tasksForView(view) {
  const all = state.tasks;
  switch (view) {
    case "inbox":
      return all.filter((t) => t.list === "inbox" && !t.done);
    case "next":
      return all.filter((t) => t.list === "next" && !t.done);
    case "waiting":
      return all.filter((t) => t.list === "waiting" && !t.done);
    case "someday":
      return all.filter((t) => t.list === "someday" && !t.done);
    case "scheduled":
      return all.filter((t) => t.due && !t.done);
    case "done":
      return all.filter((t) => t.done);
    case "projects":
      return all.filter((t) => t.project && !t.done);
    default:
      return all;
  }
}

function counts() {
  const all = state.tasks;
  return {
    inbox: all.filter((t) => t.list === "inbox" && !t.done).length,
    next: all.filter((t) => t.list === "next" && !t.done).length,
    waiting: all.filter((t) => t.list === "waiting" && !t.done).length,
    scheduled: all.filter((t) => t.due && !t.done).length,
    someday: all.filter((t) => t.list === "someday" && !t.done).length,
    projects: new Set(all.filter((t) => t.project && !t.done).map((t) => t.project)).size,
    done: all.filter((t) => t.done).length,
  };
}

// --- render ----------------------------------------------------------------
function applySearch(list) {
  const q = state.search.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      (t.notes || "").toLowerCase().includes(q) ||
      (t.project || "").toLowerCase().includes(q) ||
      (t.context || "").toLowerCase().includes(q)
  );
}

function dueTag(due) {
  if (!due) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(due + "T00:00:00");
  const diff = Math.round((d - today) / 86400000);
  let label = d.toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
  let cls = "tag--due";
  if (diff < 0) { cls = "tag--overdue"; label = "Po terminie · " + label; }
  else if (diff === 0) label = "Dziś";
  else if (diff === 1) label = "Jutro";
  return `<span class="tag ${cls}">📅 ${escapeHtml(label)}</span>`;
}

function taskItem(t) {
  const meta = [];
  if (t.context) meta.push(`<span class="tag tag--ctx">${escapeHtml(t.context)}</span>`);
  if (t.project && state.view !== "projects")
    meta.push(`<span class="tag tag--proj">🗂️ ${escapeHtml(t.project)}</span>`);
  if (t.due) meta.push(dueTag(t.due));

  const li = document.createElement("li");
  li.className = "task" + (t.done ? " is-done" : "");
  li.dataset.id = t.id;
  li.innerHTML = `
    <input type="checkbox" class="task__check" ${t.done ? "checked" : ""} aria-label="Oznacz jako ukończone" />
    <div class="task__body">
      <div class="task__title">${escapeHtml(t.title)}</div>
      ${t.notes ? `<div class="task__notes">${escapeHtml(t.notes)}</div>` : ""}
      ${meta.length ? `<div class="task__meta">${meta.join("")}</div>` : ""}
    </div>`;
  return li;
}

function render() {
  // licznik i tytuł
  const c = counts();
  $$(".nav__count").forEach((el) => {
    el.textContent = c[el.dataset.count] ?? 0;
  });
  viewTitle.textContent = VIEW_META[state.view].title;
  emptyState.querySelector(".empty__text").textContent = VIEW_META[state.view].empty;

  // datalist projektów
  const projects = [...new Set(state.tasks.map((t) => t.project).filter(Boolean))].sort();
  projectDatalist.innerHTML = projects.map((p) => `<option value="${escapeHtml(p)}">`).join("");

  // lista
  let list = applySearch(tasksForView(state.view));
  taskList.innerHTML = "";

  if (!list.length) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  if (state.view === "projects") {
    const groups = {};
    list.forEach((t) => (groups[t.project] ||= []).push(t));
    Object.keys(groups)
      .sort()
      .forEach((proj) => {
        const head = document.createElement("li");
        head.className = "group__head";
        head.textContent = `🗂️ ${proj} · ${groups[proj].length}`;
        taskList.appendChild(head);
        groups[proj]
          .sort(sortTasks)
          .forEach((t) => taskList.appendChild(taskItem(t)));
      });
    return;
  }

  list.sort(sortTasks).forEach((t) => taskList.appendChild(taskItem(t)));
}

function sortTasks(a, b) {
  // najpierw zadania z terminem (rosnąco), potem wg daty utworzenia
  if (a.due && b.due) return a.due.localeCompare(b.due);
  if (a.due) return -1;
  if (b.due) return 1;
  return (b.createdAt || 0) - (a.createdAt || 0);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

// --- nawigacja -------------------------------------------------------------
function setView(view) {
  state.view = view;
  $$(".nav__item").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.view === view)
  );
  closeMenu();
  render();
}

// --- modal szczegółów ------------------------------------------------------
function openTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  state.editingId = id;
  $("#f_title").value = t.title;
  $("#f_notes").value = t.notes || "";
  $("#f_list").value = t.list;
  $("#f_context").value = t.context || "";
  $("#f_project").value = t.project || "";
  $("#f_due").value = t.due || "";
  dialog.showModal();
}

$("#taskForm").addEventListener("submit", async (e) => {
  // przycisk Anuluj ma value="cancel"
  if (e.submitter && e.submitter.value === "cancel") return;
  e.preventDefault();
  const id = state.editingId;
  if (!id) return;
  await store.updateTask(id, {
    title: $("#f_title").value.trim(),
    notes: $("#f_notes").value,
    list: $("#f_list").value,
    context: $("#f_context").value.trim(),
    project: $("#f_project").value.trim(),
    due: $("#f_due").value,
  });
  dialog.close();
  toast("Zapisano");
});

$("#deleteBtn").addEventListener("click", async () => {
  if (!state.editingId) return;
  if (!confirm("Usunąć to zadanie?")) return;
  await store.deleteTask(state.editingId);
  dialog.close();
  toast("Usunięto");
});

// --- obsługa listy ---------------------------------------------------------
taskList.addEventListener("click", (e) => {
  const li = e.target.closest(".task");
  if (!li) return;
  const id = li.dataset.id;
  if (e.target.classList.contains("task__check")) {
    store.toggleDone(id);
    return;
  }
  openTask(id);
});

// --- szybkie dodawanie -----------------------------------------------------
captureForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const raw = captureInput.value.trim();
  if (!raw) return;
  const parsed = parseQuickAdd(raw);
  await store.addTask(parsed);
  captureInput.value = "";
  captureInput.focus();
});

// Składnia szybkiego dodawania: "Tekst @kontekst #projekt !jutro"
function parseQuickAdd(raw) {
  let title = raw;
  let context = "";
  let project = "";
  let due = "";

  const ctx = title.match(/@(\S+)/);
  if (ctx) { context = "@" + ctx[1]; title = title.replace(ctx[0], "").trim(); }

  const proj = title.match(/#(\S+)/);
  if (proj) { project = proj[1]; title = title.replace(proj[0], "").trim(); }

  const dueM = title.match(/!(\S+)/);
  if (dueM) { due = parseDueWord(dueM[1]); title = title.replace(dueM[0], "").trim(); }

  // jeśli dodajemy z konkretnego widoku listy — użyj go
  const list = ["next", "waiting", "someday"].includes(state.view)
    ? state.view
    : "inbox";

  return { title, context, project, due, list };
}

function parseDueWord(word) {
  const today = new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  const w = word.toLowerCase();
  if (w === "dziś" || w === "dzis" || w === "today") return fmt(today);
  if (w === "jutro" || w === "tomorrow") {
    const d = new Date(today); d.setDate(d.getDate() + 1); return fmt(d);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(word)) return word;
  return "";
}

// --- wyszukiwanie ----------------------------------------------------------
searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  render();
});

// --- menu mobilne ----------------------------------------------------------
function openMenu() { appEl.classList.add("menu-open"); }
function closeMenu() { appEl.classList.remove("menu-open"); }
$("#menuBtn").addEventListener("click", openMenu);
$("#sidebarClose").addEventListener("click", closeMenu);
$("#backdrop").addEventListener("click", closeMenu);

$$(".nav__item").forEach((b) =>
  b.addEventListener("click", () => setView(b.dataset.view))
);

// --- motyw -----------------------------------------------------------------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("gtd.theme", theme);
}
$("#themeToggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
});

// --- logowanie -------------------------------------------------------------
const authBtn = $("#authBtn");
authBtn.addEventListener("click", async () => {
  try {
    if (store.getUser()) {
      await store.signOutUser();
      toast("Wylogowano");
    } else if (store.firebaseEnabled()) {
      await store.signIn();
    } else {
      toast("Dodaj konfigurację Firebase w js/firebase-config.js");
    }
  } catch (err) {
    console.error(err);
    toast("Błąd logowania: " + (err.message || err));
  }
});

function renderAuth(user, mode) {
  const avatar = $("#userAvatar");
  const name = $("#userName");
  const status = $("#userStatus");
  if (user) {
    name.textContent = user.name;
    status.textContent = "Synchronizacja w chmurze";
    if (user.photo) { avatar.src = user.photo; avatar.hidden = false; }
    else avatar.hidden = true;
    authBtn.textContent = "Wyloguj";
  } else {
    avatar.hidden = true;
    name.textContent = "Tryb lokalny";
    status.textContent = store.firebaseEnabled()
      ? "Zaloguj się, by synchronizować"
      : "Dane w tej przeglądarce";
    authBtn.textContent = store.firebaseEnabled() ? "Zaloguj Google" : "Tryb lokalny";
  }
}

// --- skróty klawiszowe -----------------------------------------------------
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== captureInput && document.activeElement !== searchInput) {
    e.preventDefault();
    captureInput.focus();
  }
});

// --- toast -----------------------------------------------------------------
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2200);
}

// --- start -----------------------------------------------------------------
async function start() {
  applyTheme(localStorage.getItem("gtd.theme") || "light");

  store.onTasks((tasks) => {
    state.tasks = tasks;
    render();
  });
  store.onAuth((user, mode) => renderAuth(user, mode));

  await store.init();

  splash.style.display = "none";
  appEl.hidden = false;
  captureInput.focus();
}

start();

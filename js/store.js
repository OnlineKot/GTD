// ---------------------------------------------------------------------------
//  store.js — warstwa danych
//  Działa w dwóch trybach:
//    • local  → dane w localStorage (gdy brak konfiguracji Firebase / niezalogowany)
//    • cloud  → dane w Firestore (gdy skonfigurowane i zalogowany przez Google)
//  Komponenty UI nie wiedzą, który tryb jest aktywny — subskrybują onTasks().
// ---------------------------------------------------------------------------

const LS_KEY = "gtd.tasks.v1";
const DEFAULT_SDK_VERSION = "10.12.2";

// Konfiguracja ładowana dynamicznie z js/firebase-config.js.
// Ten plik jest w .gitignore — gdy go brak, aplikacja działa lokalnie.
let firebaseConfig = { apiKey: "", projectId: "" };
let isFirebaseConfigured = false;
let CDN = `https://www.gstatic.com/firebasejs/${DEFAULT_SDK_VERSION}`;

async function loadConfig() {
  try {
    const mod = await import("./firebase-config.js");
    firebaseConfig = mod.firebaseConfig || firebaseConfig;
    const v = mod.FIREBASE_SDK_VERSION || DEFAULT_SDK_VERSION;
    CDN = `https://www.gstatic.com/firebasejs/${v}`;
    isFirebaseConfigured =
      mod.isFirebaseConfigured ??
      (Boolean(firebaseConfig.apiKey) && Boolean(firebaseConfig.projectId));
  } catch {
    // Brak pliku konfiguracji → tryb lokalny.
    isFirebaseConfigured = false;
  }
}

// --- stan modułu -----------------------------------------------------------
let tasks = [];
let mode = "local";
let user = null;

let fb = null; // referencje do funkcji Firestore/Auth po dynamicznym imporcie
let unsubscribeFirestore = null;

const taskListeners = new Set();
const authListeners = new Set();

// --- pomocnicze ------------------------------------------------------------
const uid = () =>
  (crypto.randomUUID && crypto.randomUUID()) ||
  `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

function emitTasks() {
  const snapshot = [...tasks];
  taskListeners.forEach((cb) => cb(snapshot));
}
function emitAuth() {
  authListeners.forEach((cb) => cb(user, mode));
}

export function onTasks(cb) {
  taskListeners.add(cb);
  cb([...tasks]);
  return () => taskListeners.delete(cb);
}
export function onAuth(cb) {
  authListeners.add(cb);
  cb(user, mode);
  return () => authListeners.delete(cb);
}

export const getMode = () => mode;
export const getUser = () => user;
export const firebaseEnabled = () => isFirebaseConfigured;

// --- localStorage ----------------------------------------------------------
function loadLocal() {
  try {
    tasks = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch {
    tasks = [];
  }
}
function saveLocal() {
  localStorage.setItem(LS_KEY, JSON.stringify(tasks));
}

// --- inicjalizacja ---------------------------------------------------------
export async function init() {
  await loadConfig();

  if (!isFirebaseConfigured) {
    mode = "local";
    loadLocal();
    emitTasks();
    emitAuth();
    return;
  }

  // Konfiguracja obecna — ładujemy Firebase i nasłuchujemy stanu logowania.
  const [{ initializeApp }, auth, firestore] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
  ]);

  const app = initializeApp(firebaseConfig);
  const authInstance = auth.getAuth(app);
  const db = firestore.getFirestore(app);

  fb = { auth, firestore, authInstance, db };

  // Dopóki nie ma zalogowanego użytkownika — pokazujemy dane lokalne.
  loadLocal();
  emitTasks();

  auth.onAuthStateChanged(authInstance, async (u) => {
    if (u) {
      user = {
        uid: u.uid,
        name: u.displayName || u.email || "Użytkownik",
        email: u.email || "",
        photo: u.photoURL || "",
      };
      mode = "cloud";
      await startCloudSync();
    } else {
      user = null;
      mode = "local";
      stopCloudSync();
      loadLocal();
      emitTasks();
    }
    emitAuth();
  });
}

// --- synchronizacja z chmurą ----------------------------------------------
function userCollection() {
  const { firestore, db } = fb;
  return firestore.collection(db, "users", user.uid, "tasks");
}

async function startCloudSync() {
  const { firestore } = fb;

  // Jednorazowa migracja danych lokalnych do chmury po pierwszym logowaniu.
  const local = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  if (local.length) {
    await Promise.all(
      local.map((t) =>
        firestore.setDoc(firestore.doc(userCollection(), t.id), t).catch(() => {})
      )
    );
    localStorage.removeItem(LS_KEY);
  }

  stopCloudSync();
  const q = firestore.query(userCollection());
  unsubscribeFirestore = firestore.onSnapshot(q, (snap) => {
    tasks = snap.docs.map((d) => d.data());
    emitTasks();
  });
}

function stopCloudSync() {
  if (unsubscribeFirestore) {
    unsubscribeFirestore();
    unsubscribeFirestore = null;
  }
}

// --- operacje CRUD ---------------------------------------------------------
export async function addTask(data) {
  const now = Date.now();
  const task = {
    id: uid(),
    title: (data.title || "").trim(),
    notes: data.notes || "",
    list: data.list || "inbox",
    context: data.context || "",
    project: data.project || "",
    due: data.due || "",
    done: false,
    createdAt: now,
    updatedAt: now,
  };
  if (!task.title) return null;

  if (mode === "cloud") {
    const { firestore } = fb;
    await firestore.setDoc(firestore.doc(userCollection(), task.id), task);
  } else {
    tasks.push(task);
    saveLocal();
    emitTasks();
  }
  return task;
}

export async function updateTask(id, patch) {
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const updated = { ...tasks[idx], ...patch, updatedAt: Date.now() };

  if (mode === "cloud") {
    const { firestore } = fb;
    await firestore.setDoc(firestore.doc(userCollection(), id), updated);
  } else {
    tasks[idx] = updated;
    saveLocal();
    emitTasks();
  }
}

export async function deleteTask(id) {
  if (mode === "cloud") {
    const { firestore } = fb;
    await firestore.deleteDoc(firestore.doc(userCollection(), id));
  } else {
    tasks = tasks.filter((t) => t.id !== id);
    saveLocal();
    emitTasks();
  }
}

export async function toggleDone(id) {
  const t = tasks.find((x) => x.id === id);
  if (!t) return;
  const done = !t.done;
  await updateTask(id, { done, list: done ? "done" : t.list === "done" ? "next" : t.list });
}

// --- logowanie -------------------------------------------------------------
export async function signIn() {
  if (!isFirebaseConfigured) {
    throw new Error("Firebase nie jest skonfigurowany.");
  }
  const { auth, authInstance } = fb;
  const provider = new auth.GoogleAuthProvider();
  await auth.signInWithPopup(authInstance, provider);
}

export async function signOutUser() {
  if (!fb) return;
  const { auth, authInstance } = fb;
  await auth.signOut(authInstance);
}

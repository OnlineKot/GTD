// ---------------------------------------------------------------------------
//  SZABLON konfiguracji Firebase
// ---------------------------------------------------------------------------
//  1. Skopiuj ten plik do  js/firebase-config.js
//         cp js/firebase-config.example.js js/firebase-config.js
//  2. Uzupełnij wartości z konsoli Firebase:
//         Firebase Console → Project settings → "Your apps" → SDK setup → Config
//
//  Plik  js/firebase-config.js  jest w .gitignore i NIE trafia do repo.
//  Na produkcji (GitHub Pages) generuje go workflow z GitHub Secrets —
//  patrz .github/workflows/deploy.yml oraz README.
//
//  Dopóki config nie istnieje / jest pusty, aplikacja działa w trybie
//  LOKALNYM (dane w localStorage). Po uzupełnieniu i zalogowaniu Google
//  dane synchronizują się przez Firestore.
// ---------------------------------------------------------------------------

export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// Wersja Firebase SDK ładowana z CDN (gstatic).
export const FIREBASE_SDK_VERSION = "10.12.2";

// Czy konfiguracja jest wystarczająco wypełniona, by łączyć się z Firebase?
export const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey) && Boolean(firebaseConfig.projectId);

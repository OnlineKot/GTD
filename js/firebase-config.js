// ---------------------------------------------------------------------------
//  Konfiguracja Firebase — uzupełnij tutaj
// ---------------------------------------------------------------------------
//  Wklej wartości z konsoli Firebase:
//    Firebase Console → Project settings → "Your apps" → SDK setup → Config
//
//  UWAGA: te wartości są PUBLICZNE i mogą być w repo — webowy config Firebase
//  z założenia trafia do kodu klienta. Dostęp do DANYCH chronią:
//    • reguły Firestore  (patrz firestore.rules)
//    • lista Authorized domains w Firebase Authentication
//  ...a NIE ukrywanie klucza.
//
//  Dopóki pola są puste, aplikacja działa w trybie LOKALNYM
//  (dane w localStorage). Po uzupełnieniu i zalogowaniu Google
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

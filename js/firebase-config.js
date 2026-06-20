// ---------------------------------------------------------------------------
//  Konfiguracja Firebase
// ---------------------------------------------------------------------------
//  Wklej tu dane z konsoli Firebase:
//    Firebase Console → Project settings → "Your apps" → SDK setup → Config
//
//  UWAGA: te wartości są PUBLICZNE i bezpieczne do umieszczenia w repo.
//  (Klucz "apiKey" Firebase Web NIE jest sekretem — dostęp do danych
//   chronisz regułami Firestore, nie ukrywaniem klucza.)
//
//  Dopóki pola pozostają puste, aplikacja działa w trybie LOKALNYM
//  (dane zapisywane w localStorage przeglądarki). Po uzupełnieniu
//  i włączeniu logowania Google, dane synchronizują się przez Firestore.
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

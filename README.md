# ✅ GTD — Getting Things Done

Lekka aplikacja do zarządzania zadaniami metodą **Getting Things Done** Davida Allena.
Statyczna (HTML + CSS + vanilla JS, bez kroku budowania) — hostowana na **GitHub Pages**,
z opcjonalną synchronizacją w chmurze przez **Firebase + logowanie Google**.

> Działa od razu w **trybie lokalnym** (dane w przeglądarce). Po dodaniu
> konfiguracji Firebase przełącza się automatycznie na synchronizację w chmurze.

## ✨ Funkcje

- 📥 **Inbox** — szybkie łapanie myśli (klawisz `/` ustawia kursor w polu).
- ⚡ **Kolejne działania**, ⏳ **Oczekiwane**, 💭 **Kiedyś / Może**.
- 📅 **Zaplanowane** — zadania z terminem, z oznaczeniem „po terminie / dziś / jutro”.
- 🗂️ **Projekty** — zadania pogrupowane wg projektu.
- 🔎 Wyszukiwarka, 🌗 tryb jasny/ciemny, w pełni responsywny (mobile).
- ☁️ Synchronizacja między urządzeniami po zalogowaniu Google.

### Szybkie dodawanie (składnia)

W polu „Złap myśl…” możesz użyć skrótów:

```
Zadzwonić do Kasi @telefon #ProjektX !jutro
```

- `@kontekst` → kontekst (np. `@dom`, `@praca`)
- `#projekt` → projekt
- `!jutro`, `!dziś`, `!2026-07-01` → termin

## 🚀 Uruchomienie lokalne

To statyczne pliki — wystarczy dowolny serwer HTTP (moduły ES wymagają `http://`, nie `file://`):

```bash
python3 -m http.server 8080
# otwórz http://localhost:8080
```

## 🌍 Publikacja na GitHub Pages

1. Wypchnij kod do gałęzi `main`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
   automatycznie zbuduje i opublikuje stronę przy każdym pushu do `main`.

Strona będzie pod adresem `https://<użytkownik>.github.io/<repo>/`.

## 🔥 Konfiguracja Firebase + Google (opcjonalna)

Bez tego aplikacja działa lokalnie. Aby włączyć synchronizację:

1. Utwórz projekt w [Firebase Console](https://console.firebase.google.com/).
2. **Authentication → Sign-in method →** włącz **Google**.
   - W **Authentication → Settings → Authorized domains** dodaj domenę
     GitHub Pages (np. `twoj-login.github.io`).
3. **Firestore Database →** utwórz bazę (tryb produkcyjny).
4. **Project settings → Your apps → Web app** → skopiuj obiekt `firebaseConfig`.
5. Wgraj reguły bezpieczeństwa z [`firestore.rules`](firestore.rules)
   (**Firestore → Rules**) — ograniczają dostęp do danych każdego użytkownika.

### 🔒 Gdzie trafia konfiguracja (NIE do repo)

Plik `js/firebase-config.js` jest w [`.gitignore`](.gitignore) i **nigdy nie
jest commitowany**. W zależności od kontekstu:

- **Lokalnie:** skopiuj szablon i uzupełnij wartości —
  `cp js/firebase-config.example.js js/firebase-config.js`
- **Na GitHub Pages:** ustaw wartości jako **repository secrets**
  (*Settings → Secrets and variables → Actions*), a workflow wygeneruje
  `js/firebase-config.js` przy deployu. Nazwy sekretów:

  | Secret | Pole z `firebaseConfig` |
  |--------|-------------------------|
  | `FIREBASE_API_KEY` | `apiKey` |
  | `FIREBASE_AUTH_DOMAIN` | `authDomain` |
  | `FIREBASE_PROJECT_ID` | `projectId` |
  | `FIREBASE_STORAGE_BUCKET` | `storageBucket` |
  | `FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
  | `FIREBASE_APP_ID` | `appId` |

Po skonfigurowaniu odśwież stronę i kliknij **„Zaloguj Google”**.
Zadania utworzone wcześniej lokalnie zostaną automatycznie przeniesione do chmury.

## 🗂️ Struktura projektu

```
.
├── index.html              # struktura aplikacji
├── css/styles.css          # style + motyw jasny/ciemny
├── js/
│   ├── app.js              # logika UI i widoków GTD
│   ├── store.js            # warstwa danych (localStorage ↔ Firestore)
│   └── firebase-config.example.js  # szablon konfiguracji (skopiuj, nie commituj realnego)
├── firestore.rules         # reguły bezpieczeństwa Firestore
├── .github/workflows/deploy.yml  # CI/CD → GitHub Pages
└── .nojekyll               # wyłącza przetwarzanie Jekyll na Pages
```

## 📄 Licencja

MIT

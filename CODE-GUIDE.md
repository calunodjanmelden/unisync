# UniSync code guide (for beginners)

This guide explains how the project is organized and how the app works. You do not need to understand every line.
You need to be able to say **what each part does** and **where to change things**.

## 1. The big picture

```
 Phone / PC (browser)                              Your computer (server)
┌──────────────────────────────┐   internet    ┌────────────────────────────┐
│  index.html + css + js       │  <──────────> │  server.js  (Node.js)      │
│  saves data in IndexedDB     │   only when   │  checks who may do what    │
│  works offline               │   online      │  saves data in MySQL       │
└──────────────────────────────┘               └────────────────────────────┘
```

- The **app** (folder `public/`) runs in the browser. It keeps its own copy of the data in the browser's database (IndexedDB), so it works **without internet**.
- When there is internet and a server, the app **syncs**: it sends its changes, then downloads the latest data.
- The **server** (`server.js`) is the gatekeeper. It checks the password/token on every request, sends the email codes, and stores everything in **MySQL**.

## 2. The files

| File | What it is |
|---|---|
| `public/index.html` | The page skeleton. Almost empty: JavaScript draws the screens into `<main id="v">`. |
| `public/css/style.css` | All colors and layout. Colors are variables at the top (`:root`). |
| `public/js/app.js` | **The app.** Read this one. Sections are listed in part 3. |
| `public/js/storage.js` | `LS`: saves data in IndexedDB (like localStorage, but a real database). |
| `public/js/qrcode.js` | A free library that draws QR codes. You do not need to read it. |
| `public/sw.js` | Service worker: saves the app files so it opens offline. |
| `public/manifest.json` | Lets people install the app on a phone or PC. |
| `server.js` | The server: sign-up, email codes, sign-in, sync, permission checks. |
| `schema.sql` | The MySQL tables (users, otps, schools, events, announcements, registrations). |
| `README.md` | How to install and run everything. |

## 3. Where things are inside `app.js`

| Line | Section |
|---|---|
| 12 | 1. Settings and the app's memory |
| 277 | 2. Functions: Small helpers |
| 390 | 2. Functions: Saving data on this device |
| 600 | 2. Functions: Theme (light / dark) |
| 642 | 2. Functions: Accounts: sign up and sign in |
| 845 | 2. Functions: Email verification code (OTP) |
| 938 | 2. Functions: Forgot password |
| 1042 | 2. Functions: ID photo and digital ID |
| 1294 | 2. Functions: Choosing or registering a school |
| 1487 | 2. Functions: Event lists and screens |
| 1723 | 2. Functions: Event page, registration and feedback |
| 1854 | 2. Functions: Tickets, QR codes and check-in |
| 2054 | 2. Functions: School admin tools |
| 2319 | 2. Functions: Announcements and notifications |
| 2399 | 2. Functions: Syncing with the server |
| 2794 | 2. Functions: Drawing the app |
| 2889 | 2. Functions: Install and error messages |
| 2910 | 3. Taps and typing |
| 3359 | 4. Start-up |

Every function has a one-line comment above it saying what it does. Use Ctrl+F and the function name.

## 4. Five ideas that explain the whole app

1. **State (the app's memory).** A few variables hold everything: `E` (events of my school), `S` (which screen is open), `A` (who is signed in), `GO` (my registrations), and so on. They are listed at the top of `app.js`.
2. **Drawing = building HTML text.** Functions like `home()`, `detail()` and `mine()` return a piece of HTML as text. `render()` (line 2820) picks the right one and puts it on the screen. Nothing is drawn by hand.
3. **Buttons carry a label.** A button looks like `<button data-act="go">`. One click listener near the end of `app.js` reads that label and runs the matching `else if (D.act === "go")` branch. After the branch, `render()` draws the screen again with the new state.
4. **Saving.** After changing data we call `saveL()` or `saveG()`. They write to IndexedDB (through `LS`) and ask the server to sync soon (`schedSync()`).
5. **Syncing.** `syncNow()` sends my changes to the server (`/api/push`), then fetches the latest data (`/api/sync`) and `applyPull()` saves it on the device. If there is no internet, nothing is lost: it syncs next time.

## 5. Example: what happens when a student taps "Register"?

1. `actHtml()` drew the button: `<button data-act="go">Register for this event</button>`.
2. The tap reaches the click listener (section 3 of `app.js`). The branch `D.act === "go"` runs.
3. It adds `GO[eventId] = { t: Date.now() }`, sets a 1-hour reminder, and shows a toast message.
4. It calls `saveG()`: saved on the device, then `schedSync()`.
5. After the branch, `render()` redraws the event page. The button now says "Registered".
6. 1.5 seconds later `syncNow()` sends the registration to the server (`/api/push`). The server checks the token and stores a row in the `registrations` table.
7. The school admin's device syncs and sees the new participant in **Manage > Participants**.

## 6. Where to change common things

| I want to... | Do this |
|---|---|
| Change a color | Edit the variables in `:root` at the top of `style.css`. |
| Add an event category | Add it to `COL`, `EMO` and `CATS` at the top of `app.js`, and to `CATS` in `server.js`. |
| Change a text / label | Use Ctrl+F in `app.js` for the text and edit it. |
| Add a new button | Give it `data-act="myaction"` and add a branch `else if (D.act === "myaction") { ... }` in the click listener. |
| Add a field to events | Add it to the form (`form()`), to `postEv()`, to `okEv()`, to the push/sync code, and to the `events` table in `schema.sql` and `server.js`. |
| Change how long a code lasts | In `server.js`: `expires_at: now + 600000` (10 minutes, in milliseconds). |
| Change the email text | In `server.js`: the `sendOtp()` function. |

After you change any file in `public/`, change the version name in `sw.js` (`unisync-v14` to `unisync-v15`) so phones download the new files.

## 7. The server in one table

| Request | What it does |
|---|---|
| `POST /api/signup/request` | Creates the account (not verified yet) and emails a 6-digit code. |
| `POST /api/signup/verify` | Checks the code (max 5 tries, 10 minutes), verifies the email, sends the welcome email. |
| `POST /api/auth` | Sign in on any device. Returns a token. |
| `POST /api/reset/request` and `/confirm` | Forgot password: email a code, then set a new password. |
| `POST /api/profile` | Saves the ID photo. |
| `POST /api/push` | Receives changes from a device. **Checks permissions**: only the school's admin can change its events. |
| `GET /api/sync` | Sends the latest schools, events, announcements and my registrations. |

## 8. Words you may be asked about

- **Offline-first**: the app works from the data saved on the device. The internet is only used to sync.
- **IndexedDB**: a database inside the browser.
- **Sync**: sending my changes and getting the others' changes. If two changes conflict, the newest one wins.
- **PWA (Progressive Web App)**: a website that can be installed and used offline (needs `manifest.json` and a service worker).
- **Service worker**: a small script that saves the app files so the app opens without internet.
- **Hash**: a one-way scramble of a password. We never save the real password.
- **Token**: a signed pass the server gives after sign-in. The app sends it with every request.
- **OTP (one-time password)**: the 6-digit email code. It works once and expires.
- **Render**: drawing the current screen from the current state.

## 9. How to find problems

- Open the browser's developer tools with **F12**. The **Console** tab shows errors in red.
- **Application > IndexedDB > unisync** shows the data saved on the device.
- The black server window shows server errors (and the sign-up codes if email is not set up).

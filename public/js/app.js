// UniSync - app.js
// This file is the whole app. It is written to be read from top to bottom:
//   1. Settings and the app's memory (variables)
//   2. Functions, grouped by topic. Every function has a one-line comment.
//   3. Taps and typing (the event listeners)
//   4. Start-up (the last lines)
// Tip: the page is drawn by functions that build HTML text (for example home() or detail()).
// render() puts that text on the screen, and the listener near the end reacts to taps.
// See CODE-GUIDE.md for a map of the project.

// ======================================================================
// 1. Settings and the app's memory
// ======================================================================
// What the main variables mean:
//   E      the events of the CURRENT school (what the screens show)
//   EV     all events saved on this device (every school)
//   SCH    all schools saved on this device
//   AN     announcements          RG  participants (registrations) for the schools I manage
//   GO     MY registrations       SV  MY saved events          NT  my notifications
//   A      who is signed in (email + name)        ME  that person's full account record
//   P      the school and role the person chose   U   the signed-in email
//   LIVE / LOCAL  true once the app has started (the app always runs "local first")
try {
  var t0 = localStorage.getItem("us_theme");
  if (t0 === "light" || t0 === "dark") {
    document.documentElement.dataset.theme = t0;
  }
} catch (e) {}

// Which theme the person picked: "system" (default), "light" or "dark".
var THEME = "system";

// The color of each event category. To add a category, add it here, in EMO and in CATS.
var COL = {
  School: "#ff7a3d",
  Academic: "#6d4aff",
  Sports: "#1aa6ff",
  Seminar: "#a855f7",
  Workshop: "#00bcd4",
  Social: "#8bc34a",
  Organization: "#14b88a",
  Entertainment: "#ff3d8b",
  Birthday: "#f5a623"
};

// The emoji of each event category.
var EMO = {
  School: "🏫",
  Academic: "🎓",
  Sports: "🏀",
  Seminar: "🎤",
  Workshop: "🛠️",
  Social: "🎉",
  Organization: "🤝",
  Entertainment: "🎵",
  Birthday: "🎂"
};

// Sample events used for the sample school the first time the app opens.
var DEMO = [
  {
    id: 1,
    t: "Foundation Day",
    c: "Academic",
    d: "2026-10-30",
    s: "08:00",
    e: "17:00",
    v: "Main Campus, Andres Soriano Colleges of Bislig",
    o: "ASC Bislig Administration",
    x: "Join us as we celebrate the Foundation Day of Andres Soriano Colleges of Bislig! A day of pride, unity, and gratitude for the past, present, and future of the ASC Bislig community."
  },
  {
    id: 2,
    t: "Cultural Night",
    c: "Entertainment",
    d: "2026-10-31",
    s: "18:00",
    e: "22:00",
    v: "Main Campus, ASC Bislig",
    o: "Student Council",
    x: "An evening of traditional dances, songs, and performances from every department."
  },
  {
    id: 3,
    t: "Sports Fest",
    c: "Sports",
    d: "2026-11-02",
    s: "08:00",
    e: "17:00",
    v: "Main Campus, ASC Bislig",
    o: "Sports Committee",
    x: "Inter-department basketball, volleyball, and track events. Wear your department colors."
  },
  {
    id: 4,
    t: "Music Fest",
    c: "Entertainment",
    d: "2026-10-30",
    s: "18:00",
    e: "22:00",
    v: "Open Grounds, ASC Bislig",
    o: "Music Society",
    x: "Live bands and solo acts from student performers."
  },
  {
    id: 5,
    t: "Research Colloquium",
    c: "Academic",
    d: "2026-12-21",
    s: "09:00",
    e: "12:00",
    v: "AVR, ASC Bislig",
    o: "Research Office",
    x: "Seniors present thesis findings. Open to all students and faculty."
  },
  {
    id: 6,
    t: "Christmas Party",
    c: "Entertainment",
    d: "2026-12-22",
    s: "14:00",
    e: "20:00",
    v: "Gymnasium, ASC Bislig",
    o: "Student Council",
    x: "Games, exchange gifts, and a department caroling contest."
  },
  {
    id: 7,
    t: "Org Recruitment Week",
    c: "Organization",
    d: "2027-01-05",
    s: "09:00",
    e: "16:00",
    v: "Quadrangle, ASC Bislig",
    o: "Federation of Organizations",
    x: "Meet campus organizations and sign up for the ones that fit you."
  },
  {
    id: 8,
    t: "Intramurals Opening",
    c: "Sports",
    d: "2027-01-12",
    s: "07:30",
    e: "12:00",
    v: "Oval, ASC Bislig",
    o: "Sports Committee",
    x: "Parade of athletes, opening ceremony, and first-round games."
  },
  {
    id: 9,
    t: "Midterm Review Workshop",
    c: "Academic",
    d: "2026-12-19",
    s: "13:00",
    e: "16:00",
    v: "Room 204, ASC Bislig",
    o: "Academic Affairs",
    x: "Study strategies and Q&A sessions with faculty."
  }
];
var E = DEMO.slice(),
    EV = [],
    SCH = [],
    LIVE = false,
    U = null,
    DB = null,
    P = null,
    ERR = "",
    LOCAL = false,
    A = null,
    AN = [],
    GO = {},
    SV = {},
    RG = [],
    NT = [];

// The category filter buttons, in the order they are shown.
var CATS = [
  "All",
  "School",
  "Academic",
  "Sports",
  "Seminar",
  "Workshop",
  "Social",
  "Organization",
  "Entertainment",
  "Birthday"
];

// Date and time helpers.
var pad = function(n) { return (n < 10 ? "0" : "") + n; };
var ymd = function(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};
var pd = function(s) {
  var a = s.split("-");
  return new Date(+a[0], +a[1] - 1, +a[2]);
};
var tm = function(s) {
  var a = s.split(":"), h = +a[0];
  return (h % 12 || 12) + ":" + a[1] + " " + (h < 12 ? "AM" : "PM");
};
var MO = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
var DW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC"
];
var today = new Date(), TD = ymd(today);

// S = the screen state: which tab is open, which event is open, the chosen day, filters, and so on.
var S = {
  tab: "home",
  sel: TD,
  vm: new Date(today.getFullYear(), today.getMonth(), 1),
  cat: "All",
  q: "",
  det: null,
  rem: {},
  ob: null,
  form: false,
  delc: null
};

// Camera state used by the QR scanner.
var stream = null, scanOn = false;

// Server sync state: API = server address, TOK = sign-in token, TOMB/RT = deletions to tell the server, SYNC = status.
var API = "",
    TOK = null,
    TOMB = [],
    RT = [],
    SYNC = { busy: false, st: "", last: 0, msg: "", applying: false, t: 0 };

// Reminders that were already shown (so each one shows only once).
var fired = {};

// ME = the signed-in person's account record (name, photo, verified flag).
var ME = null;

// Small pictures (SVG) used on the ID card and buttons.
var LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lgx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#2b6dff"/></linearGradient></defs><rect x="3" y="5" width="34" height="32" rx="8" fill="url(#lgx)"/><rect x="3" y="5" width="34" height="9" rx="4" fill="#dff0ff" opacity=".92"/><rect x="11" y="2" width="3" height="8" rx="1.5" fill="#fff"/><rect x="26" y="2" width="3" height="8" rx="1.5" fill="#fff"/><g><circle cx="11" cy="21" r="2.2" fill="#fff"/><circle cx="20" cy="21" r="2.2" fill="#c9a8ff"/><circle cx="29" cy="21" r="2.2" fill="#6fe3ff"/><circle cx="11" cy="28" r="2.2" fill="#6fe3ff"/><circle cx="20" cy="28" r="2.2" fill="#fff"/><circle cx="29" cy="28" r="2.2" fill="#c9a8ff"/><circle cx="11" cy="34" r="2.2" fill="#c9a8ff"/><circle cx="20" cy="34" r="2.2" fill="#6fe3ff"/></g></svg>';
var CAMI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
    DLI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';

// The browser's 'install app' offer, if it gave one.
var DEFER = null;

// Remembers when the last error message was shown, so we do not show it again and again.
var lastErr = 0;

// ======================================================================
// 2. Functions: Small helpers
// ======================================================================

// Turn bytes into text (base64) so they can be stored.
function b64(b) {
  return btoa(String.fromCharCode.apply(null, new Uint8Array(b)));
}

// Turn base64 text back into bytes.
function unb64(t) {
  return Uint8Array.from(atob(t), function(c) { return c.charCodeAt(0); });
}

// Read what the person typed in an input box (spaces trimmed).
function gv(i) {
  var e = document.getElementById(i);
  return e ? e.value.trim() : "";
}

// Check that an event has valid data before we use it.
function okEv(o) {
  return /^\d{4}-\d\d-\d\d$/.test(o.d) && /^\d\d:\d\d$/.test(o.s) && /^\d\d:\d\d$/.test(o.e) && COL[o.c] && typeof o.t === "string" && typeof o.sid === "string";
}

// Build the HTML for one text box.
function inp(i, p, t) {
  return '<input type="' + t + '" id="' + i + '" placeholder="' + p + '" aria-label="' + (p || i) + '">';
}

// Make a 6-digit check number from some text (used inside QR codes).
function chk(k) {
  var h = 2166136261, t = "unisync:" + k;
  for (var i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return String(h % 1000000).padStart(6, "0");
}

// The id that identifies an event on the server.
function ek(ev) {
  return ev.k || ev.id;
}

// Make an 8-character code from an email (used for ID numbers).
function eh(e) {
  var h = 2166136261, t = "em:" + String(e).toLowerCase();
  for (var i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// Check that an announcement has valid data.
function okAn(o) {
  return !!o && /^\d{4}-\d\d-\d\d$/.test(o.d) && typeof o.t === "string" && typeof o.x === "string" && typeof o.sid === "string" && typeof o.id === "string";
}

// Escape text so it is safe inside a calendar (.ics) file.
function icsEsc(t) {
  return String(t).replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
}

// Show a short message at the bottom of the screen.
function toast(m) {
  var t = document.getElementById("toast");
  t.textContent = m;
  t.className = "show";
  clearTimeout(toast.h);
  toast.h = setTimeout(function() { t.className = ""; }, 2600);
}

// Make text safe to show on the page (stops HTML injection).
function esc(s) {
  return String(s).replace(/[&<>"]/g, function(c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

// Find an event by its id.
function byId(i) {
  return E.filter(function(x) { return x.id == i; })[0];
}

// Sort events by date and start time.
function sorted(a) {
  return a.slice().sort(function(a, b) { return (a.d + a.s) < (b.d + b.s) ? -1 : 1; });
}

// Turn 2026-12-20 into 'Sun, Dec 20, 2026'.
function fdate(s) {
  var d = pd(s);
  return DW[d.getDay()] + ", " + MO[d.getMonth()].slice(0, 3) + " " + d.getDate() + ", " +
      d.getFullYear();
}

// Words for a reminder time, like '1 hour before'.
function rl(m) {
  return m == 0 ? "the event start" : m == 60 ? "1 hour before" : "1 day before";
}

// Check that a photo is a small JPEG picture and nothing else.
function okPh(x) {
  return typeof x === "string" && x.length < 70000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x);
}

// The student ID number made from an email, like UNI-1A2B3C4D.
function idno(e) {
  return "UNI-" + eh(e).toUpperCase();
}

// ======================================================================
// 2. Functions: Saving data on this device
// ======================================================================

// Save the reminders.
function save() {
  try {
    LS.setItem("unisync-rem", JSON.stringify(S.rem));
  } catch (e) {}
}

// Save which school and role the person chose.
function saveP() {
  try {
    if (P) {
      LS.setItem("unisync-prof", JSON.stringify(P));
    } else {
      LS.removeItem("unisync-prof");
    }
  } catch (e) {}
  if (LOCAL && A && P) {
    updAcc(A.email, { p: P });
  }
}

// Read all accounts stored on this device.
function ACCS() {
  try {
    return JSON.parse(LS.getItem("unisync-acc") || "[]") || [];
  } catch (e) {
    return [];
  }
}

// Change one stored account.
function updAcc(em, o) {
  var a = ACCS();
  a.forEach(function(x) {
    if (x.email === em) {
      Object.assign(x, o);
    }
  });
  try {
    LS.setItem("unisync-acc", JSON.stringify(a));
  } catch (e) {}
}

// Save schools, events, announcements and participants, then sync soon.
function saveL() {
  schedSync();
  try {
    LS.setItem("unisync-sch", JSON.stringify(SCH));
    LS.setItem("unisync-ev", JSON.stringify(EV));
    LS.setItem("unisync-ann", JSON.stringify(AN));
    LS.setItem("unisync-rg", JSON.stringify(RG));
  } catch (e) {
    toast("This device is out of storage");
  }
}

// Add a school, event or announcement to the saved data.
async function wadd(c, o) {
  o.u = Date.now();
  var id = c.charAt(0) + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (c === "schools") {
    SCH.push({ id: id, n: o.n, a: o.a, u: o.u });
  } else if (c === "ann") {
    AN.push(Object.assign({ id: id }, o));
  } else {
    EV.push(Object.assign({ id: id }, o));
  }
  saveL();
  return id;
}

// Delete an event or announcement (and remember to delete it on the server).
async function wdel(id) {
  TOMB.push(id);
  LS.setItem("unisync-tomb", JSON.stringify(TOMB.slice(-200)));
  EV = EV.filter(function(x) { return x.id !== id; });
  AN = AN.filter(function(x) { return x.id !== id; });
  saveL();
  sync();
}

// Start-up: load everything saved here and sign in if a session exists.
function localInit() {
  LOCAL = true;
  LIVE = true;
  THEME = LS.getItem("unisync-theme") || "system";
  applyTheme();
  try {
    var sv = LS.getItem("unisync-rem");
    if (sv) {
      S.rem = JSON.parse(sv) || {};
    }
  } catch (e) {}
  try {
    SCH = JSON.parse(LS.getItem("unisync-sch") || "[]") || [];
    EV = JSON.parse(LS.getItem("unisync-ev") || "[]") || [];
  } catch (e) {
    SCH = [];
    EV = [];
  }
  SCH = SCH.filter(function(q) {
    return q && typeof q.id === "string" && typeof q.n === "string" && Array.isArray(q.a);
  });
  EV = EV.filter(function(x) { return x && okEv(x); });
  try {
    AN = (JSON.parse(LS.getItem("unisync-ann") || "[]") || []).filter(okAn);
  } catch (e) {
    AN = [];
  }
  try {
    GO = JSON.parse(LS.getItem("unisync-go") || "{}") || {};
  } catch (e) {
    GO = {};
  }
  try {
    SV = JSON.parse(LS.getItem("unisync-sv") || "{}") || {};
  } catch (e) {
    SV = {};
  }
  try {
    RG = JSON.parse(LS.getItem("unisync-rg") || "[]") || [];
  } catch (e) {
    RG = [];
  }
  try {
    NT = (JSON.parse(LS.getItem("unisync-nt") || "[]") || []).filter(function(n) { return n && typeof n.x === "string"; });
  } catch (e) {
    NT = [];
  }
  var SN = { d1: 86, d2: 54, d3: 120, d4: 95, d5: 40, d6: 66, d7: 30, d8: 72, d9: 25 };
  EV.forEach(function(x) {
    if (x.sid === "asc" && x.n === undefined && SN[x.id] !== undefined) {
      x.n = SN[x.id];
    }
  });
  if (!SCH.length) {
    SCH = [{ id: "asc", n: "ASC Bislig (sample)", a: [] }];
    EV = DEMO.map(function(x) {
      return {
        id: "d" + x.id,
        sid: "asc",
        t: x.t,
        c: x.c,
        d: x.d,
        s: x.s,
        e: x.e,
        v: x.v,
        o: x.o,
        x: x.x
      };
    });
    AN = [
      {
        id: "a1",
        sid: "asc",
        t: "Foundation Day schedule",
        x: "Classes are suspended on October 30 for the Foundation Day celebration.",
        d: "2026-10-28"
      }
    ];
    saveL();
  }
  A = null;
  P = null;
  try {
    A = JSON.parse(LS.getItem("unisync-sess"));
  } catch (e) {}
  if (A) {
    var ac = ACCS().filter(function(x) { return x.email === A.email; })[0];
    if (ac) {
      P = ac.p || null;
      ME = ac;
      if (!ac.ph) {
        S.step = "photo";
      }
    } else {
      A = null;
    }
  }
  U = A ? A.email : null;
  sync();
}

// Save my registrations and saved events, then sync soon.
function saveG() {
  schedSync();
  try {
    LS.setItem("unisync-go", JSON.stringify(GO));
    LS.setItem("unisync-sv", JSON.stringify(SV));
  } catch (e) {}
}

// Save the notification list.
function saveNt() {
  try {
    LS.setItem("unisync-nt", JSON.stringify(NT.slice(-50)));
  } catch (e) {}
}

// Save the account's photo and 'email verified' flag.
function saveMe() {
  if (ME) {
    updAcc(ME.email, { ph: ME.ph || "", pd: ME.pd || 0, v: ME.v || 0 });
  }
}

// ======================================================================
// 2. Functions: Theme (light / dark)
// ======================================================================

// Apply the chosen theme to the page.
function applyTheme() {
  var r = document.documentElement;
  if (THEME === "light" || THEME === "dark") {
    r.dataset.theme = THEME;
  } else {
    delete r.dataset.theme;
  }
  var dk = THEME === "dark" || (THEME === "system" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches),
      m = document.querySelector('meta[name="theme-color"]');
  if (m) {
    m.content = dk ? "#050b1a" : "#eef3ff";
  }
}

// Remember the chosen theme (System, Light or Dark).
function setTheme(t) {
  THEME = t === "light" || t === "dark" ? t : "system";
  LS.setItem("unisync-theme", THEME);
  try {
    if (THEME === "system") {
      localStorage.removeItem("us_theme");
    } else {
      localStorage.setItem("us_theme", THEME);
    }
  } catch (e) {}
  applyTheme();
}

// Draw the Appearance buttons in More.
function themeHtml() {
  return '<h3 style="margin:20px 0 6px">Appearance</h3><p class="sub" style="margin-bottom:8px">System follows your device. You can also choose Light or Dark.</p><div class="seg">' +
      [["system", "System"], ["light", "☀ Light"], ["dark", "🌙 Dark"]].map(function(o) {
    return '<button class="' + (THEME === o[0] ? 'on' : '') + '" data-theme="' + o[0] + '">' + o[1] +
        '</button>';
  }).join("") + '</div>';
}

// ======================================================================
// 2. Functions: Accounts: sign up and sign in
// ======================================================================

// Turn a password into a safe hash (the password itself is never saved).
async function hp(pw, salt) {
  var k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64(
    await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: 150000, hash: "SHA-256" }, k, 256)
  );
}

// Create an account or sign in. Runs when the main button is tapped.
async function doAuth(up) {
  var em = gv("a-e").toLowerCase(),
      pw = (document.getElementById("a-p") || {}).value || "",
      nm = gv("a-n");
  if (!/^\S+@\S+\.\S+$/.test(em)) {
    toast("Enter a valid email address");
    return;
  }
  if (pw.length < 6) {
    toast("Password must be at least 6 characters");
    return;
  }
  if (!window.crypto || !crypto.subtle) {
    toast("This browser can’t secure passwords here. Use a current browser over https.");
    return;
  }
  var a = ACCS(), ac = a.filter(function(x) { return x.email === em; })[0];
  try {
    if (up) {
      if (ac) {
        toast("That email already has an account. Sign in instead.");
        return;
      }
      if (!document.getElementById("a-c").checked) {
        toast("Please agree to the privacy notice to continue");
        return;
      }
      if (!nm) {
        toast("Enter your name");
        return;
      }
      var salt = crypto.getRandomValues(new Uint8Array(16));
      ac = {
        email: em,
        name: nm.slice(0, 40),
        salt: b64(salt),
        h: await hp(pw, salt),
        t: Date.now(),
        v: 0,
        ph: ""
      };
      a.push(ac);
      LS.setItem("unisync-acc", JSON.stringify(a));
    } else {
      ac = await signinFallback(a, ac, em, pw);
      if (!ac) {
        toast("Email or password is incorrect");
        return;
      }
    }
    A = { email: em, name: ac.name };
    ME = ac;
    U = em;
    LS.setItem("unisync-sess", JSON.stringify(A));
    P = ac.p || null;
    S.ob = null;
    S.step = ac.ph ? null : "photo";
    if (up && API && navigator.onLine) {
      await startOtp(em, pw, nm.slice(0, 40));
    }
    sync();
    render();
  } catch (e) {
    toast("Couldn’t save your account on this device");
  }
}

// Draw the sign-in / create-account screen.
function auth() {
  var up = S.ob === "up";
  return '<div style="padding-top:7vh"><div style="text-align:center;margin-bottom:22px"><div class="logo" style="font-size:38px">📅 Uni<b>Sync</b></div><p class="sub" style="margin-top:6px">Your Campus, In Sync.</p></div><div class="card"><h2 style="margin-bottom:14px">' +
      (up ? 'Create your account' : 'Sign in') + '</h2>' + (up ? inp("a-n", "Your name", "text") : '') +
      inp("a-e", "Student Gmail Address", "email") + '<div class="pw">' +
      inp("a-p", "Password (6 or more characters)", "password") +
      '<button type="button" class="pwb" data-pw="a-p" aria-label="Show password">Show</button></div>' +
      (up
    ? '<label class="sub" style="display:flex;gap:8px;align-items:flex-start;margin:0 0 12px"><input type="checkbox" id="a-c" style="margin-top:3px"><span>I agree that UniSync keeps my name and email on this device. If my school connects UniSync to its server, my name, email, ID photo, registrations and ratings are also stored there so events can sync.</span></label>'
    : '') + '<button class="btn full" data-act="' + (up ? 'signup' : 'signin') + '">' +
      (up ? 'Create account' : 'Sign in') + '</button>' +
      (up ? '' : '<button type="button" class="link" data-act="rstgo">Forgot password?</button>') +
      '<button class="btn ghost full" style="margin-top:0" data-ob="' + (up ? 'in' : 'up') + '">' +
      (up ? 'I already have an account' : 'Create a new account') +
      '</button><p class="sub" style="margin-top:14px">Your account is saved on this device, so UniSync works without internet. Connect to your school server in More to sync.</p></div></div>';
}

// Find a school by its id.
function sch(id) {
  return SCH.filter(function(s) { return s.id === id; })[0];
}

// True when the signed-in person is the admin of their school.
function isAdm() {
  var s = LIVE && P && P.role === "school" && sch(P.sid);
  return !!(s && U && s.a.indexOf(U) > -1);
}

// The name of the current school.
function schName() {
  if (!LIVE) {
    return "Andres Soriano Colleges of Bislig (demo)";
  }
  var s = P && sch(P.sid);
  return s ? s.n : "Choose a school";
}

// Pick which events belong to the current school (fills the list E).
function sync() {
  E = LIVE ? EV.filter(function(x) { return P && x.sid === P.sid; }) : DEMO.slice();
}

// If this email owns a school, sign in as that school's admin.
function adminDetect() {
  if (!P && U) {
    var s = SCH.filter(function(x) { return x.a.indexOf(U) > -1; })[0];
    if (s) {
      P = { role: "school", name: "Admin", sid: s.id };
      saveP();
    }
  }
}

// Delete the account and everything the person posted on this device.
function wipe() {
  var em = A.email;
  try {
    LS.setItem("unisync-acc", JSON.stringify(ACCS().filter(function(x) { return x.email !== em; })));
  } catch (e) {}
  var mine = SCH.filter(function(q) { return q.a.indexOf(em) > -1; }).map(function(q) { return q.id; });
  SCH = SCH.filter(function(q) { return mine.indexOf(q.id) < 0; });
  EV = EV.filter(function(x) { return mine.indexOf(x.sid) < 0; });
  AN = AN.filter(function(x) { return mine.indexOf(x.sid) < 0; });
  RG = RG.filter(function(x) { return mine.indexOf(x.sid) < 0; });
  saveL();
  try {
    LS.removeItem("unisync-sess");
    LS.removeItem("unisync-prof");
    LS.removeItem("unisync-go");
    LS.removeItem("unisync-sv");
    LS.removeItem("unisync-nt");
  } catch (e) {}
  GO = {};
  SV = {};
  NT = [];
  TOK = null;
  LS.removeItem("unisync-tok");
  A = null;
  U = null;
  P = null;
  S.tab = "home";
  S.ob = null;
  S.code = "";
  S.delacc = false;
  sync();
  toast("Your account and data were deleted");
}

// Sign in through the server when the account is not on this device yet.
async function signinFallback(a, ac, em, pw) {
  var ok = ac && (await hp(pw, unb64(ac.salt))) === ac.h;
  if (ok) {
    serverAuth(em, pw, "");
    return ac;
  }
  var r = await serverAuth(em, pw, "");
  if (!r.ok) {
    return null;
  }
  var salt = crypto.getRandomValues(new Uint8Array(16)), h = await hp(pw, salt);
  if (ac) {
    ac.salt = b64(salt);
    ac.h = h;
    if (r.name) {
      ac.name = r.name;
    }
  } else {
    ac = {
      email: em,
      name: r.name || em,
      salt: b64(salt),
      h: h,
      t: Date.now(),
      v: 1,
      ph: okPh(r.photo) ? r.photo : ""
    };
    a.push(ac);
  }
  LS.setItem("unisync-acc", JSON.stringify(a));
  return ac;
}

// ======================================================================
// 2. Functions: Email verification code (OTP)
// ======================================================================

// Draw the screen where the 6-digit code is typed.
function otpView() {
  return '<div style="padding-top:6vh"><div style="text-align:center;margin-bottom:18px"><div class="logo" style="font-size:30px">📅 Uni<b>Sync</b></div></div><div class="card"><h2 style="margin-bottom:6px">Verify your email</h2><p class="sub" style="margin-bottom:14px">We sent a 6-digit code to <b>' +
      esc(A.email) + '</b>. It expires in 10 minutes.</p>' + inp("o-c", "6-digit code", "text") +
      '<button class="btn full" data-act="otpok">Verify</button><button class="btn ghost full" style="margin-top:0!important" data-act="otprs">Resend code</button><button class="btn ghost full" style="margin-top:0!important" data-act="otpskip">Verify later</button></div></div>';
}

// Make the code box show a number keyboard on phones.
function fixOtp() {
  ["o-c", "r-c"].forEach(function(i) {
    var o = document.getElementById(i);
    if (o) {
      o.setAttribute("inputmode", "numeric");
      o.setAttribute("maxlength", "6");
      o.setAttribute("autocomplete", "one-time-code");
    }
  });
}

// Draw the 'Verify your email' box shown in More and setup.
function verifyHtml() {
  return '<div class="card" style="margin:10px 0"><b>Verify your email</b><p class="sub" style="margin:6px 0 10px">Verify your email to sync across devices and get email notifications.</p><div class="pw">' +
      inp("v-p", "Your UniSync password", "password") +
      '<button type="button" class="pwb" data-pw="v-p" aria-label="Show password">Show</button></div><button class="btn full" style="margin-top:0!important" data-act="vreq">Send verification code</button></div>';
}

// Ask the server to email a code.
async function startOtp(em, pw, nm) {
  var r = null;
  try {
    r = await srv("POST", "/api/signup/request", { email: em, password: pw, name: nm });
  } catch (e) {}
  if (r && r.ok) {
    S.step = "otp";
    toast("We sent a code to " + em);
    return true;
  }
  if (r && r.status === 409) {
    var a = await serverAuth(em, pw, nm);
    if (!a.ok) {
      toast("That email is already registered online with a different password.");
    }
    return false;
  }
  toast(
    r && r.data && r.data.error
      ? r.data.error
      : "Couldn’t reach the server. You can verify your email later in More."
  );
  return false;
}

// Send the typed code to the server to verify the email.
async function verOtp(code) {
  if (!/^\d{6}$/.test(code)) {
    toast("Enter the 6-digit code");
    return;
  }
  var r = null;
  try {
    r = await srv("POST", "/api/signup/verify", { email: A.email, code: code });
  } catch (e) {}
  if (!r || !r.ok) {
    toast(r && r.data && r.data.error ? r.data.error : "Couldn’t reach the server");
    return;
  }
  TOK = { t: r.data.token, email: A.email };
  LS.setItem("unisync-tok", JSON.stringify(TOK));
  ME.v = 1;
  saveMe();
  S.step = !ME.ph ? "photo" : null;
  toast("Email verified. Welcome to UniSync!");
  render();
  schedSync(true);
}

// Ask for a new code.
async function resendOtp() {
  var r = null;
  try {
    r = await srv("POST", "/api/signup/resend", { email: A.email });
  } catch (e) {}
  toast(
    r && r.ok
      ? "A new code was sent."
      : (r && r.data && r.data.error) || "Couldn’t reach the server"
  );
}

// ======================================================================
// 2. Functions: Forgot password
// ======================================================================

// Draw the reset-password screens.
function resetView() {
  var st = S.rst.stage;
  return '<div style="padding-top:7vh"><div style="text-align:center;margin-bottom:22px"><div class="logo" style="font-size:38px">📅 Uni<b>Sync</b></div></div><div class="card"><h2 style="margin-bottom:6px">Reset your password</h2>' +
      (st === 1
    ? '<p class="sub" style="margin-bottom:14px">Enter your email. We will send you a 6-digit code.</p>' +
        inp("r-e", "Email", "email") + '<button class="btn full" data-act="rstreq">Send code</button>'
    : '<p class="sub" style="margin-bottom:14px">Enter the code we sent to <b>' + esc(S.rst.email) +
        '</b> and choose a new password.</p>' + inp("r-c", "6-digit code", "text") + '<div class="pw">' +
        inp("r-p", "New password (6 or more characters)", "password") +
        '<button type="button" class="pwb" data-pw="r-p" aria-label="Show password">Show</button></div><button class="btn full" data-act="rstok">Change password</button><button class="btn ghost full" style="margin-top:0!important" data-act="rstreq2">Resend code</button>') + '<button class="btn ghost full" style="margin-top:0!important" data-act="rstback">Back to sign in</button><p class="sub" style="margin-top:12px">Resetting a password needs internet and your school server.</p></div></div>';
}

// Ask the server to email a reset code.
async function rstReq(em, again) {
  if (!/^\S+@\S+\.\S+$/.test(em || "")) {
    toast("Enter a valid email address");
    return;
  }
  if (!API || !navigator.onLine) {
    toast("Resetting a password needs internet and your school server.");
    return;
  }
  var r = null;
  try {
    r = await srv("POST", "/api/reset/request", { email: em });
  } catch (e) {}
  if (!r || !r.ok) {
    toast(r && r.data && r.data.error ? r.data.error : "Couldn’t reach the server");
    return;
  }
  S.rst = { stage: 2, email: em };
  toast(
    again
      ? "A new code was sent if that email is registered."
      : "If that email is registered, we sent a code."
  );
  render();
}

// Send the code and new password to the server, then sign in.
async function rstOk() {
  var em = S.rst.email, code = gv("r-c"), pw = (document.getElementById("r-p") || {}).value || "";
  if (!/^\d{6}$/.test(code)) {
    toast("Enter the 6-digit code");
    return;
  }
  if (pw.length < 6) {
    toast("Password must be at least 6 characters");
    return;
  }
  var r = null;
  try {
    r = await srv("POST", "/api/reset/confirm", { email: em, code: code, password: pw });
  } catch (e) {}
  if (!r || !r.ok) {
    toast(r && r.data && r.data.error ? r.data.error : "Couldn’t reach the server");
    return;
  }
  var d = r.data;
  TOK = { t: d.token, email: em };
  LS.setItem("unisync-tok", JSON.stringify(TOK));
  var a = ACCS(),
      ac = a.filter(function(x) { return x.email === em; })[0],
      salt = crypto.getRandomValues(new Uint8Array(16)),
      h = await hp(pw, salt);
  if (ac) {
    ac.salt = b64(salt);
    ac.h = h;
    ac.v = 1;
    if (!ac.ph && okPh(d.photo)) {
      ac.ph = d.photo;
    }
  } else {
    ac = {
      email: em,
      name: d.name || em,
      salt: b64(salt),
      h: h,
      t: Date.now(),
      v: 1,
      ph: okPh(d.photo) ? d.photo : ""
    };
    a.push(ac);
  }
  LS.setItem("unisync-acc", JSON.stringify(a));
  A = { email: em, name: ac.name };
  ME = ac;
  U = em;
  LS.setItem("unisync-sess", JSON.stringify(A));
  P = ac.p || null;
  S.rst = null;
  S.ob = null;
  S.step = ac.ph ? null : "photo";
  toast("Password changed. You are signed in.");
  sync();
  render();
  schedSync(true);
}

// ======================================================================
// 2. Functions: ID photo and digital ID
// ======================================================================

// Make an <img> tag for a photo (only if the photo is valid).
function phTag(src, st) {
  return okPh(src) ? '<img src="' + src + '" alt="" style="' + (st || "") + '">' : "";
}

// The text stored inside the ID's QR code.
function idQr() {
  var i = idno(A.email);
  var nm = A.name.replace(/\|/g, " ");
  return "UNISYNC|ID|" + i + "|" + A.email + "|" + nm + "|" + chk(i + "|" + A.email + "|" + nm);
}

// Draw the 'Add your ID photo' screen.
function photoView() {
  return '<div style="padding-top:5vh"><div style="text-align:center;margin-bottom:18px"><div class="logo" style="font-size:30px">📅 Uni<b>Sync</b></div></div><div class="card"><h2 style="margin-bottom:6px">Add your ID photo</h2><p class="sub" style="margin-bottom:14px">Your photo appears on your UniSync ID. Use a clear photo of your face.</p><div class="idp big" id="phprev">' +
      (S.tmpPh
    ? '<img src="' + S.tmpPh + '" alt="Photo preview">'
    : (phTag(ME && ME.ph) || '<span>👤</span>')) + '</div><input type="file" id="ph-cam" accept="image/*" capture="user" hidden><input type="file" id="ph-file" accept="image/*" hidden><div class="acts2"><button class="btn ghost" data-act="phcam">📷 Take photo</button><button class="btn ghost" data-act="phfile">🖼️ Choose photo</button></div><button class="btn full" data-act="phok">Continue</button>' +
      (ME && ME.ph
    ? '<button class="btn ghost full" style="margin-top:0!important" data-act="phcancel">Cancel</button>'
    : '') + '</div></div>';
}

// Crop the chosen picture to a small square JPEG.
async function procPhoto(f) {
  if (!f || !/^image\//.test(f.type)) {
    toast("Choose an image file");
    return;
  }
  try {
    var bm = await createImageBitmap(f), sz = 256, c = document.createElement("canvas");
    c.width = c.height = sz;
    var m = Math.min(bm.width, bm.height);
    c.getContext("2d").drawImage(bm, (bm.width - m) / 2, (bm.height - m) / 2, m, m, 0, 0, sz, sz);
    S.tmpPh = c.toDataURL("image/jpeg", 0.82);
    var p = document.getElementById("phprev");
    if (p) {
      p.innerHTML = '<img src="' + S.tmpPh + '" alt="Photo preview">';
    }
  } catch (e) {
    toast("Couldn’t read that photo. Try another one.");
  }
}

// Draw the ID card.
function idCard() {
  var role = isAdm() ? "SCHOOL ADMIN" : "STUDENT",
      yr = new Date((ME && ME.t) || Date.now()).getFullYear();
  return '<div class="idk"><div class="idsch">' + esc(schName()) + '</div><div class="idlogo">' + LOGO +
      'UniSync</div><div class="idph">' + (phTag(ME && ME.ph) || '👤') + '</div><div class="idrole">' +
      role + '</div><div class="idname">' + esc(A.name) + '</div><div class="idnum">ID ' +
      idno(A.email) + '</div><div class="idsince">Member since ' + yr + '</div><div class="idqr">' +
      qrSvg(idQr()) + '</div></div>';
}

// Draw the My ID screen.
function idView() {
  return '<h2 style="margin-bottom:12px">My ID</h2>' + idCard() +
      '<p class="sub" style="text-align:center;margin:14px 0">Show this QR code to an organizer to check in at an event.</p><div class="idacts"><button class="btn ghost" data-act="phchg">' +
      CAMI + 'Change photo</button><button class="btn" data-act="idpng">' + DLI +
      'Save as image</button></div>';
}

// Draw the ID card on a canvas and save it as a PNG picture.
async function idPng() {
  var W = 680, H = 1100, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  var x = c.getContext("2d");
  var rr = function(a, b, w, h, r) {
    x.beginPath();
    if (x.roundRect) {
      x.roundRect(a, b, w, h, r);
    } else {
      x.rect(a, b, w, h);
    }
  };
  x.fillStyle = "#050b1a";
  x.fillRect(0, 0, W, H);
  var X0 = 14, Y0 = 14, CW = W - 28, CH = H - 28;
  var g = x.createLinearGradient(0, 0, W * .4, H);
  g.addColorStop(0, "#07194a");
  g.addColorStop(.48, "#0a3cb0");
  g.addColorStop(1, "#07226b");
  x.save();
  x.shadowColor = "rgba(40,130,255,.8)";
  x.shadowBlur = 28;
  x.fillStyle = g;
  rr(X0, Y0, CW, CH, 58);
  x.fill();
  x.restore();
  x.save();
  rr(X0, Y0, CW, CH, 58);
  x.clip();
  var r1 = x.createRadialGradient(W * .85, 0, 0, W * .85, 0, W * .9);
  r1.addColorStop(0, "rgba(90,170,255,.5)");
  r1.addColorStop(1, "rgba(90,170,255,0)");
  x.fillStyle = r1;
  x.fillRect(0, 0, W, H);
  var r2 = x.createRadialGradient(0, H, 0, 0, H, W * .9);
  r2.addColorStop(0, "rgba(30,110,255,.55)");
  r2.addColorStop(1, "rgba(30,110,255,0)");
  x.fillStyle = r2;
  x.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(255,255,255,.09)";
  x.beginPath();
  x.moveTo(W * .55, 0);
  x.lineTo(W * .75, 0);
  x.lineTo(W * .2, H);
  x.lineTo(0, H);
  x.closePath();
  x.fill();
  x.fillStyle = "rgba(255,255,255,.06)";
  x.beginPath();
  x.moveTo(W * .9, 0);
  x.lineTo(W, 0);
  x.lineTo(W, H * .45);
  x.closePath();
  x.fill();
  x.restore();
  x.strokeStyle = "rgba(120,185,255,.9)";
  x.lineWidth = 4;
  rr(X0, Y0, CW, CH, 58);
  x.stroke();
  x.textAlign = "center";
  x.fillStyle = "#fff";
  x.font = "700 30px sans-serif";
  x.fillText(schName(), W / 2, 86, CW - 80);
  x.fillStyle = "rgba(160,205,255,.5)";
  x.fillRect(48, 106, W - 96, 2);
  x.font = "800 56px sans-serif";
  var tw = x.measureText("UniSync").width, iw = 64, gap = 16, lx = (W - (iw + gap + tw)) / 2;
  var ig = x.createLinearGradient(lx, 140, lx + iw, 204);
  ig.addColorStop(0, "#8fd0ff");
  ig.addColorStop(1, "#2b6dff");
  x.fillStyle = ig;
  rr(lx, 148, iw, iw - 4, 14);
  x.fill();
  x.fillStyle = "#dff0ff";
  rr(lx, 148, iw, 16, 8);
  x.fill();
  x.fillStyle = "#fff";
  rr(lx + 17, 140, 5, 14, 2);
  x.fill();
  rr(lx + 42, 140, 5, 14, 2);
  x.fill();
  var cs = ["#fff", "#c9a8ff", "#6fe3ff"];
  for (var i = 0; i < 8; i++) {
    x.fillStyle = cs[(i + Math.floor(i / 3)) % 3];
    x.beginPath();
    x.arc(lx + 18 + (i % 3) * 14, 176 + Math.floor(i / 3) * 13, 3.4, 0, 7);
    x.fill();
  }
  x.fillStyle = "#fff";
  x.textAlign = "left";
  x.fillText("UniSync", lx + iw + gap, 200);
  x.textAlign = "center";
  var PS = 250, px = (W - PS) / 2, py = 250;
  x.save();
  x.shadowColor = "rgba(60,150,255,.9)";
  x.shadowBlur = 24;
  x.fillStyle = "rgba(255,255,255,.12)";
  rr(px, py, PS, PS, 46);
  x.fill();
  x.restore();
  try {
    if (ME && okPh(ME.ph)) {
      var im = new Image();
      im.src = ME.ph;
      await im.decode();
      x.save();
      rr(px, py, PS, PS, 46);
      x.clip();
      x.drawImage(im, px, py, PS, PS);
      x.restore();
    }
  } catch (e) {}
  x.strokeStyle = "rgba(130,190,255,.95)";
  x.lineWidth = 6;
  rr(px, py, PS, PS, 46);
  x.stroke();
  x.fillStyle = "#8fd0ff";
  x.font = "700 24px sans-serif";
  if ("letterSpacing" in x) {
    x.letterSpacing = "6px";
  }
  x.fillText(isAdm() ? "SCHOOL ADMIN" : "STUDENT", W / 2 + 3, 562);
  if ("letterSpacing" in x) {
    x.letterSpacing = "0px";
  }
  x.fillStyle = "#fff";
  x.font = "800 46px sans-serif";
  x.fillText(A.name, W / 2, 618, CW - 70);
  x.fillStyle = "#9fd2ff";
  x.font = "700 28px sans-serif";
  x.fillText("ID " + idno(A.email), W / 2, 664);
  x.fillStyle = "#cfe5ff";
  x.font = "400 24px sans-serif";
  x.fillText("Member since " + new Date((ME && ME.t) || Date.now()).getFullYear(), W / 2, 700);
  var q = new __QR(-1, 0);
  q.addData(idQr());
  q.make();
  var n = q.getModuleCount(),
      T = 300,
      cell = Math.floor(T / (n + 4)),
      span = cell * n,
      tx = (W - T) / 2,
      ty = 730;
  x.save();
  x.shadowColor = "rgba(0,0,0,.4)";
  x.shadowBlur = 18;
  x.fillStyle = "#fff";
  rr(tx, ty, T, T, 26);
  x.fill();
  x.restore();
  x.fillStyle = "#000";
  var ox = tx + Math.floor((T - span) / 2), oy = ty + Math.floor((T - span) / 2);
  for (var r = 0; r < n; r++) {
    for (var k = 0; k < n; k++) {
      if (q.isDark(r, k)) {
        x.fillRect(ox + k * cell, oy + r * cell, cell, cell);
      }
    }
  }
  var blob = await new Promise(function(res) { c.toBlob(res, "image/png"); });
  if (!blob) {
    toast("Couldn’t create the image");
    return;
  }
  try {
    if (window.claude) {
      var d = await claude.use("downloads");
      if (d) {
        await d.save({ filename: "UniSync-ID.png", data: blob });
        return;
      }
    }
  } catch (e) {}
  var u = URL.createObjectURL(blob), l = document.createElement("a");
  l.href = u;
  l.download = "UniSync-ID.png";
  document.body.appendChild(l);
  l.click();
  l.remove();
  setTimeout(function() { URL.revokeObjectURL(u); }, 4000);
  toast("ID image saved");
}

// ======================================================================
// 2. Functions: Choosing or registering a school
// ======================================================================

// Make the school code that students can paste in.
function mkCode() {
  var q = sch(P.sid);
  return btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify(
          {
            v: 1,
            s: { id: q.id, n: q.n },
            ev: E.map(function(x) {
              return {
                k: x.id,
                n: evN(x.id),
                rt: evRt(x.id),
                at: RG.filter(function(r) { return r.eid === x.id && r.a; }).map(function(r) { return eh(r.em); }),
                t: x.t,
                c: x.c,
                d: x.d,
                s: x.s,
                e: x.e,
                v: x.v,
                o: x.o,
                x: x.x
              };
            }),
            an: annList().map(function(x) { return { t: x.t, x: x.x, d: x.d }; })
          }
        )
      )
    )
  );
}

// Draw the box for pasting a school code.
function impBox() {
  return '<p class="sub" style="margin:16px 0 6px">Add a school with a code from its admin</p><textarea id="imp" rows="3" placeholder="Paste the school code here"></textarea><button class="btn ghost full" style="margin-top:0" data-act="imp">Add school</button>';
}

// Read a school code (events and announcements) and save it.
function impCode() {
  try {
    var j = JSON.parse(decodeURIComponent(escape(atob(gv("imp").replace(/\s/g, "")))));
    if (!j || j.v !== 1 || !j.s || typeof j.s.id !== "string" || typeof j.s.n !== "string" || !Array.isArray(j.ev)) {
      throw 0;
    }
    var id = j.s.id.slice(0, 40).replace(/[^\w-]/g, "");
    if (!id) {
      throw 0;
    }
    var ex = sch(id);
    if (ex && ex.a.length) {
      toast("That school is registered on this device");
      return;
    }
    var ev = j.ev.slice(0, 300).map(function(x, i) {
      return {
        id: id + "-" + (String(x.k || i).replace(/[^\w-]/g, "") || i),
        k: String(x.k || "").replace(/[^\w-]/g, "").slice(0, 40),
        at: Array.isArray(x.at) ? x.at.slice(0, 500).map(String) : [],
        n: Math.max(0, Math.min(99999, +x.n || 0)),
        rt: Math.max(0, Math.min(5, +x.rt || 0)),
        sid: id,
        t: String(x.t || "").slice(0, 100),
        c: x.c,
        d: x.d,
        s: x.s,
        e: x.e,
        v: String(x.v || "").slice(0, 120),
        o: String(x.o || "").slice(0, 80),
        x: String(x.x || "").slice(0, 600)
      };
    }).filter(okEv);
    if (ex) {
      ex.n = String(j.s.n).slice(0, 80);
    } else {
      SCH.push({ id: id, n: String(j.s.n).slice(0, 80), a: [] });
    }
    var an = (Array.isArray(j.an) ? j.an : []).slice(0, 50).map(function(x, i) {
      return {
        id: "a" + id + i,
        sid: id,
        t: String(x.t || "").slice(0, 100),
        x: String(x.x || "").slice(0, 800),
        d: x.d
      };
    }).filter(okAn);
    var old = EV.filter(function(x) { return x.sid === id; }),
        oa = AN.filter(function(x) { return x.sid === id; }),
        me = A ? eh(A.email) : "";
    ev.forEach(function(x) {
      if (me && x.at.indexOf(me) > -1) {
        var g = GO[x.id] || (GO[x.id] = { t: Date.now() });
        if (!g.a) {
          g.a = Date.now();
        }
      }
      delete x.at;
    });
    if (old.length) {
      ev.forEach(function(x) {
        var o = old.filter(function(q) { return q.id === x.id; })[0];
        if (o && (GO[x.id] || SV[x.id]) && (o.d !== x.d || o.s !== x.s || o.e !== x.e || o.v !== x.v)) {
          addNt(
            "change",
            "Schedule change: " + x.t + " is now on " + fdate(x.d) + ", " + tm(x.s) + " – " + tm(x.e) + ", " +
                x.v
          );
        }
      });
      old.forEach(function(o) {
        if ((GO[o.id] || SV[o.id]) && !ev.some(function(x) { return x.id === o.id; })) {
          addNt("change", "Removed from the schedule: " + o.t);
        }
      });
      an.forEach(function(a) {
        if (!oa.some(function(b) { return b.t === a.t && b.d === a.d; })) {
          addNt("ann", "New announcement: " + a.t);
        }
      });
    }
    saveG();
    EV = EV.filter(function(x) { return x.sid !== id; }).concat(ev);
    AN = AN.filter(function(x) { return x.sid !== id; }).concat(an);
    saveL();
    sync();
    render();
    toast("Added " + j.s.n + " with " + ev.length + " events");
  } catch (e) {
    toast("That code isn’t valid. Copy the full code from your school.");
  }
}

// Register a new school; the person becomes its admin.
async function regSchool() {
  var n = gv("ob-sn"), nm = gv("ob-n");
  if (!n) {
    toast("Enter your school name");
    return;
  }
  if (!U) {
    toast("Sign in to Claude to register a school");
    return;
  }
  try {
    var rid = await wadd("schools", { n: n.slice(0, 80), a: [U] });
    P = { role: "school", name: nm || A.name, sid: rid };
    saveP();
    S.ob = null;
    sync();
    render();
    toast("School registered");
  } catch (e) {
    toast("Couldn’t register the school on this device");
  }
}

// Build the <option> list of schools.
function schOpts(sel) {
  return SCH.map(function(x) {
    return '<option value="' + esc(x.id) + '"' + (x.id === sel ? ' selected' : '') + '>' + esc(x.n) +
        '</option>';
  }).join("");
}

// Draw the 'I'm a student / I'm a school' setup screens.
function onboard() {
  var h = '<div style="padding-top:6vh"><div style="text-align:center;margin-bottom:22px"><div class="logo" style="font-size:38px">📅 Uni<b>Sync</b></div><p class="sub" style="margin-top:6px">Your Campus, In Sync.</p></div>' +
      (API && ME && !ME.v && navigator.onLine ? verifyHtml() : '');
  if (!S.ob) {
    return h +
        '<div class="feat" style="margin:0 0 14px"><h2 style="font-size:19px">I’m a student</h2><p class="sub">See your school’s events and set reminders.</p><button class="btn" data-ob="student">Continue as student</button></div><div class="feat" style="margin:0"><h2 style="font-size:19px">I’m a school</h2><p class="sub">Register your school and post your own events.</p><button class="btn" data-ob="school">Register my school</button></div><p class="sub" style="margin-top:16px">' +
        esc(ERR || "Signed in as " + (A ? A.email : "") + ".") + '</p></div>';
  }
  if (S.ob === "student") {
    return h +
        '<button class="back" data-ob="back">‹ Back</button><h2 style="margin-bottom:12px">Join your school</h2>' +
        inp("ob-n", "Your name", "text") +
        (SCH.length
      ? '<select id="ob-s" aria-label="School"><option value="">Choose your school</option>' +
          schOpts("") + '</select><button class="btn full" data-act="join">Continue</button>'
      : '<p class="empty">No schools have registered yet. Ask your school to register first.</p>') + impBox() + '</div>';
  }
  return h +
      '<button class="back" data-ob="back">‹ Back</button><h2 style="margin-bottom:12px">Register your school</h2>' +
      inp("ob-sn", "School name", "text") + inp("ob-n", "Your name", "text") +
      '<button class="btn full" data-act="reg">Register school</button></div>';
}

// ======================================================================
// 2. Functions: Event lists and screens
// ======================================================================

// How many people registered for an event.
function evN(id) {
  return RG.filter(function(r) { return r.eid === id; }).length;
}

// The average rating of an event.
function evRt(id) {
  var l = RG.filter(function(r) { return r.eid === id && r.r > 0; });
  return l.length
    ? Math.round(l.reduce(function(s, r) { return s + r.r; }, 0) / l.length * 10) / 10
    : 0;
}

// The registration count used for 'popular'.
function pn(x) {
  return x.n || evN(x.id);
}

// Text for the admin list: registered, attended, rating.
function evStat(x) {
  var l = RG.filter(function(r) { return r.eid === x.id; }),
      a = l.filter(function(r) { return r.a; }).length,
      rt = evRt(x.id);
  return l.length
    ? '<br>' + l.length + ' registered, ' + a + ' attended' + (rt ? ', ' + rt + ' ★' : '')
    : '';
}

// Small text like 'Registered' or 'Attended' on a row.
function badge(x) {
  var g = GO[x.id];
  return g && g.a
    ? '<br>✓ Attended' + (g.r ? ', rated ' + g.r + ' ★' : '')
    : g && x.d < TD
    ? '<br>Missed'
    : g
    ? '<br>Registered'
    : '';
}

// Draw My Events (registered, saved and history).
function mine() {
  var reg = sorted(E.filter(function(x) { return GO[x.id] && x.d >= TD && !GO[x.id].a; })),
      sv = sorted(E.filter(function(x) { return SV[x.id]; })),
      hist = sorted(
    E.filter(function(x) {
      var g = GO[x.id];
      return g && (g.a || x.d < TD);
    })
  ).reverse();
  var L = function(l, m) {
    return l.length
      ? l.map(function(x) { return row(x, 1); }).join("")
      : '<p class="sub" style="margin-bottom:10px">' + m + '</p>';
  };
  return '<h2 style="margin-bottom:12px">My events</h2><div class="sec"><h3>Registered</h3></div>' +
      L(reg, 'No upcoming registrations. Open an event and tap Register.') +
      '<div class="sec" style="margin-top:16px"><h3>Saved</h3></div>' +
      L(sv, 'Events you save show up here.') +
      '<div class="sec" style="margin-top:16px"><h3>History</h3></div>' +
      L(hist, 'Events you attended or finished appear here. Rate them to give feedback.') +
      (isAdm()
    ? ''
    : '<div class="sec" style="margin-top:16px"><h3>Send activity to your school</h3></div><p class="sub" style="margin-bottom:8px">Copy a code with your registrations, attendance and ratings, and give it to your school admin.</p><button class="btn ghost full" data-act="act">Copy my activity code</button>' +
        (S.actc ? '<textarea readonly rows="3">' + S.actc + '</textarea>' : ''));
}

// Draw the 'Popular events' section.
function popHtml() {
  var l = E.filter(function(x) { return pn(x) > 0; }).sort(function(a, b) { return pn(b) - pn(a); }).slice(0, 3);
  if (!l.length) {
    return "";
  }
  return '<div class="sec" style="margin-top:18px"><h3>Popular events</h3></div>' +
      l.map(function(x) {
    var rt = x.rt || evRt(x.id);
    return '<button class="row" data-ev="' + x.id + '"><div class="ico" style="background:' + COL[x.c] +
        '">' + EMO[x.c] + '</div><div class="grow"><h4>' + esc(x.t) + '</h4><div class="meta">' + pn(x) +
        ' registered' + (rt ? ', ' + rt + ' ★' : '') +
        '</div></div><span class="chev">›</span></button>';
  }).join("");
}

// Draw one event as a row in a list.
function row(ev, big) {
  if (big) {
    return '<button class="row" data-ev="' + ev.id + '"><div class="date" style="--c:' + COL[ev.c] + '">' +
        MS[pd(ev.d).getMonth()] + '<b>' + pd(ev.d).getDate() + '</b></div><div class="grow"><h4>' +
        esc(ev.t) + '</h4><div class="meta">' + (isLive(ev) ? '<span class="live">LIVE</span>' : '') +
        '<span class="chip" style="--c:' + COL[ev.c] + '">' + ev.c + '</span>' + DW[pd(ev.d).getDay()] +
        ' · ' + tm(ev.s) + ' – ' + tm(ev.e) + '<br>' + esc(ev.v.split(",").slice(0, 2).join(",")) +
        badge(ev) + '</div></div><span class="chev">›</span></button>';
  }
  return '<button class="row" data-ev="' + ev.id + '"><div class="ico" style="background:' + COL[ev.c] +
      '">' + EMO[ev.c] + '</div><div class="grow"><h4>' + esc(ev.t) + '</h4><div class="meta">' +
      tm(ev.s) + ' – ' + tm(ev.e) + '<br>' + esc(ev.v.split(",").slice(0, 2).join(",")) +
      '</div></div><span class="chev">›</span></button>';
}

// Draw the Home screen.
function home() {
  var h = today.getHours(),
      g = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  var up = sorted(E.filter(function(x) { return x.d >= TD; }));
  var live = E.filter(isLive);
  var f = live[0] || up[0];
  var wk = ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));
  var w = up.filter(function(x) { return x.d <= wk; });
  var nd = function(x) { return (!f || x.id !== f.id) && !isLive(x); };
  w = w.filter(nd);
  if (!w.length) {
    w = up.filter(nd).slice(0, 3);
  }
  var n = NT.filter(function(q) { return !q.r; }).length;
  return '<div class="top"><div><div class="logo">Uni<b>Sync</b></div><p style="font-weight:600;margin-top:6px">' +
      g + ', ' + esc(P && P.name || "Student") + '!</p><p class="sub">' + esc(schName()) +
      '</p></div><div style="display:flex;gap:8px"><button class="icon" data-go="id" aria-label="My ID" style="overflow:hidden;padding:0">' +
      (phTag(ME && ME.ph, "width:100%;height:100%;object-fit:cover") || '🪪') +
      '</button><button class="icon" data-go="notif" aria-label="Notifications">🔔' +
      (n ? '<i class="dot"></i>' : '') + '</button></div></div>' +
      (f
    ? '<div class="feat"><span class="tag">' + (f && isLive(f) ? '● Happening now' : 'Featured event') +
        '</span><h2>' + esc(f.t) + '</h2><div class="meta">📅 ' + fdate(f.d) + ' · ' + tm(f.s) + ' – ' +
        tm(f.e) + '<br>📍 ' + esc(f.v) + '</div><button class="btn" data-ev="' + f.id +
        '">View details</button></div>'
    : '') + nowHtml(f && f.id) +
      '<div class="sec"><h3>Happening this week</h3><button data-go="cal">See all</button></div>' +
      (w.length
    ? w.map(function(x) { return row(x, 1); }).join("")
    : '<p class="empty">No upcoming events yet.' + (isAdm() ? ' Open Manage to post one.' : '') +
        '</p>') + popHtml() + annHtml();
}

// Draw the Calendar screen.
function cal() {
  var y = S.vm.getFullYear(),
      m = S.vm.getMonth(),
      first = new Date(y, m, 1).getDay(),
      dim = new Date(y, m + 1, 0).getDate(),
      cells = "";
  var has = {};
  E.forEach(function(x) { has[x.d] = 1; });
  DW.forEach(function(d) { cells += '<div class="dn">' + d + '</div>'; });
  for (var i = 0; i < 42; i++) {
    var d = new Date(y, m, 1 - first + i), k = ymd(d), c = "d";
    if (d.getMonth() !== m) {
      c += " o";
    }
    if (k === TD) {
      c += " t";
    }
    if (has[k]) {
      c += " e";
    }
    if (k === S.sel) {
      c += " s";
    }
    cells += '<button class="' + c + '" data-day="' + k + '" aria-label="' + k + '">' + d.getDate() +
        '</button>';
    if (i === 34 && new Date(y, m, 1 - first + 35).getMonth() !== m) {
      break;
    }
  }
  var list = sorted(
    E.filter(function(x) {
      return x.d === S.sel && (S.cat === "All" || x.c === S.cat);
    })
  );
  return '<div class="cw"><div class="cl"><div class="cal-h"><button class="icon" data-mo="-1" aria-label="Previous month">‹</button><h2>' +
      MO[m] + ' ' + y +
      '</h2><button class="icon" data-mo="1" aria-label="Next month">›</button></div><div class="grid">' +
      cells + '</div>' + pills() + '</div><div class="cr">' + '<div class="sec"><h3>Events on ' +
      MO[pd(S.sel).getMonth()] + ' ' + pd(S.sel).getDate() + ', ' + pd(S.sel).getFullYear() +
      '</h3></div>' +
      (list.length
    ? list.map(function(x) { return row(x); }).join("")
    : '<p class="empty">No events on this day. Pick a date with a dot under it.</p>') + '</div></div>';
}

// Draw the row of category filter buttons.
function pills() {
  return '<div class="pills">' +
      CATS.map(function(c) {
    return '<button class="pill' + (S.cat === c ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>';
  }).join("") + '</div>';
}

// Draw the Search screen.
function search() {
  var q = S.q.toLowerCase();
  var r = sorted(
    E.filter(function(x) {
      return (S.cat === "All" || x.c === S.cat) && (!q || (x.t + " " + x.v + " " + x.o + " " + x.c).toLowerCase().indexOf(q) > -1);
    })
  );
  return '<h2 style="margin-bottom:12px">Search events</h2><input type="search" id="q" placeholder="Search by name, place, or organizer" value="' +
      esc(S.q) + '" aria-label="Search events">' + pills() + '<div id="res">' + resHtml(r) + '</div>';
}

// Draw the search results.
function resHtml(r) {
  return r.length
    ? r.map(function(x) { return row(x, 1); }).join("")
    : '<p class="empty">No events match. Try another word or category.</p>';
}

// Draw the More / Manage screen.
function more() {
  var ids = Object.keys(S.rem).filter(function(i) { return byId(i); });
  return account() +
      '<h2 style="margin:22px 0 6px">My reminders</h2><p class="sub" style="margin-bottom:12px">Reminders fire while UniSync is open. Allow notifications to see them as alerts.</p>' +
      (ids.length
    ? sorted(ids.map(byId)).map(function(x) { return row(x, 1); }).join("")
    : '<p class="empty">No reminders yet. Open an event and tap Set reminder.</p>') + installHtml() + themeHtml() + serverHtml() +
      '<h3 style="margin:20px 0 6px">About UniSync</h3><p class="sub">Campus events, announcements, and updates in one place for every school that joins. Your Campus, In Sync.</p>';
}

// True when an event is happening right now.
function isLive(x) {
  var d = new Date(), t = pad(d.getHours()) + ":" + pad(d.getMinutes());
  return x.d === TD && x.s <= t && t < x.e;
}

// Draw the 'Happening now' section.
function nowHtml(fid) {
  var l = E.filter(function(x) { return isLive(x) && x.id !== fid; });
  return l.length
    ? '<div class="sec" style="margin-top:18px"><h3>Happening now</h3></div>' +
        l.map(function(x) { return row(x, 1); }).join("")
    : "";
}

// ======================================================================
// 2. Functions: Event page, registration and feedback
// ======================================================================

// Warn when two registered events overlap.
function clashHtml(ev) {
  var c = E.filter(function(x) {
    return x.id !== ev.id && GO[x.id] && x.d === ev.d && x.s < ev.e && ev.s < x.e;
  });
  return c.length
    ? '<p class="sub" style="margin-top:12px;color:#ff9f43">Heads up: this overlaps with ' +
        c.map(function(x) { return esc(x.t); }).join(", ") + ' on your schedule.</p>'
    : '';
}

// Get (or create) my registration record for an event.
function gr(id) {
  var g = GO[id];
  if (!g || g === 1) {
    g = GO[id] = { t: Date.now() };
  }
  return g;
}

// Draw '86 registered, rated 4.6'.
function statHtml(ev) {
  var n = pn(ev), rt = ev.rt || evRt(ev.id);
  return n
    ? '<p class="sub" style="margin-top:10px">' + n + ' registered' +
        (rt ? ', rated ' + rt + ' out of 5' : '') + '</p>'
    : '';
}

// Draw the star rating and comment box.
function fbHtml(ev, g) {
  var r = g.r || 0;
  return '<h3 style="margin:16px 0 6px">Rate this event</h3><div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">' +
      [1, 2, 3, 4, 5].map(function(n) {
    return '<button class="pill' + (n <= r ? ' on' : '') + '" data-rate="' + n + '" aria-label="' + n +
        ' stars">★ ' + n + '</button>';
  }).join("") + '</div><textarea id="fb-c" rows="2" placeholder="Comment (optional)" aria-label="Comment">' +
      esc(g.c || "") +
      '</textarea><button class="btn ghost full" style="margin-top:0" data-act="fb">Save feedback</button>';
}

// Make a calendar (.ics) file for the phone's calendar app.
async function addCal() {
  var ev = byId(S.det);
  if (!ev) {
    return;
  }
  var a = ev.d.replace(/-/g, ""), f = function(t) { return a + "T" + t.replace(":", "") + "00"; };
  var ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UniSync//EN",
    "BEGIN:VEVENT",
    "UID:" + ev.id + "@unisync",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART:" + f(ev.s),
    "DTEND:" + f(ev.e),
    "SUMMARY:" + icsEsc(ev.t),
    "LOCATION:" + icsEsc(ev.v),
    "DESCRIPTION:" + icsEsc(ev.x),
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  var fn = (ev.t.replace(/[^\w]+/g, "-").slice(0, 40) || "event") + ".ics";
  try {
    if (window.claude) {
      var d = await claude.use("downloads");
      if (d) {
        await d.save({ filename: fn, data: ics });
        return;
      }
    }
  } catch (e) {}
  try {
    var u = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })),
        l = document.createElement("a");
    l.href = u;
    l.download = fn;
    document.body.appendChild(l);
    l.click();
    l.remove();
    setTimeout(function() { URL.revokeObjectURL(u); }, 4000);
    toast("Calendar file ready");
  } catch (e) {
    toast("Couldn’t create the calendar file");
  }
}

// Draw the Register, Save, Calendar and Share buttons.
function actHtml(ev) {
  var g = GO[ev.id], past = ev.d < TD, h = '';
  h += '<button class="btn' + (g ? ' ghost' : '') + ' full" data-act="go">' +
      (g ? '✓ Registered – tap to cancel' : 'Register for this event') + '</button>';
  h += '<div class="acts"><button class="btn ghost" data-act="sv">' +
      (SV[ev.id] ? '★ Saved' : '☆ Save') +
      '</button><button class="btn ghost" data-act="ics">📅 Calendar</button><button class="btn ghost" data-share="1">↗ Share</button></div>';
  if (g && !g.a && !past) {
    h += '<button class="btn full" data-act="tk">🎟️ Show my ticket (QR code)</button>';
  }
  if (g && g.a) {
    h += '<p class="sub" style="margin-top:10px">✓ Attendance recorded.</p>';
  }
  if (g && (g.a || past)) {
    h += fbHtml(ev, g);
  }
  return h;
}

// Draw one event's page.
function detail() {
  var ev = byId(S.det), r = S.rem[ev.id];
  return '<button class="back" data-back="1">‹ Back</button><div class="dgrid"><div class="dl"><div class="hero" style="background:linear-gradient(135deg,' +
      COL[ev.c] + '55,var(--panel))">' + EMO[ev.c] + '</div><span class="tag" style="background:' +
      COL[ev.c] + '">' + ev.c + '</span><h2 style="font-size:26px;margin:8px 0 10px">' + esc(ev.t) +
      '</h2>' + '<div class="info"><div class="ico">📅</div><div><b>' + fdate(ev.d) + '</b><small>' +
      tm(ev.s) + ' – ' + tm(ev.e) + '</small></div></div>' +
      '<div class="info"><div class="ico">📍</div><div><b>' + esc(ev.v) + '</b></div></div>' +
      '<div class="info"><div class="ico">👤</div><div><small>Organizer</small><b>' + esc(ev.o) +
      '</b></div></div>' +
      '<h3 style="margin:16px 0 6px">About this event</h3><p class="sub" style="font-size:14px">' +
      esc(ev.x) + '</p>' + statHtml(ev) + '</div><div class="dr">' + clashHtml(ev) + actHtml(ev) +
      (r != null
    ? '<p class="sub" style="margin:16px 0 0">Reminder set for ' + rl(r) +
        '.</p><button class="btn ghost full" data-rem="off">Remove reminder</button>'
    : '<div class="h3" style="margin:18px 0 8px">Reminder</div><select id="ro" aria-label="Remind me"><option value="0">At event start</option><option value="60" selected>1 hour before</option><option value="1440">1 day before</option></select><button class="btn full" style="margin-top:0!important" data-rem="on">Set reminder</button>') + '</div></div>';
}

// ======================================================================
// 2. Functions: Tickets, QR codes and check-in
// ======================================================================

// Draw a QR code for some text.
function qrSvg(t) {
  var q = new __QR(-1, 0);
  q.addData(t);
  q.make();
  var n = q.getModuleCount(), p = [];
  for (var r = 0; r < n; r++) {
    for (var c = 0; c < n; c++) {
      if (q.isDark(r, c)) {
        p.push("M" + (c + 2) + " " + (r + 2) + "h1v1h-1z");
      }
    }
  }
  return '<svg viewBox="0 0 ' + (n + 4) + ' ' + (n + 4) +
      '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Check-in QR code" shape-rendering="crispEdges" style="width:100%;max-width:280px;background:#fff;border-radius:12px;display:block;margin:0 auto"><path d="' +
      p.join("") + '" fill="#000"/></svg>';
}

// The text stored inside an event ticket's QR code.
function tkText(ev) {
  var em = A.email.toLowerCase().replace(/\|/g, "");
  return "UNISYNC|T|" + ek(ev) + "|" + em + "|" + A.name.replace(/\|/g, " ") + "|" +
      chk(ek(ev) + "|" + em);
}

// Draw the My ticket screen.
function tkView() {
  var ev = byId(S.det), t = tkText(ev);
  return '<button class="back" data-act="tkx">‹ Back</button><h2 style="margin-bottom:6px">My ticket</h2><p class="sub" style="margin-bottom:14px">' +
      esc(ev.t) + '. Show this QR code to the organizer at the entrance.</p>' + qrSvg(t) +
      '<p class="sub" style="text-align:center;margin-top:12px">' + esc(A.name) + '<br>' +
      esc(A.email) + '</p><button class="btn ghost full" data-act="tkc">Copy ticket code</button>' +
      (S.tkc ? '<textarea readonly rows="3">' + esc(t) + '</textarea>' : '');
}

// The participants of an event.
function parts(ev) {
  return RG.filter(function(r) { return r.eid === ev.id && r.sid === P.sid; });
}

// Draw the participants list.
function partList(ev) {
  var l = parts(ev).sort(function(a, b) { return (a.nm || a.em) < (b.nm || b.em) ? -1 : 1; });
  return l.length
    ? l.map(function(r) {
      return '<div class="row" style="flex-wrap:wrap"><div class="grow"><h4>' + esc(r.nm || r.em) +
          '</h4><div class="meta">' + esc(r.em) + '<br>' +
          (r.a
        ? '✓ Checked in ' +
            esc(new Date(r.a).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
        : 'Not checked in') + (r.r ? ', rated ' + r.r + ' ★' : '') + (r.c ? '<br>“' + esc(r.c) + '”' : '') +
          '</div></div><button class="pill' + (r.a ? ' on' : '') + '" data-ci="' + esc(r.em) + '">' +
          (r.a ? 'Undo' : 'Check in') + '</button></div>';
    }).join("")
    : '<p class="empty">No participants yet. Scan a ticket, add a walk-in, or import student activity.</p>';
}

// Refresh the participants list without redrawing the page.
function pUpd() {
  var ev = byId(S.part), l = document.getElementById("plist");
  if (!ev || !l) {
    return;
  }
  l.innerHTML = partList(ev);
  var a = parts(ev), c = document.getElementById("pcount");
  if (c) {
    c.textContent = a.length + " participants, " + a.filter(function(r) { return r.a; }).length + " checked in";
  }
}

// Draw the Participants screen (scan, add, list).
function partView() {
  var ev = byId(S.part);
  if (!ev) {
    return "";
  }
  var l = parts(ev), a = l.filter(function(r) { return r.a; }).length;
  return '<button class="back" data-go="more">‹ Back</button><h2 style="margin-bottom:4px">' + esc(ev.t) +
      '</h2><p class="sub" style="margin-bottom:12px" id="pcount">' + l.length + ' participants, ' + a +
      ' checked in</p><button class="btn full" data-act="pscan">Scan tickets or IDs with camera</button><video id="vid" playsinline muted style="width:100%;border-radius:14px;background:#000;max-height:240px;display:none;margin-top:10px"></video><p class="sub" id="scmsg" style="margin:8px 0"></p>' +
      inp("t-c", "Or paste a ticket or ID code", "text") +
      '<button class="btn ghost full" style="margin-top:0!important" data-act="tkv">Verify ticket</button><div class="h3">Participants</div><div id="plist">' +
      partList(ev) + '</div><div class="h3">Add a walk-in</div>' + inp("w-n", "Name", "text") +
      inp("w-e", "Email", "email") +
      '<button class="btn ghost full" style="margin-top:0!important" data-act="walk">Add and check in</button><button class="btn ghost full" style="margin-top:0!important" data-act="csv">Copy attendance list</button>' +
      (S.csv ? '<textarea readonly rows="5">' + esc(S.csv) + '</textarea>' : '');
}

// Add or find a participant record.
function addPart(ev, em, nm) {
  var r = RG.filter(function(g) {
    return g.eid === ev.id && g.em === em && g.sid === P.sid;
  })[0];
  if (!r) {
    r = {
      sid: P.sid,
      eid: ev.id,
      em: em.slice(0, 80),
      nm: nm.slice(0, 40),
      a: 0,
      r: 0,
      c: ""
    };
    RG.push(r);
  }
  return r;
}

// Open the camera and look for QR codes.
async function startScan() {
  stopScan();
  var m = document.getElementById("scmsg");
  if (!m) {
    return;
  }
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices) {
    m.textContent = "Camera scanning isn’t available here. Paste the ticket code instead.";
    return;
  }
  try {
    var det = new BarcodeDetector({ formats: ["qr_code"] });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    var v = document.getElementById("vid");
    if (!v || !S.pscan) {
      stopScan();
      return;
    }
    v.srcObject = stream;
    v.style.display = "block";
    await v.play();
    scanOn = true;
    m.textContent = "Point the camera at a participant’s QR code.";
    var last = "", lt = 0;
    (async function loop() {
      while (scanOn) {
        try {
          var r = await det.detect(v);
          if (r.length) {
            var raw = r[0].rawValue;
            if (raw !== last || Date.now() - lt > 4000) {
              last = raw;
              lt = Date.now();
              verifyTicket(raw);
            }
          }
        } catch (e) {}
        await new Promise(function(z) { setTimeout(z, 300); });
      }
    })();
  } catch (e) {
    m.textContent = "Couldn’t open the camera. Paste the ticket code instead.";
    stopScan();
  }
}

// Turn the camera off.
function stopScan() {
  scanOn = false;
  if (stream) {
    stream.getTracks().forEach(function(t) { t.stop(); });
    stream = null;
  }
}

// Check a scanned ticket or ID and record attendance.
function verifyTicket(t) {
  var ev = byId(S.part);
  if (!ev) {
    return false;
  }
  var p = String(t).trim().split("|");
  if (p.length !== 6 || p[0] !== "UNISYNC" || (p[1] !== "T" && p[1] !== "ID")) {
    toast("That isn’t a UniSync ticket or ID");
    return false;
  }
  var em = p[3].toLowerCase();
  if (p[1] === "T" && p[2] !== ev.id) {
    toast("This ticket is for a different event");
    return false;
  }
  if (p[5] !== chk(p[2] + "|" + em + (p[1] === "ID" ? "|" + p[4] : ""))) {
    toast(p[1] === "T" ? "This ticket isn’t valid" : "This ID isn’t valid");
    return false;
  }
  var r = addPart(ev, em, p[4]);
  if (r.a) {
    toast(p[4] + " is already checked in");
    return true;
  }
  r.a = Date.now();
  saveL();
  pUpd();
  toast("✓ " + p[4] + " checked in");
  return true;
}

// ======================================================================
// 2. Functions: School admin tools
// ======================================================================

// Save a new or edited event.
async function postEv() {
  var o = {
    sid: P.sid,
    t: gv("f-t"),
    c: gv("f-c"),
    d: gv("f-d"),
    s: gv("f-s"),
    e: gv("f-e"),
    v: gv("f-v"),
    o: gv("f-o"),
    x: gv("f-x"),
    by: U
  };
  if (!o.t || !o.d || !o.s || !o.e) {
    toast("Add a title, date, start and end time");
    return;
  }
  if (o.e <= o.s) {
    toast("End time must be after the start time");
    return;
  }
  o.t = o.t.slice(0, 100);
  o.v = (o.v || "Campus").slice(0, 120);
  o.o = (o.o || schName()).slice(0, 80);
  o.x = (o.x || "No description yet.").slice(0, 600);
  try {
    if (S.edit) {
      var ex = EV.filter(function(x) { return x.id === S.edit; })[0];
      if (ex) {
        Object.assign(
          ex,
          {
            t: o.t,
            c: o.c,
            d: o.d,
            s: o.s,
            e: o.e,
            v: o.v,
            o: o.o,
            x: o.x,
            u: Date.now()
          }
        );
        saveL();
      }
      S.edit = null;
    } else {
      await wadd("events", o);
    }
    sync();
    S.form = false;
    S.tab = "cal";
    S.sel = o.d;
    var d = pd(o.d);
    S.vm = new Date(d.getFullYear(), d.getMonth(), 1);
    render();
    toast("Event saved");
  } catch (e) {
    toast("Couldn’t post the event. Check your access and try again.");
  }
}

// Delete an event.
async function delEv(id) {
  try {
    await wdel(id);
    toast("Event deleted");
  } catch (e) {
    toast("Couldn’t delete the event");
  }
}

// Fill the form with an event's values when editing.
function fillEdit() {
  var e = byId(S.edit);
  if (!e) {
    return;
  }
  [
    ["f-t", "t"],
    ["f-c", "c"],
    ["f-d", "d"],
    ["f-s", "s"],
    ["f-e", "e"],
    ["f-v", "v"],
    ["f-o", "o"],
    ["f-x", "x"]
  ].forEach(function(p) {
    var el = document.getElementById(p[0]);
    if (el) {
      el.value = e[p[1]];
    }
  });
}

// Make the code a student sends to their school.
function actCode() {
  var l = E.filter(function(x) { return GO[x.id]; }).map(function(x) {
    var g = GO[x.id];
    return { k: ek(x), a: g.a || 0, r: g.r || 0, c: (g.c || "").slice(0, 300) };
  });
  return btoa(
    unescape(
      encodeURIComponent(JSON.stringify({ v: 1, t: "act", sid: P.sid, em: A.email, nm: A.name, r: l }))
    )
  );
}

// Draw the box for pasting a student activity code.
function actBox() {
  return '<p class="sub" style="margin:16px 0 6px">Import student activity (registrations, attendance, ratings)</p><textarea id="imp2" rows="3" placeholder="Paste a student activity code"></textarea><button class="btn ghost full" style="margin-top:0" data-act="impact">Import activity</button>';
}

// Read a student activity code (registrations, ratings).
function impAct() {
  try {
    var j = JSON.parse(decodeURIComponent(escape(atob(gv("imp2").replace(/\s/g, "")))));
    if (!j || j.v !== 1 || j.t !== "act" || j.sid !== P.sid || !Array.isArray(j.r) || typeof j.em !== "string") {
      throw 0;
    }
    var em = j.em.slice(0, 80).toLowerCase(), nm = String(j.nm || "").slice(0, 40), n = 0;
    j.r.slice(0, 200).forEach(function(x) {
      if (!x || typeof x.k !== "string" || !E.some(function(e) { return e.id === x.k; })) {
        return;
      }
      RG = RG.filter(function(g) {
        return !(g.sid === P.sid && g.eid === x.k && g.em === em);
      });
      RG.push(
        {
          sid: P.sid,
          eid: x.k,
          em: em,
          nm: nm,
          a: +x.a || 0,
          r: Math.min(5, Math.max(0, Math.round(+x.r || 0))),
          c: String(x.c || "").slice(0, 300)
        }
      );
      n++;
    });
    saveL();
    render();
    toast("Imported " + n + " registrations from " + nm);
  } catch (e) {
    toast("That code isn’t valid for your school");
  }
}

// Save a new announcement.
async function postAnn() {
  var t = gv("n-t"), x = gv("n-x");
  if (!t || !x) {
    toast("Add a title and a message");
    return;
  }
  try {
    await wadd("ann", { sid: P.sid, t: t.slice(0, 100), x: x.slice(0, 800), d: ymd(new Date()) });
    S.form = false;
    S.tab = "home";
    render();
    toast("Announcement posted");
  } catch (e) {
    toast("Couldn’t post the announcement");
  }
}

// Draw the 'Post an event' and 'Post an announcement' forms.
function form() {
  if (S.form === "ann") {
    return '<button class="back" data-go="more">‹ Back</button><h2 style="margin-bottom:12px">Post an announcement</h2>' +
        inp("n-t", "Title", "text") +
        '<textarea id="n-x" rows="5" placeholder="Write your announcement" aria-label="Message"></textarea><button class="btn full" data-act="postann">Post announcement</button>';
  }
  return '<button class="back" data-go="more">‹ Back</button><h2 style="margin-bottom:12px">' +
      (S.edit ? "Edit event" : "Post an event") + '</h2>' + inp("f-t", "Event title", "text") +
      '<select id="f-c" aria-label="Category">' +
      Object.keys(COL).map(function(c) { return '<option>' + c + '</option>'; }).join("") +
      '</select><p class="sub">Date</p>' + inp("f-d", "", "date") +
      '<div style="display:flex;gap:10px"><div style="flex:1"><p class="sub">Starts</p>' +
      inp("f-s", "", "time") + '</div><div style="flex:1"><p class="sub">Ends</p>' +
      inp("f-e", "", "time") + '</div></div>' + inp("f-v", "Venue", "text") +
      inp("f-o", "Organizer (optional)", "text") +
      '<textarea id="f-x" rows="4" placeholder="Describe the event" aria-label="Description"></textarea><button class="btn full" data-act="post">' +
      (S.edit ? "Save changes" : "Post event") + '</button>';
}

// Draw the dashboard numbers and category chart.
function statsHtml() {
  var up = E.filter(function(x) { return x.d >= TD; }).length,
      rg = RG.filter(function(r) { return P && r.sid === P.sid; }),
      cn = {},
      mx = 1;
  Object.keys(COL).forEach(function(c) {
    cn[c] = E.filter(function(x) { return x.c === c; }).length;
    if (cn[c] > mx) {
      mx = cn[c];
    }
  });
  var st = [
    [E.length, "Events"],
    [up, "Upcoming"],
    [rg.length, "Registered"],
    [rg.filter(function(r) { return r.a; }).length, "Attended"]
  ];
  return '<div class="stats">' +
      st.map(function(q) {
    return '<div class="stat"><b>' + q[0] + '</b><span>' + q[1] + '</span></div>';
  }).join("") + '</div>' +
      (E.length
    ? '<div class="card" style="margin-bottom:14px;padding:14px 16px"><div class="h3" style="margin:0 0 6px">Events by category</div>' +
        Object.keys(COL).filter(function(c) { return cn[c]; }).map(function(c) {
      return '<div class="bar"><span style="width:96px">' + c + '</span><i><u style="width:' +
          Math.round(cn[c] / mx * 100) + '%;background:' + COL[c] +
          '"></u></i><b style="color:var(--text)">' + cn[c] + '</b></div>';
    }).join("") + '</div>'
    : '');
}

// Draw the top of More: my school, dashboard, events and sign out.
function account() {
  var s = '<h2 style="margin-bottom:4px">' + (isAdm() ? 'Manage your school' : 'My school') +
      '</h2><p class="sub" style="margin-bottom:14px">' + esc(P.name) + ' at ' + esc(schName()) +
      '</p><button class="btn ghost full" data-go="id" style="margin-top:0!important;margin-bottom:14px">🪪 My ID</button>';
  if (isAdm()) {
    s += statsHtml() +
        '<button class="btn full" style="margin-top:0!important" data-act="new">＋ Post an event</button><div class="acts2"><button class="btn ghost" data-act="newann">📣 Announcement</button><button class="btn ghost" data-act="exp">🔗 Share events code</button></div>' +
        (S.code
      ? '<textarea readonly id="codebox" rows="3" style="margin-top:10px">' + S.code + '</textarea>'
      : '') + '<details class="dt"><summary>Import student activity</summary><p class="sub" style="margin-bottom:8px">Paste a code sent by a student to add their registrations, attendance and ratings.</p><textarea id="imp2" rows="3" placeholder="Paste a student activity code"></textarea><button class="btn ghost full" style="margin-top:0!important" data-act="impact">Import activity</button></details>' +
        '<div class="h3">Your events</div><div class="egrid">' +
        (E.length
      ? sorted(E).map(function(x) {
        var c = S.delc === x.id;
        return '<div class="row" style="flex-wrap:wrap"><div class="grow"><h4>' + esc(x.t) +
            '</h4><div class="meta">' + fdate(x.d) + evStat(x) +
            '</div></div><div class="rowacts"><button class="pill" data-edit="' + esc(x.id) +
            '">Edit</button><button class="pill" data-part="' + esc(x.id) +
            '">Participants</button><button class="pill' + (c ? ' on' : '') + '" data-del="' + esc(x.id) +
            '">' + (c ? 'Tap again to delete' : 'Delete') + '</button></div></div>';
      }).join("")
      : '<p class="empty">No events yet. Post your first one.</p>') + '</div>' + '<div class="h3">Your announcements</div>' +
        (annList().length
      ? annList().map(function(x) {
        var c = S.delc === x.id;
        return '<div class="row"><div class="grow"><h4>' + esc(x.t) + '</h4><div class="meta">' + fdate(x.d) +
            '</div></div><button class="pill' + (c ? ' on' : '') + '" data-del="' + esc(x.id) + '">' +
            (c ? 'Tap again to delete' : 'Delete') + '</button></div>';
      }).join("")
      : '<p class="empty">No announcements yet.</p>');
  } else {
    s += '<select id="sw" aria-label="School">' + schOpts(P.sid) +
        '</select><button class="btn ghost full" style="margin-top:0!important" data-act="sw">Switch school</button>' +
        impBox();
  }
  return s +
      '<div class="acts2" style="margin-top:20px"><button class="btn ghost" data-act="out">Sign out</button><button class="btn ghost" data-act="wipe">' +
      (S.delacc ? 'Tap again to confirm' : 'Delete my data') + '</button></div>';
}

// ======================================================================
// 2. Functions: Announcements and notifications
// ======================================================================

// Add a notification to the list.
function addNt(k, x) {
  NT.push(
    {
      id: Date.now() + Math.random().toString(36).slice(2, 5),
      t: Date.now(),
      k: k,
      x: String(x).slice(0, 300),
      r: 0
    }
  );
  saveNt();
}

// Draw the Notifications screen.
function notif() {
  var l = NT.slice().reverse(),
      ic = { change: "🔄", ann: "📣", remind: "⏰" },
      up = sorted(E.filter(function(x) { return S.rem[x.id] != null && x.d >= TD; }));
  return '<h2 style="margin-bottom:12px">Notifications</h2>' +
      (l.length
    ? l.map(function(n) {
      return '<div class="row" style="align-items:flex-start"><div class="ico" style="background:var(--panel2)">' +
          (ic[n.k] || "🔔") + '</div><div class="grow"><h4 style="font-size:13.5px;font-weight:600">' +
          esc(n.x) + '</h4><div class="meta">' + esc(new Date(n.t).toLocaleString()) +
          '</div></div></div>';
    }).join("")
    : '<p class="sub" style="margin-bottom:10px">No notifications yet. Schedule changes, announcements and reminders appear here.</p>') + '<div class="sec" style="margin-top:16px"><h3>Upcoming reminders</h3></div>' +
      (up.length
    ? up.map(function(x) { return row(x, 1); }).join("")
    : '<p class="sub">No reminders set. Register for an event to get one automatically.</p>');
}

// The announcements of the current school.
function annList() {
  return AN.filter(function(x) { return P && x.sid === P.sid; }).sort(function(a, b) { return a.d < b.d ? 1 : -1; });
}

// Draw the Announcements section on Home.
function annHtml() {
  var l = annList().slice(0, 3);
  if (!l.length) {
    return "";
  }
  return '<div class="sec" style="margin-top:18px"><h3>Announcements</h3></div>' +
      l.map(function(x) {
    return '<div class="row" style="display:block"><h4 style="margin:0 0 4px">' + esc(x.t) +
        '</h4><div class="meta">' + fdate(x.d) +
        '</div><p class="sub" style="margin-top:6px;font-size:13.5px">' + esc(x.x) + '</p></div>';
  }).join("");
}

// Runs every 30 seconds; shows reminders when they are due.
function tick() {
  var now = Date.now();
  Object.keys(S.rem).forEach(function(id) {
    var ev = byId(id);
    if (!ev) {
      return;
    }
    var p = ev.d.split("-"), h = ev.s.split(":");
    var at = new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]).getTime() - S.rem[id] * 60000;
    if (now >= at && now < at + 120000 && !fired[id]) {
      fired[id] = 1;
      var m = ev.t + " starts at " + tm(ev.s);
      addNt("remind", m);
      toast("🔔 " + m);
      try {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("UniSync", { body: m });
        }
      } catch (x) {}
    }
  });
}

// ======================================================================
// 2. Functions: Syncing with the server
// ======================================================================

// Sync a moment from now (waits so several changes go together).
function schedSync(now) {
  if (SYNC.applying || !API || !TOK) {
    return;
  }
  clearTimeout(SYNC.t);
  SYNC.t = setTimeout(function() { syncNow(); }, now ? 200 : 1500);
}

// Send one request to the server.
async function srv(m, p, b) {
  var ac = new AbortController(), t = setTimeout(function() { ac.abort(); }, 9000);
  try {
    var h = { "Content-Type": "application/json" };
    if (TOK) {
      h.Authorization = "Bearer " + TOK.t;
    }
    var r = await fetch(
      API + p,
      {
        method: m,
        headers: h,
        body: b ? JSON.stringify(b) : undefined,
        signal: ac.signal
      }
    ),
        d = null;
    try {
      d = await r.json();
    } catch (e) {}
    return { ok: r.ok, status: r.status, data: d };
  } finally {
    clearTimeout(t);
  }
}

// Sign in to the server and keep the token.
async function serverAuth(em, pw, nm) {
  if (!API || !navigator.onLine) {
    return { ok: false, status: 0 };
  }
  try {
    var r = await srv("POST", "/api/auth", { email: em, password: pw, name: nm });
    if (r.ok && r.data && r.data.token) {
      TOK = { t: r.data.token, email: em };
      LS.setItem("unisync-tok", JSON.stringify(TOK));
      if (ME && ME.email === em) {
        ME.v = 1;
        if (!ME.ph && okPh(r.data.photo)) {
          ME.ph = r.data.photo;
          if (S.step === "photo") {
            S.step = null;
          }
        }
        saveMe();
      }
      schedSync(true);
    }
    return {
      ok: r.ok,
      status: r.status,
      name: r.data && r.data.name,
      photo: r.data && r.data.photo
    };
  } catch (e) {
    return { ok: false, status: 0 };
  }
}

// Compare old and new events and create 'schedule changed' notices.
function notifyDiff(oe, ne, oa, na) {
  if (!oe.length) {
    return;
  }
  var om = {}, nk = {};
  oe.forEach(function(o) { om[ek(o)] = o; });
  ne.forEach(function(x) { nk[x.id] = 1; });
  ne.forEach(function(x) {
    var o = om[x.id];
    if (o && (GO[x.id] || SV[x.id]) && (o.d !== x.d || o.s !== x.s || o.e !== x.e || o.v !== x.v)) {
      addNt(
        "change",
        "Schedule change: " + x.t + " is now on " + fdate(x.d) + ", " + tm(x.s) + " – " + tm(x.e) + ", " +
            x.v
      );
    }
  });
  oe.forEach(function(o) {
    if ((GO[o.id] || SV[o.id]) && !nk[ek(o)]) {
      addNt("change", "Removed from the schedule: " + o.t);
    }
  });
  na.forEach(function(a) {
    if (!oa.some(function(b) { return b.id === a.id || (b.t === a.t && b.d === a.d); })) {
      addNt("ann", "New announcement: " + a.t);
    }
  });
}

// Take what the server sent and save it on this device.
function applyPull(d) {
  SYNC.applying = true;
  try {
    var sc = (d.schools || []).filter(function(q) {
      return q && typeof q.id === "string" && typeof q.n === "string";
    }),
        sids = sc.map(function(q) { return q.id; });
    var oe = EV.filter(function(x) { return sids.indexOf(x.sid) > -1; }),
        oa = AN.filter(function(x) { return sids.indexOf(x.sid) > -1; });
    var ev = (d.events || []).filter(okEv).map(function(x) {
      return {
        id: x.id,
        sid: x.sid,
        t: x.t,
        c: x.c,
        d: x.d,
        s: x.s,
        e: x.e,
        v: String(x.v || ""),
        o: String(x.o || ""),
        x: String(x.x || ""),
        u: +x.u || 0,
        n: +x.n || 0,
        rt: +x.rt || 0
      };
    });
    var an = (d.announcements || []).map(function(x) {
      return { id: x.id, sid: x.sid, t: x.t, x: x.x, d: x.d, u: +x.u || 0 };
    }).filter(okAn);
    oe.forEach(function(o) {
      if (o.k && o.id !== o.k && ev.some(function(x) { return x.id === o.k; })) {
        if (GO[o.id] && !GO[o.k]) {
          GO[o.k] = GO[o.id];
        }
        if (SV[o.id] && !SV[o.k]) {
          SV[o.k] = SV[o.id];
        }
        delete GO[o.id];
        delete SV[o.id];
      }
    });
    notifyDiff(oe, ev, oa, an);
    SCH = sc.map(function(q) {
      return { id: q.id, n: q.n.slice(0, 100), a: [String(q.admin || "")] };
    }).concat(SCH.filter(function(q) { return sids.indexOf(q.id) < 0; }));
    EV = EV.filter(function(x) { return sids.indexOf(x.sid) < 0; }).concat(ev);
    AN = AN.filter(function(x) { return sids.indexOf(x.sid) < 0; }).concat(an);
    RG = RG.filter(function(r) { return sids.indexOf(r.sid) < 0; }).concat(
      (d.regs || []).map(function(r) {
        return {
          sid: r.sid,
          eid: r.eid,
          em: r.em,
          nm: r.nm || "",
          a: +r.a || 0,
          r: +r.r || 0,
          c: String(r.c || "")
        };
      })
    );
    (d.mine || []).forEach(function(m) {
      var x = ev.filter(function(q) { return q.id === m.eid; })[0];
      if (!x) {
        return;
      }
      var g = GO[x.id];
      if (!g) {
        if (RT.indexOf(m.eid) > -1) {
          return;
        }
        g = GO[x.id] = { t: m.t || Date.now() };
      }
      if (m.a) {
        g.a = m.a;
      }
      if (m.r) {
        g.r = m.r;
      }
      if (m.c) {
        g.c = m.c;
      }
    });
    saveG();
    saveL();
    if (!P && A) {
      adminDetect();
    }
    sync();
  } finally {
    SYNC.applying = false;
  }
}

// Do a full sync: send my changes, then fetch the latest.
async function syncNow(manual) {
  if (!API || SYNC.busy) {
    return;
  }
  if (!navigator.onLine) {
    uiNet();
    return;
  }
  if (!TOK) {
    SYNC.msg = "Sign in to the server to sync.";
    return;
  }
  SYNC.busy = true;
  SYNC.st = "syncing";
  SYNC.msg = "";
  uiNet();
  try {
    if (ME && ME.pd && okPh(ME.ph)) {
      var pr = await srv("POST", "/api/profile", { photo: ME.ph });
      if (pr.ok) {
        ME.pd = 0;
        saveMe();
      }
    }
    var em = TOK.email,
        mine = SCH.filter(function(q) { return q.a.indexOf(em) > -1; }),
        ids = mine.map(function(q) { return q.id; }),
        regs = [];
    RG.filter(function(r) { return ids.indexOf(r.sid) > -1; }).forEach(function(r) {
      regs.push({ eid: r.eid, em: r.em, nm: r.nm, a: r.a || 0, t: 0 });
    });
    EV.forEach(function(x) {
      var g = GO[x.id];
      if (g && typeof g === "object") {
        regs.push(
          {
            eid: ek(x),
            em: em,
            nm: A ? A.name : "",
            r: g.r || 0,
            c: g.c || "",
            t: g.t || 0
          }
        );
      }
    });
    var body = {
      schools: mine.map(function(q) { return { id: q.id, n: q.n, u: q.u || 1 }; }),
      events: EV.filter(function(x) { return ids.indexOf(x.sid) > -1; }).map(function(x) {
        return {
          id: x.id,
          sid: x.sid,
          t: x.t,
          c: x.c,
          d: x.d,
          s: x.s,
          e: x.e,
          v: x.v,
          o: x.o,
          x: x.x,
          u: x.u || 1
        };
      }),
      announcements: AN.filter(function(x) { return ids.indexOf(x.sid) > -1; }).map(function(x) {
        return { id: x.id, sid: x.sid, t: x.t, x: x.x, d: x.d, u: x.u || 1 };
      }),
      deleted: TOMB.slice(),
      unreg: RT.slice(),
      regs: regs
    };
    var p = await srv("POST", "/api/push", body);
    if (p.status === 401) {
      TOK = null;
      LS.removeItem("unisync-tok");
      throw new Error("Please sign in to the server again.");
    }
    if (!p.ok) {
      throw new Error("The server returned an error (" + p.status + ").");
    }
    TOMB = [];
    RT = [];
    LS.setItem("unisync-tomb", "[]");
    LS.setItem("unisync-rt", "[]");
    var g = await srv("GET", "/api/sync");
    if (!g.ok || !g.data) {
      throw new Error("The server returned an error (" + g.status + ").");
    }
    applyPull(g.data);
    SYNC.last = Date.now();
    SYNC.st = "ok";
  } catch (e) {
    SYNC.st = "error";
    SYNC.msg = e && e.name === "AbortError"
      ? "The server took too long to answer."
      : (e && e.message && e.message.indexOf("fetch") < 0
        ? e.message
        : "Couldn’t reach the server.");
  }
  SYNC.busy = false;
  uiNet();
  if (!manual) {
    refresh();
  }
}

// Show or hide the Online / Offline notice at the top.
function uiNet() {
  var n = document.getElementById("net");
  if (!n) {
    return;
  }
  var t = "", c = "";
  if (!navigator.onLine) {
    t = "Offline mode: showing saved events";
    c = "off";
  } else if (API && SYNC.st === "error") {
    t = "Can’t reach the server. Showing saved events.";
    c = "off";
  } else if (API && SYNC.st === "syncing") {
    t = "Syncing…";
    c = "on";
  } else if (API && TOK && SYNC.last) {
    t = "Online: synced " +
        new Date(SYNC.last).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    c = "on";
  }
  n.textContent = t;
  n.className = "net " + c;
  n.hidden = !t;
}

// Draw the Server connection box in More.
function serverHtml() {
  var on = !!API;
  return '<h3 style="margin:20px 0 6px">Server connection</h3><p class="sub" style="margin-bottom:8px">' +
      (on
    ? (TOK
      ? 'Connected. Events sync automatically when you are online and are kept on this device for offline use.'
      : 'Server address saved. Enter your password below to start syncing.')
    : 'Not connected. UniSync is working offline on this device.') + '</p>' + (on && ME && !ME.v ? verifyHtml() : '') +
      inp("api-u", "Server address, for example https://unisync.myschool.edu.ph", "text") +
      (on && !TOK && A
    ? '<div class="pw">' + inp("api-p", "Your UniSync password", "password") +
        '<button type="button" class="pwb" data-pw="api-p" aria-label="Show password">Show</button></div>'
    : '') + '<button class="btn full" data-act="apisave">Save and sync</button>' +
      (on
    ? '<button class="btn ghost full" style="margin-top:0" data-act="syncnow">Sync now</button><p class="sub" style="margin-top:8px">' +
        (SYNC.last ? 'Last synced ' + esc(new Date(SYNC.last).toLocaleString()) : 'Not synced yet') +
        (SYNC.msg ? '. ' + esc(SYNC.msg) : '') + '</p>'
    : '');
}

// Start-up for syncing: find the server and start the timers.
async function startNet() {
  API = LS.getItem("unisync-api") || "";
  try {
    TOK = JSON.parse(LS.getItem("unisync-tok") || "null");
  } catch (e) {
    TOK = null;
  }
  try {
    TOMB = JSON.parse(LS.getItem("unisync-tomb") || "[]") || [];
    RT = JSON.parse(LS.getItem("unisync-rt") || "[]") || [];
  } catch (e) {
    TOMB = [];
    RT = [];
  }
  window.addEventListener("online", function() {
    uiNet();
    schedSync(true);
  });
  window.addEventListener("offline", uiNet);
  if (!API && /^https?:$/.test(location.protocol)) {
    API = location.origin;
    try {
      var r = await srv("GET", "/api/ping");
      if (r.ok && r.data && r.data.app === "unisync") {
        LS.setItem("unisync-api", API);
      } else {
        API = "";
      }
    } catch (e) {
      API = "";
    }
  }
  uiNet();
  syncNow();
  setInterval(
    function() {
      if (!document.hidden) {
        syncNow();
      }
    },
    60000
  );
}

// ======================================================================
// 2. Functions: Drawing the app
// ======================================================================

// Redraw after data changed, unless the person is typing.
function refresh() {
  sync();
  var a = document.activeElement;
  if (S.pscan) {
    return;
  }
  if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) {
    if (S.ob === "student" && A && !P && a.id === "ob-n") {
      var v0 = a.value;
      render();
      var n2 = document.getElementById("ob-n");
      if (n2) {
        n2.value = v0;
        n2.focus();
      }
    }
    return;
  }
  render();
}

// Draw the current screen. Called after almost every change.
function render() {
  var v = document.getElementById("v"), n = document.getElementById("nav");
  if (LIVE && (!A || !P || S.step)) {
    v.innerHTML = '<div class="wrap">' +
        (!A
      ? (S.rst ? resetView() : auth())
      : S.step === "otp"
      ? otpView()
      : S.step === "photo"
      ? photoView()
      : onboard()) + '</div>';
    v.className = "narrow auth";
    fixOtp();
    n.style.display = "none";
    return;
  }
  n.style.display = "";
  v.innerHTML = '<div class="wrap">' +
      (S.part
    ? partView()
    : S.det
    ? (S.tk ? tkView() : detail())
    : S.form
    ? form()
    : S.tab === "home"
    ? home()
    : S.tab === "cal"
    ? cal()
    : S.tab === "mine"
    ? mine()
    : S.tab === "notif"
    ? notif()
    : S.tab === "id"
    ? idView()
    : S.tab === "search"
    ? search()
    : more()) + '</div>';
  v.className = (S.form || S.part || S.tk) ? "narrow" : "";
  if (!S.det) {
    v.scrollTop = 0;
  }
  if (S.form === true && S.edit) {
    fillEdit();
  }
  if (S.pscan && S.part) {
    startScan();
  } else {
    stopScan();
  }
  var au = document.getElementById("api-u");
  if (au && !au.value) {
    au.value = API;
  }
  uiNet();
  var T = [
    ["home", "🏠", "Home"],
    ["cal", "📅", "Calendar"],
    ["mine", "🎟️", "My Events"],
    ["search", "🔍", "Search"],
    ["more", "⋯", isAdm() ? "Manage" : "More"]
  ];
  n.innerHTML = T.map(function(t) {
    return '<button data-go="' + t[0] + '" class="' + (S.tab === t[0] && !S.det ? 'on' : '') + '"' +
        (S.tab === t[0] && !S.det ? ' aria-current="page"' : '') + '><span aria-hidden="true">' + t[1] +
        '</span>' + t[2] + '</button>';
  }).join("");
}

// ======================================================================
// 2. Functions: Install and error messages
// ======================================================================

// Draw the Install button when the browser allows it.
function installHtml() {
  return DEFER
    ? '<h3 style="margin:20px 0 6px">Install</h3><p class="sub" style="margin-bottom:8px">Add UniSync to your home screen or desktop. It opens like an app and works offline.</p><button class="btn full" style="margin-top:0!important" data-act="inst">⬇ Install UniSync</button>'
    : '';
}

// Show a friendly message when something unexpected fails.
function oops() {
  if (Date.now() - lastErr > 5000) {
    lastErr = Date.now();
    try {
      toast("Something went wrong. Please try again.");
    } catch (e) {}
  }
}

// ======================================================================
// 3. Taps and typing
// ======================================================================
// The click listener below is the "controller" of the app. Every button in the HTML has a
// data-... attribute (data-go, data-act, data-ev, ...). When a button is tapped, the matching
// "else if" branch runs, changes the app's memory, and then render() draws the screen again.
// To add a new button: put data-act="myaction" on it and add an "else if (D.act === "myaction")" branch.

document.getElementById("app").addEventListener("click", function(e) {
  var b = e.target.closest("button");
  if (!b) {
    return;
  }
  var D = b.dataset;
  if (D.go) {
    if (D.go === "notif") {
      NT.forEach(function(n) { n.r = 1; });
      saveNt();
    }
    S.tab = D.go;
    S.det = null;
    S.form = false;
    S.edit = null;
    S.delacc = false;
    S.part = null;
    S.pscan = false;
    S.tk = false;
    S.csv = "";
  } else if (D.ev) {
    S.det = D.ev;
  } else if (D.back) {
    S.det = null;
  } else if (D.day) {
    S.sel = D.day;
    var d = pd(D.day);
    if (d.getMonth() !== S.vm.getMonth()) {
      S.vm = new Date(d.getFullYear(), d.getMonth(), 1);
    }
  } else if (D.mo) {
    S.vm = new Date(S.vm.getFullYear(), S.vm.getMonth() + +D.mo, 1);
  } else if (D.cat) {
    S.cat = D.cat;
  } else if (D.rem === "on") {
    var o = +document.getElementById("ro").value;
    S.rem[S.det] = o;
    save();
    try {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
    } catch (x) {}
    toast("Reminder set for " + rl(o));
  } else if (D.rem === "off") {
    delete S.rem[S.det];
    save();
    toast("Reminder removed");
  } else if (D.share) {
    var ev = byId(S.det), tx = ev.t + " – " + fdate(ev.d) + ", " + tm(ev.s) + " at " + ev.v;
    if (navigator.share) {
      navigator.share({ title: ev.t, text: tx }).catch(function() {});
    } else {
      try {
        navigator.clipboard.writeText(tx).then(function() { toast("Event details copied"); }, function() { toast(tx); });
      } catch (x) {
        toast(tx);
      }
    }
  } else if (D.ob) {
    S.ob = D.ob === "back" ? null : D.ob;
  } else if (D.act === "join") {
    var nm = gv("ob-n") || (A && A.name), si = gv("ob-s");
    if (!nm || !si) {
      toast("Enter your name and choose a school");
      return;
    }
    P = { role: "student", name: nm.slice(0, 40), sid: si };
    saveP();
    sync();
    S.ob = null;
  } else if (D.act === "reg") {
    regSchool();
    return;
  } else if (D.act === "post") {
    postEv();
    return;
  } else if (D.act === "sw") {
    var s2 = gv("sw");
    if (s2) {
      P.sid = s2;
      saveP();
      sync();
      toast("School changed");
    }
  } else if (D.act === "out") {
    P = null;
    saveP();
    A = null;
    U = null;
    TOK = null;
    LS.removeItem("unisync-tok");
    S.ob = null;
    S.tab = "home";
    S.code = "";
    try {
      LS.removeItem("unisync-sess");
    } catch (x) {}
    sync();
  } else if (D.act === "new") {
    S.form = true;
    S.edit = null;
  } else if (D.edit) {
    S.edit = D.edit;
    S.form = true;
  } else if (D.act === "go") {
    var g0 = GO[S.det];
    if (g0 && g0.a) {
      toast("You already attended this event");
    } else if (g0) {
      delete GO[S.det];
      RT.push(ek(byId(S.det)));
      LS.setItem("unisync-rt", JSON.stringify(RT.slice(-200)));
    } else {
      GO[S.det] = { t: Date.now() };
      RT = RT.filter(function(q) { return q !== ek(byId(S.det)); });
      if (S.rem[S.det] == null) {
        S.rem[S.det] = 60;
        save();
        try {
          if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission();
          }
        } catch (x) {}
      }
      toast("Registered. A reminder is set for 1 hour before.");
    }
    saveG();
  } else if (D.part) {
    S.part = D.part;
    S.pscan = false;
    S.csv = "";
  } else if (D.pw) {
    var pi = document.getElementById(D.pw);
    if (pi) {
      var sh = pi.type === "password";
      pi.type = sh ? "text" : "password";
      b.textContent = sh ? "Hide" : "Show";
      b.setAttribute("aria-label", sh ? "Hide password" : "Show password");
    }
    return;
  } else if (D.act === "otpok") {
    verOtp(gv("o-c"));
    return;
  } else if (D.act === "otprs") {
    resendOtp();
    return;
  } else if (D.act === "otpskip") {
    S.step = (ME && !ME.ph) ? "photo" : null;
    toast("You can verify your email later in More.");
  } else if (D.act === "vreq") {
    var vp = (document.getElementById("v-p") || {}).value;
    if (!vp) {
      toast("Enter your password");
      return;
    }
    (async function() {
      await startOtp(A.email, vp, A.name);
      render();
    })();
    return;
  } else if (D.act === "phcam") {
    document.getElementById("ph-cam").click();
    return;
  } else if (D.act === "phfile") {
    document.getElementById("ph-file").click();
    return;
  } else if (D.act === "phok") {
    if (S.tmpPh) {
      ME.ph = S.tmpPh;
      ME.pd = 1;
      saveMe();
      S.tmpPh = "";
      S.step = null;
      schedSync(true);
      toast("Photo saved");
    } else if (ME && ME.ph) {
      S.step = null;
    } else {
      toast("Add a photo first");
      return;
    }
  } else if (D.act === "phcancel") {
    S.tmpPh = "";
    S.step = null;
  } else if (D.act === "phchg") {
    S.tmpPh = "";
    S.step = "photo";
  } else if (D.act === "idpng") {
    idPng();
    return;
  } else if (D.act === "rstgo") {
    S.rst = { stage: 1, email: "" };
  } else if (D.act === "rstback") {
    S.rst = null;
  } else if (D.act === "rstreq") {
    rstReq(gv("r-e").toLowerCase());
    return;
  } else if (D.act === "rstreq2") {
    rstReq(S.rst && S.rst.email, true);
    return;
  } else if (D.act === "rstok") {
    rstOk();
    return;
  } else if (D.act === "inst") {
    if (DEFER) {
      DEFER.prompt();
      DEFER = null;
    }
    render();
    return;
  } else if (D.theme) {
    setTheme(D.theme);
  } else if (D.act === "apisave") {
    var u0 = gv("api-u").replace(/\/+$/, "");
    if (u0 && !/^https?:\/\/[^\s]+$/.test(u0)) {
      toast("Enter an address that starts with http:// or https://");
      return;
    }
    API = u0;
    LS.setItem("unisync-api", API);
    var pw0 = (document.getElementById("api-p") || {}).value;
    (async function() {
      if (API && !TOK && A && pw0) {
        var r0 = await serverAuth(A.email, pw0, A.name);
        if (!r0.ok) {
          toast(
            r0.status === 401
              ? "That password doesn’t match your server account"
              : "Couldn’t connect to the server"
          );
        }
      }
      await syncNow(true);
      render();
    })();
    return;
  } else if (D.act === "syncnow") {
    syncNow(true).then(function() { render(); });
    return;
  } else if (D.act === "pscan") {
    S.pscan = true;
  } else if (D.act === "tkv") {
    verifyTicket(gv("t-c"));
    var ti = document.getElementById("t-c");
    if (ti) {
      ti.value = "";
    }
    return;
  } else if (D.ci) {
    var ev1 = byId(S.part),
        r1 = ev1 && RG.filter(function(g) {
      return g.eid === ev1.id && g.em === D.ci && g.sid === P.sid;
    })[0];
    if (r1) {
      r1.a = r1.a ? 0 : Date.now();
      saveL();
      pUpd();
    }
    return;
  } else if (D.act === "walk") {
    var ev2 = byId(S.part), wn = gv("w-n"), we = gv("w-e").toLowerCase();
    if (!ev2 || !wn || !/^\S+@\S+\.\S+$/.test(we)) {
      toast("Enter a name and a valid email");
      return;
    }
    var r2 = addPart(ev2, we, wn);
    if (!r2.a) {
      r2.a = Date.now();
    }
    saveL();
    pUpd();
    document.getElementById("w-n").value = "";
    document.getElementById("w-e").value = "";
    toast("✓ " + wn + " checked in");
    return;
  } else if (D.act === "csv") {
    var ev3 = byId(S.part);
    S.csv = ["Name,Email,Checked in,Rating"].concat(
      parts(ev3).map(function(r) {
        return [r.nm, r.em, r.a ? new Date(r.a).toLocaleString() : "No", r.r || ""].map(function(q) { return '"' + String(q).replace(/"/g, '""') + '"'; }).join(",");
      })
    ).join("\n");
    try {
      navigator.clipboard.writeText(S.csv).then(function() { toast("Attendance list copied"); }, function() { toast("Copy the list below"); });
    } catch (x) {
      toast("Copy the list below");
    }
  } else if (D.act === "tkc") {
    S.tkc = true;
    try {
      navigator.clipboard.writeText(tkText(byId(S.det))).then(function() { toast("Ticket code copied"); }, function() { toast("Copy the code below"); });
    } catch (x) {
      toast("Copy the code below");
    }
  } else if (D.act === "sv") {
    if (SV[S.det]) {
      delete SV[S.det];
    } else {
      SV[S.det] = 1;
    }
    saveG();
  } else if (D.act === "tk") {
    S.tk = true;
  } else if (D.act === "tkx") {
    S.tk = false;
  } else if (D.act === "noop") {} else if (D.rate) {
    var g1 = gr(S.det), cb = document.getElementById("fb-c");
    if (cb) {
      g1.c = cb.value.slice(0, 300);
    }
    g1.r = +D.rate;
    saveG();
  } else if (D.act === "fb") {
    var g2 = gr(S.det), cb2 = document.getElementById("fb-c");
    if (cb2) {
      g2.c = cb2.value.slice(0, 300);
    }
    saveG();
    toast("Thanks for your feedback");
    return;
  } else if (D.act === "act") {
    S.actc = actCode();
    try {
      navigator.clipboard.writeText(S.actc).then(function() { toast("Code copied. Give it to your school admin."); }, function() { toast("Copy the code below"); });
    } catch (x) {
      toast("Copy the code below");
    }
  } else if (D.act === "impact") {
    impAct();
    return;
  } else if (D.act === "wipe") {
    if (S.delacc) {
      wipe();
    } else {
      S.delacc = true;
    }
  } else if (D.act === "newann") {
    S.form = "ann";
  } else if (D.act === "postann") {
    postAnn();
    return;
  } else if (D.act === "ics") {
    addCal();
    return;
  } else if (D.act === "signup") {
    doAuth(true);
    return;
  } else if (D.act === "signin") {
    doAuth(false);
    return;
  } else if (D.act === "exp") {
    S.code = mkCode();
    try {
      navigator.clipboard.writeText(S.code).then(function() { toast("Code copied. Send it to your students."); }, function() { toast("Copy the code below"); });
    } catch (x) {
      toast("Copy the code below");
    }
  } else if (D.act === "imp") {
    impCode();
    return;
  } else if (D.del) {
    if (S.delc === D.del) {
      delEv(D.del);
      S.delc = null;
    } else {
      S.delc = D.del;
    }
  } else {
    return;
  }
  render();
});

document.getElementById("app").addEventListener("change", function(e) {
  var t = e.target;
  if (t && (t.id === "ph-cam" || t.id === "ph-file")) {
    procPhoto(t.files && t.files[0]);
    t.value = "";
  }
});

document.getElementById("app").addEventListener("keydown", function(e) {
  if (e.key !== "Enter" || e.isComposing) {
    return;
  }
  var t = e.target;
  if (!t || t.tagName !== "INPUT" || t.id === "q") {
    return;
  }
  if (t.id === "n-t") {
    var nx = document.getElementById("n-x");
    if (nx) {
      e.preventDefault();
      nx.focus();
    }
    return;
  }
  var m = { "t-c": "tkv", "w-n": "walk", "w-e": "walk" },
      btn = document.querySelector(m[t.id] ? '[data-act="' + m[t.id] + '"]' : '#v button.btn:not(.ghost)[data-act]');
  if (btn) {
    e.preventDefault();
    btn.click();
  }
});

document.getElementById("app").addEventListener("input", function(e) {
  if (e.target.id === "q") {
    S.q = e.target.value;
    var q = S.q.toLowerCase();
    document.getElementById("res").innerHTML = resHtml(
      sorted(
        E.filter(function(x) {
          return (S.cat === "All" || x.c === S.cat) && (!q || (x.t + " " + x.v + " " + x.o + " " + x.c).toLowerCase().indexOf(q) > -1);
        })
      )
    );
  }
});

window.addEventListener("beforeinstallprompt", function(e) {
  e.preventDefault();
  DEFER = e;
  if (S.tab === "more" && A) {
    render();
  }
});

window.addEventListener("appinstalled", function() {
  DEFER = null;
  toast("UniSync was installed");
});

window.addEventListener("error", function(e) {
  if (e.error) {
    oops();
  }
});

window.addEventListener("unhandledrejection", oops);

// ======================================================================
// 4. Start-up
// ======================================================================
// Wait until the saved data is loaded, then start. (Also: reminders timer and offline support.)

setInterval(tick, 30000);

tick();

LS.ready.then(function() {
  localInit();
  render();
  startNet();
});

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register("sw.js").catch(function() {});
}

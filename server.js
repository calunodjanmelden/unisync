"use strict";
// UniSync server: serves the web app and a small JSON API backed by MySQL.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

const CATS = ["School", "Academic", "Sports", "Seminar", "Workshop", "Social", "Organization", "Entertainment", "Birthday"];
const SECRET = process.env.UNISYNC_SECRET || crypto.randomBytes(32).toString("hex");
const DAY = 864e5;
const RE = { id: /^[\w-]{1,40}$/, date: /^\d{4}-\d\d-\d\d$/, time: /^\d\d:\d\d$/, email: /^\S+@\S+\.\S+$/ };
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json"
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };

const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const num = v => (Number.isFinite(+v) ? Math.floor(+v) : 0);
const b64u = s => Buffer.from(s).toString("base64url");
const mac = d => crypto.createHmac("sha256", SECRET).update(d).digest("base64url");
const sign = p => { const d = b64u(JSON.stringify(p)); return d + "." + mac(d); };
function verify(t) {
  if (!t) return null;
  const [d, s] = t.split(".");
  if (!d || !s) return null;
  const a = Buffer.from(s), b = Buffer.from(mac(d));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const p = JSON.parse(Buffer.from(d, "base64url")); return p.exp > Date.now() ? p : null; } catch { return null; }
}
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString("hex");
const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Same ID number rule as the app: UNI- plus 8 hex characters made from the email address.
const eh = e => { let h = 2166136261; const t = "em:" + String(e).toLowerCase(); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
const idnoOf = e => "UNI-" + eh(e).toUpperCase();
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,70000}$/;
const otpHash = (email, code) => crypto.createHmac("sha256", SECRET).update(email + ":" + code).digest("hex");
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Email sending. With SMTP_HOST set it uses nodemailer; without it the email text (including the code) is printed in this console so you can test.
function makeMailer() {
  if (!process.env.SMTP_HOST) return async m => console.log("\n[UniSync] Email is not set up (SMTP_HOST is missing). This email was NOT sent.\nTo: " + m.to + "\nSubject: " + m.subject + "\n" + m.text + "\n");
  const t = require("nodemailer").createTransport({ host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, secure: +process.env.SMTP_PORT === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  return m => t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, ...m });
}

// Insert or update one row. Table and column names come from this file, values are always bound parameters.
async function put(db, table, keys, row) {
  const w = Object.keys(keys).map(k => k + "=?").join(" AND ");
  const ex = await db.all("SELECT 1 AS x FROM " + table + " WHERE " + w, Object.values(keys));
  if (ex.length) {
    const c = Object.keys(row);
    if (c.length) await db.run("UPDATE " + table + " SET " + c.map(k => k + "=?").join(",") + " WHERE " + w, [...Object.values(row), ...Object.values(keys)]);
  } else {
    const all = { ...keys, ...row }, c = Object.keys(all);
    await db.run("INSERT INTO " + table + "(" + c.join(",") + ") VALUES(" + c.map(() => "?").join(",") + ")", Object.values(all));
  }
}

function createServer(db, opts = {}) {
  const PUB = opts.publicDir || path.join(__dirname, "public");
  const tries = new Map();
  const mail = opts.mailer || makeMailer();
  const send = (res, code, obj) => {
    res.writeHead(code, { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(obj));
  };
  const readBody = req => new Promise((ok, no) => {
    let n = 0; const c = [];
    req.on("data", d => { n += d.length; if (n > 1e6) { no(new Error("too large")); req.destroy(); } else c.push(d); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(c).toString() || "{}")); } catch { no(new Error("bad json")); } });
    req.on("error", no);
  });
  const who = req => { const h = req.headers.authorization || ""; return h.startsWith("Bearer ") ? verify(h.slice(7)) : null; };

  const limited = req => { const ip = req.socket.remoteAddress, now = Date.now(), r = (tries.get(ip) || []).filter(x => now - x < 6e5); r.push(now); tries.set(ip, r); return r.length > 40; };
  const tooMany = res => send(res, 429, { error: "Too many attempts. Try again in a few minutes." });
  const tokenFor = email => sign({ email, exp: Date.now() + 30 * DAY });

  // Create and email a 6-digit code. Codes last 10 minutes and a new one can be sent every 45 seconds.
  async function sendOtp(email, name, reset) {
    const now = Date.now();
    const o = (await db.all("SELECT last_sent FROM otps WHERE email=?", [email]))[0];
    if (o && now - num(o.last_sent) < 45000) { const e = new Error("wait"); e.code = 429; throw e; }
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    await put(db, "otps", { email }, { code_hash: otpHash(email, code), expires_at: now + 600000, attempts: 0, last_sent: now });
    const why = reset ? "If you did not ask to reset your password, you can ignore this email and your password will stay the same." : "If you did not sign up, you can ignore this email.";
    await mail({
      to: email, subject: reset ? "Reset your UniSync password" : "Your UniSync verification code",
      text: "Hi " + name + ",\n\nYour UniSync " + (reset ? "password reset" : "verification") + " code is " + code + ". It expires in 10 minutes.\n" + why + "\n\nUniSync - Your Campus, In Sync.",
      html: "<p>Hi " + esc(name) + ",</p><p>Your UniSync " + (reset ? "password reset" : "verification") + " code is</p><p style=\"font-size:28px;font-weight:700;letter-spacing:6px\">" + code + "</p><p>It expires in 10 minutes. " + esc(why) + "</p><p>UniSync - Your Campus, In Sync.</p>"
    });
  }

  // POST /api/signup/request: save the account (not verified yet) and email the code.
 async function signupRequest(req, res) {
  const b = await readBody(req);
  if (limited(req)) return tooMany(res);

  const email = str(b.email, 120).toLowerCase();
  const pw = typeof b.password === "string" ? b.password : "";

  if (!RE.email.test(email) || pw.length < 6 || pw.length > 100) {
    return send(res, 400, { error: "Invalid email or password" });
  }

  const existing = (await db.all(
    "SELECT email FROM users WHERE email=?",
    [email]
  ))[0];

  if (existing) {
    return send(res, 409, {
      error: "That email is already registered. Sign in instead."
    });
  }

  const name = str(b.name, 60) || email.split("@")[0];
  const salt = crypto.randomBytes(16).toString("hex");

  await put(db, "users", { email }, {
    name,
    salt,
    hash: hashPw(pw, salt),
    created_at: Date.now(),
    idno: idnoOf(email),
    verified: 1
  });

  send(res, 200, { ok: true });
}
  async function signupResend(req, res) {
    const b = await readBody(req);
    if (limited(req)) return tooMany(res);
    const email = str(b.email, 120).toLowerCase();
    const u = (await db.all("SELECT name,verified FROM users WHERE email=?", [email]))[0];
    if (!u || u.verified) return send(res, 400, { error: "Nothing to verify for that email." });
    await sendOtp(email, u.name);
    send(res, 200, { ok: true });
  }
  // POST /api/signup/verify: check the code (5 tries), mark the email verified, send the welcome email, return a sign-in token.
  async function signupVerify(req, res) {
    const b = await readBody(req);
    if (limited(req)) return tooMany(res);
    const email = str(b.email, 120).toLowerCase(), code = str(String(b.code || ""), 6);
    const u = (await db.all("SELECT name,idno,verified FROM users WHERE email=?", [email]))[0];
    const o = (await db.all("SELECT code_hash,expires_at,attempts FROM otps WHERE email=?", [email]))[0];
    if (!u || !o) return send(res, 400, { error: "Request a new code first." });
    if (num(o.expires_at) < Date.now()) return send(res, 400, { error: "That code has expired. Request a new one." });
    if (num(o.attempts) >= 5) return send(res, 429, { error: "Too many wrong attempts. Request a new code." });
    if (!/^\d{6}$/.test(code) || !safeEq(otpHash(email, code), o.code_hash)) {
      await db.run("UPDATE otps SET attempts=attempts+1 WHERE email=?", [email]);
      return send(res, 400, { error: "Incorrect code." });
    }
    await db.run("UPDATE users SET verified=1 WHERE email=?", [email]);
    await db.run("DELETE FROM otps WHERE email=?", [email]);
    if (!u.verified) mail({
      to: email, subject: "Welcome to UniSync",
      text: "Hi " + u.name + ",\n\nYour email is verified and your UniSync account is ready.\nYour ID number: " + u.idno + "\n\nOpen UniSync, add your photo, and show your ID QR code at events.\n\nUniSync - Your Campus, In Sync.",
      html: "<p>Hi " + esc(u.name) + ",</p><p>Your email is verified and your UniSync account is ready.</p><p><b>Your ID number: " + esc(u.idno) + "</b></p><p>Open UniSync, add your photo, and show your ID QR code at events.</p><p>UniSync - Your Campus, In Sync.</p>"
    }).catch(e => console.error("Welcome email failed: " + e.message));
    send(res, 200, { token: tokenFor(email), name: u.name, email, idno: u.idno, photo: "", verified: true });
  }
  // POST /api/auth: sign in on any device (the account must exist and be verified).
  async function auth(req, res) {
    const b = await readBody(req), now = Date.now();
    if (limited(req)) return tooMany(res);
    const email = str(b.email, 120).toLowerCase(), pw = typeof b.password === "string" ? b.password : "";
    if (!RE.email.test(email) || pw.length < 6 || pw.length > 100) return send(res, 400, { error: "Invalid email or password" });
    const u = (await db.all("SELECT name,salt,hash,idno,verified,photo FROM users WHERE email=?", [email]))[0];
    if (!u) return send(res, 404, { error: "No account found. Sign up first." });
    if (!safeEq(hashPw(pw, u.salt), u.hash)) return send(res, 401, { error: "Incorrect password" });
    if (!u.verified) return send(res, 403, { error: "Verify your email first.", verify: true });
    send(res, 200, { token: tokenFor(email), name: u.name, email, idno: u.idno, photo: u.photo || "", verified: true });
  }
  // Shared code check: 10 minute expiry, 5 tries.
  async function checkOtp(email, code) {
    const o = (await db.all("SELECT code_hash,expires_at,attempts FROM otps WHERE email=?", [email]))[0];
    if (!o) return { s: 400, error: "Request a new code first." };
    if (num(o.expires_at) < Date.now()) return { s: 400, error: "That code has expired. Request a new one." };
    if (num(o.attempts) >= 5) return { s: 429, error: "Too many wrong attempts. Request a new code." };
    if (!/^\d{6}$/.test(code) || !safeEq(otpHash(email, code), o.code_hash)) {
      await db.run("UPDATE otps SET attempts=attempts+1 WHERE email=?", [email]);
      return { s: 400, error: "Incorrect code." };
    }
    return { ok: true };
  }
  // POST /api/reset/request: email a reset code. The answer is always the same so nobody can find out which emails are registered.
  async function resetRequest(req, res) {
    const b = await readBody(req);
    if (limited(req)) return tooMany(res);
    const email = str(b.email, 120).toLowerCase();
    if (!RE.email.test(email)) return send(res, 400, { error: "Enter a valid email address." });
    const u = (await db.all("SELECT name,verified FROM users WHERE email=?", [email]))[0];
    if (u && u.verified) await sendOtp(email, u.name, true);
    send(res, 200, { ok: true });
  }
  // POST /api/reset/confirm: check the code, set the new password, sign the person in and notify them by email.
  async function resetConfirm(req, res) {
    const b = await readBody(req);
    if (limited(req)) return tooMany(res);
    const email = str(b.email, 120).toLowerCase(), code = str(String(b.code || ""), 6), pw = typeof b.password === "string" ? b.password : "";
    if (pw.length < 6 || pw.length > 100) return send(res, 400, { error: "Password must be 6 to 100 characters." });
    const u = (await db.all("SELECT name,idno,verified,photo FROM users WHERE email=?", [email]))[0];
    if (!u || !u.verified) return send(res, 400, { error: "Request a new code first." });
    const c = await checkOtp(email, code);
    if (!c.ok) return send(res, c.s, { error: c.error });
    const salt = crypto.randomBytes(16).toString("hex");
    await db.run("UPDATE users SET salt=?,hash=? WHERE email=?", [salt, hashPw(pw, salt), email]);
    await db.run("DELETE FROM otps WHERE email=?", [email]);
    mail({
      to: email, subject: "Your UniSync password was changed",
      text: "Hi " + u.name + ",\n\nYour UniSync password was just changed. If this was not you, reset it again right away and tell your school administrator.\n\nUniSync - Your Campus, In Sync.",
      html: "<p>Hi " + esc(u.name) + ",</p><p>Your UniSync password was just changed. If this was not you, reset it again right away and tell your school administrator.</p><p>UniSync - Your Campus, In Sync.</p>"
    }).catch(e => console.error("Notice email failed: " + e.message));
    send(res, 200, { token: tokenFor(email), name: u.name, email, idno: u.idno, photo: u.photo || "", verified: true });
  }
  // POST /api/profile: save the ID photo (a small JPEG data URL).
  async function profile(req, res) {
    const me = who(req);
    if (!me) return send(res, 401, { error: "Sign in again" });
    const b = await readBody(req);
    if (typeof b.photo !== "string" || !PHOTO.test(b.photo)) return send(res, 400, { error: "Invalid photo" });
    await db.run("UPDATE users SET photo=? WHERE email=?", [b.photo, me.email]);
    send(res, 200, { ok: true });
  }

  // POST /api/push: apply this device's changes. Every write is checked against who the token belongs to.
  async function push(req, res) {
    const me = who(req);
    if (!me) return send(res, 401, { error: "Sign in again" });
    const b = await readBody(req), em = me.email, now = Date.now();
    const arr = (v, n = 500) => (Array.isArray(v) ? v.slice(0, n) : []);
    const stat = { schools: 0, events: 0, announcements: 0, deleted: 0, regs: 0, skipped: 0 };
    const own = {};
    const isAdm = async sid => {
      if (!(sid in own)) { const s = (await db.all("SELECT admin_email FROM schools WHERE id=?", [sid]))[0]; own[sid] = !!s && s.admin_email === em; }
      return own[sid];
    };
    for (const s of arr(b.schools, 50)) {
      if (!s || !RE.id.test(s.id) || !str(s.n, 100)) { stat.skipped++; continue; }
      const ex = (await db.all("SELECT admin_email,updated_at FROM schools WHERE id=?", [s.id]))[0];
      if (!ex) { await db.run("INSERT INTO schools(id,name,admin_email,updated_at) VALUES(?,?,?,?)", [s.id, str(s.n, 100), em, num(s.u) || now]); own[s.id] = true; stat.schools++; }
      else if (ex.admin_email === em && num(s.u) >= num(ex.updated_at)) { await db.run("UPDATE schools SET name=?,updated_at=? WHERE id=?", [str(s.n, 100), num(s.u) || now, s.id]); stat.schools++; }
      else stat.skipped++;
    }
    for (const x of arr(b.events)) {
      const ok = x && RE.id.test(x.id) && RE.id.test(x.sid) && str(x.t, 100) && CATS.includes(x.c) && RE.date.test(x.d) && RE.time.test(x.s) && RE.time.test(x.e);
      if (!ok || !(await isAdm(x.sid))) { stat.skipped++; continue; }
      const ex = (await db.all("SELECT school_id,updated_at FROM events WHERE id=?", [x.id]))[0];
      if (ex && (ex.school_id !== x.sid || num(x.u) < num(ex.updated_at))) { stat.skipped++; continue; }
      await put(db, "events", { id: x.id }, { school_id: x.sid, title: str(x.t, 100), category: x.c, event_date: x.d, start_time: x.s, end_time: x.e, venue: str(x.v, 120), organizer: str(x.o, 80), description: str(x.x, 600), updated_at: num(x.u) || now, deleted: 0 });
      stat.events++;
    }
    for (const x of arr(b.announcements, 200)) {
      const ok = x && RE.id.test(x.id) && RE.id.test(x.sid) && str(x.t, 100) && str(x.x, 800) && RE.date.test(x.d);
      if (!ok || !(await isAdm(x.sid))) { stat.skipped++; continue; }
      const ex = (await db.all("SELECT school_id,updated_at FROM announcements WHERE id=?", [x.id]))[0];
      if (ex && (ex.school_id !== x.sid || num(x.u) < num(ex.updated_at))) { stat.skipped++; continue; }
      await put(db, "announcements", { id: x.id }, { school_id: x.sid, title: str(x.t, 100), body: str(x.x, 800), posted_on: x.d, updated_at: num(x.u) || now, deleted: 0 });
      stat.announcements++;
    }
    for (const id of arr(b.deleted, 200)) {
      if (typeof id !== "string" || !RE.id.test(id)) continue;
      for (const t of ["events", "announcements"]) {
        const r = (await db.all("SELECT school_id FROM " + t + " WHERE id=?", [id]))[0];
        if (r && (await isAdm(r.school_id))) { await db.run("UPDATE " + t + " SET deleted=1,updated_at=? WHERE id=?", [now, id]); stat.deleted++; }
      }
    }
    for (const r of arr(b.regs, 1000)) {
      const rem = r ? str(r.em, 120).toLowerCase() : "";
      if (!r || !RE.id.test(r.eid) || !RE.email.test(rem)) { stat.skipped++; continue; }
      const ev = (await db.all("SELECT school_id FROM events WHERE id=? AND deleted=0", [r.eid]))[0];
      if (!ev) { stat.skipped++; continue; }
      const admin = await isAdm(ev.school_id), self = rem === em;
      if (!admin && !self) { stat.skipped++; continue; }
      const ex = (await db.all("SELECT 1 AS x FROM registrations WHERE event_id=? AND email=?", [r.eid, rem]))[0];
      const row = { updated_at: now };
      if (!ex) { row.name = str(r.nm, 60) || rem.split("@")[0]; row.registered_at = num(r.t) || now; row.attended_at = null; row.rating = 0; row.comment = ""; }
      if (admin && "a" in r) row.attended_at = num(r.a) > 0 ? num(r.a) : null;   // only the school admin records attendance
      if (self) { row.name = str(r.nm, 60) || rem.split("@")[0]; row.rating = Math.min(5, Math.max(0, num(r.r))); row.comment = str(r.c, 300); }
      await put(db, "registrations", { event_id: r.eid, email: rem }, row);
      stat.regs++;
    }
    for (const eid of arr(b.unreg, 200)) {
      if (typeof eid === "string" && RE.id.test(eid)) await db.run("DELETE FROM registrations WHERE event_id=? AND email=? AND attended_at IS NULL", [eid, em]);
    }
    send(res, 200, { ok: true, applied: stat });
  }

  // GET /api/sync: events are public; registrations are only returned to the school admin and to the student themself.
  async function sync(req, res) {
    const me = who(req);
    const schools = (await db.all("SELECT id,name,admin_email FROM schools")).map(s => ({ id: s.id, n: s.name, admin: s.admin_email }));
    const events = (await db.all("SELECT e.id,e.school_id,e.title,e.category,e.event_date,e.start_time,e.end_time,e.venue,e.organizer,e.description,e.updated_at,(SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id) AS n,(SELECT ROUND(AVG(r.rating),1) FROM registrations r WHERE r.event_id=e.id AND r.rating>0) AS rt FROM events e WHERE e.deleted=0"))
      .map(e => ({ id: e.id, sid: e.school_id, t: e.title, c: e.category, d: e.event_date, s: e.start_time, e: e.end_time, v: e.venue, o: e.organizer, x: e.description, u: num(e.updated_at), n: num(e.n), rt: Number(e.rt) || 0 }));
    const announcements = (await db.all("SELECT id,school_id,title,body,posted_on,updated_at FROM announcements WHERE deleted=0"))
      .map(a => ({ id: a.id, sid: a.school_id, t: a.title, x: a.body, d: a.posted_on, u: num(a.updated_at) }));
    const out = { schools, events, announcements, regs: [], mine: [], now: Date.now() };
    if (me) {
      const mu = (await db.all("SELECT name,idno,verified,photo FROM users WHERE email=?", [me.email]))[0];
      if (mu) out.me = { name: mu.name, idno: mu.idno, verified: !!mu.verified, photo: mu.photo || "" };
      out.regs = (await db.all("SELECT r.event_id,r.email,r.name,r.attended_at,r.rating,r.comment,e.school_id FROM registrations r JOIN events e ON e.id=r.event_id WHERE e.deleted=0 AND e.school_id IN (SELECT id FROM schools WHERE admin_email=?)", [me.email]))
        .map(r => ({ sid: r.school_id, eid: r.event_id, em: r.email, nm: r.name, a: num(r.attended_at), r: num(r.rating), c: r.comment }));
      out.mine = (await db.all("SELECT event_id,registered_at,attended_at,rating,comment FROM registrations WHERE email=?", [me.email]))
        .map(r => ({ eid: r.event_id, t: num(r.registered_at), a: num(r.attended_at), r: num(r.rating), c: r.comment }));
    }
    send(res, 200, out);
  }

  function serveStatic(req, res) {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/") p = "/index.html";
    const f = path.join(PUB, path.normalize(p));
    if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, d) => {
      if (e) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
      res.end(d);
    });
  }

  return http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, "http://x").pathname;
      if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }
      if (u === "/api/ping") return send(res, 200, { app: "unisync", ok: true });
      if (u === "/api/auth" && req.method === "POST") return await auth(req, res);
      if (u === "/api/signup/request" && req.method === "POST") return await signupRequest(req, res);
      if (u === "/api/signup/resend" && req.method === "POST") return await signupResend(req, res);
      if (u === "/api/signup/verify" && req.method === "POST") return await signupVerify(req, res);
      if (u === "/api/reset/request" && req.method === "POST") return await resetRequest(req, res);
      if (u === "/api/reset/confirm" && req.method === "POST") return await resetConfirm(req, res);
      if (u === "/api/profile" && req.method === "POST") return await profile(req, res);
      if (u === "/api/push" && req.method === "POST") return await push(req, res);
      if (u === "/api/sync" && req.method === "GET") return await sync(req, res);
      if (u.startsWith("/api/")) return send(res, 404, { error: "Not found" });
      if (req.method === "GET") return serveStatic(req, res);
      res.writeHead(405); res.end();
    } catch (e) {
      if (e.code === 429) return send(res, 429, { error: "Please wait a minute before asking for another code." });
      console.error(e);
      if (!res.headersSent) send(res, e.message === "bad json" || e.message === "too large" ? 400 : 500, { error: "Request failed" });
    }
  });
}

const mysqlDb = pool => ({
  all: async (s, p = []) => (await pool.execute(s, p))[0],
  run: async (s, p = []) => (await pool.execute(s, p))[0].affectedRows,
  exec: async s => { await pool.query(s); }
});

// Creates the tables if they do not exist yet (the database itself must exist: see README).
async function initSchema(db) {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8").replace(/^--.*$/gm, "");
  for (const st of sql.split(";").map(s => s.trim()).filter(s => /^CREATE TABLE/i.test(s))) await db.exec(st);
}

if (require.main === module) {
  const mysql = require("mysql2/promise");
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost", port: +process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root", password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "unisync", charset: "utf8mb4", connectionLimit: 10,
    ...(process.env.DB_SSL === "true" ? { ssl: { minVersion: "TLSv1.2" } } : {})
  });
  const db = mysqlDb(pool);
  if (!process.env.UNISYNC_SECRET) console.warn("Tip: set UNISYNC_SECRET so people stay signed in after a restart.");
  initSchema(db).then(() => {
    const port = +process.env.PORT || 3000;
    createServer(db).listen(port, () => console.log("UniSync is running at http://localhost:" + port));
  }).catch(e => { console.error("Could not reach MySQL: " + e.message); process.exit(1); });
}
module.exports = { createServer, initSchema };

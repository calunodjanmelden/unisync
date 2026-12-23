# UniSync (campus events) - server and app

UniSync works in three layers:

1. **Online mode**: the app syncs events, registrations, attendance and ratings with a MySQL database through this server.
2. **Local storage (IndexedDB)**: every phone or PC keeps its own copy of the events.
3. **Offline mode**: with no internet the app shows the saved events, and any changes (registrations, ratings, new events) are sent automatically when the connection returns.

## What you need
- **Node.js 18 or newer** (https://nodejs.org)
- **MySQL** (XAMPP's MySQL/MariaDB is fine)

## Setup (about 10 minutes)
1. Start MySQL (XAMPP Control Panel: Start next to MySQL).
2. Open phpMyAdmin, click **Import**, choose `schema.sql`, and run it. This creates the `unisync` database and its tables. (If you skip this, the server creates the tables itself, but the `unisync` database must already exist.)
3. In this folder run: `npm install`
4. Set your settings, then start the server.
   - Windows (Command Prompt):
     ```
     set DB_USER=root
     set DB_PASSWORD=
     set UNISYNC_SECRET=type-a-long-random-text-here
     npm start
     ```
   - Mac or Linux: use `export DB_USER=root` and so on, then `npm start`.
   - All settings are listed in `.env.example`.
5. Open **http://localhost:3000**. The app finds the server by itself.

## Using it on phones
- Phones on the same Wi-Fi can open `http://<your-computer-IP>:3000`.
- The **camera scanner** and **offline install (service worker)** only work on `https://` or `localhost`. For real use, host the server behind a domain with HTTPS. A free option is Cloudflare Tunnel.
- If you open the app from another address, go to **More > Server connection**, type the server address, enter your password once, and tap **Save and sync**.

## How people use it
- Sign up with name, email and password. The same account works on any device once it syncs.
- **School admin**: "I'm a school" > register the school > post events and announcements in **Manage**. Participants, check-in by QR ticket, ratings and the dashboard are there too.
- **Student**: "I'm a student" > pick the school > register for events, save events, show the QR ticket, rate past events.
- Without a server, the app still works on one device and schools can share events with a code (see **More**).

## Sign-up with email code (OTP), welcome email and student ID
- When the app is connected to the server and online, **sign-up asks for a 6-digit code sent by email**. The code lasts 10 minutes, allows 5 tries, and a new one can be requested every 45 seconds. After it is verified, the person gets a welcome email with their ID number.
- Without internet or a server, an account can still be created and used on that device. It stays **unverified** until the person verifies it later (the app shows a "Verify your email" box). Unverified accounts cannot sync.
- Every account gets a **digital ID**: photo, name, ID number (UNI-XXXXXXXX), school and a **QR code**. Organizers can scan this QR (or the event ticket QR) in **Manage > Participants** to record attendance. The ID can be saved as an image.

### Setting up email
The server sends email with SMTP. Set these before `npm start` (see `.env.example`):
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=youraddress@gmail.com
SMTP_PASS=<a Google "app password", not your normal password>
MAIL_FROM=UniSync <youraddress@gmail.com>
```
Run `npm install` again (it adds `nodemailer`). **If SMTP is not set, no email is sent: the code is printed in the server window instead**, which is handy for testing and demos.

If you created the database before this update, drop the old `users` table (or the whole `unisync` database) and import `schema.sql` again, because the table has new columns (ID number, verified, photo) and there is a new `otps` table.

### Forgot password
On the sign-in screen, **Forgot password?** sends a 6-digit code to the person's email (same 10 minute, 5 try rules). After the code is entered and a new password is chosen, the person is signed in and gets an email saying their password was changed. The server gives the same answer whether or not the email is registered, so nobody can use it to find out who has an account. Resetting needs internet and the server, because it is the server that checks the email.

## Security notes
- Create a dedicated MySQL user instead of `root` for real use, and give it rights only on the `unisync` database.
- Always set `UNISYNC_SECRET`. Passwords are stored as salted scrypt hashes. Sign-in tokens last 30 days.
- The server checks every write: only a school's admin can change its events or record attendance, and students can only change their own registration and rating.
- Emails are verified with a one-time code at sign-up. The ID QR code is a check code that anyone with the app's source could imitate, so treat it as a convenience for organizers and compare the photo with the person. Server-signed QR codes would be the stronger design.
- The app collects names and emails. Show your privacy notice and follow the Data Privacy Act (RA 10173).

## Files
- `server.js` the API and web server
- `schema.sql` the MySQL tables
- `public/` the app: `index.html`, `css/style.css`, `js/app.js` (the app), `js/storage.js`, `js/qrcode.js`, service worker, manifest, icons
- `CODE-GUIDE.md` **start here if you are new to the code**: a map of the project, how it works, and where to change things

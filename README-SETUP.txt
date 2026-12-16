DIASPORA DASHBOARD v15 — SETUP AND HANDOVER

FILES
• dashboard-v15-source.zip — complete editable Next.js source, PHP API, database files and this guide. It does not include node_modules or build output. Use npm install.
• dashboard-v15-cpanel.zip — prebuilt website and PHP API for the document root of a cPanel site. No Node process is needed on cPanel.
• dashboard-v15-password-reset-migration.sql — the reset migration separately, for an existing v14 database. Also included in the source ZIP.

IMPORTANT: PRIVATE STAGING ONLY
The bundled frontend contains a snapshot of the signed-in reference account’s financial figures, holdings, trades, deposit/withdrawal records and transaction references. These are embedded in client-side files: anyone who can access the site can extract them, even before signing in. Do not put this package on a public site or use it with customers until you remove or replace those records with properly authorized synthetic or account-specific data.

The real/demo switch is a visual preview, not a ledger. Figures are static, not live account balances or prices. Trading, deposits, withdrawals, investments, upgrades and other financial actions are disabled. Some settings sections are illustrative and not saved. The admin identity examples are synthetic. Some layouts and data differ from the reference; 100% visual or data parity has not been verified. External charts and images may change or fail. This is not production-ready financial software.

WHAT CHANGED
• Settings now slides in over the current page, with profile, security, account, payment and admin sections; it adapts to mobile.
• Administrators can save site name, logo and accent colour under Settings > Interface or General. Branding requires the branding table and an admin account.
• Password recovery sends a 30-minute, single-use link using the host’s PHP mail service. Reset revokes existing sessions and does not disable the authenticator. Password changes also invalidate other sessions.
• Unused test-ledger UI files and API handlers were removed; financial APIs remain disabled.

FIRST: BACK UP
Back up the website, database and private configuration. Use a separate private staging domain and a compatible copy of the existing application database. Never overwrite the working live installation before testing. Existing logins will need to sign in again after the reset migration.

CPANEL: EXISTING V14 INSTALLATION
1. Use PHP 8.2+ with PDO MySQL, mbstring, OpenSSL, sessions and PHP mail configured. The site must use HTTPS. Confirm PHP can make outbound HTTPS requests to Cloudflare for registration.
2. In phpMyAdmin select the correct staging database. Run database/branding-migration.sql if the branding table does not already exist. Run dashboard-v15-password-reset-migration.sql ONCE. It adds users.auth_version and password_reset_tokens; running it twice fails. Do not use it on an incompatible database. A fresh database needs the instructions below instead.
3. Copy dashboard-v15-cpanel.zip to the site's document root and extract it there. The archive contents (index.html, api/, _next/, dashboard/, etc.) must sit directly in that root. Replace the staging site's old files only after backing them up. Check its PHP handler executes api/index.php. Do not put the source ZIP or private config in the document root.
4. The private configuration must be named diaspora-config.php in the parent directory of the document root: for /home/ACCOUNT/public_html/api/index.php this is /home/ACCOUNT/diaspora-config.php. Retain the existing database, Turnstile and MFA key values; never regenerate the existing MFA key or existing authenticator secrets become unreadable. Add:
   'app_origin' => 'https://your-exact-site-domain.example',
   'mail_from' => 'no-reply@your-exact-site-domain.example',
Use the actual HTTPS site origin with no path or trailing slash. Configure a real permitted sender and server mail transport with your hosting provider. PHP mail() can accept a message even if final delivery later fails. Check inbox and spam and host mail logs.
5. Test on staging: existing user login and authenticator, admin access, Settings > Interface branding, reset email and link, sign-in with the new password and authenticator, and rejection of a used or expired link. Verify mail deliverability and non-admin restrictions. The reset feature does not recover a lost authenticator.

FRESH DATABASE / NEW INSTALL
Create a new MySQL/MariaDB database and database user with access to it. Import database/schema.sql ONCE and then database/branding-migration.sql. Do NOT additionally run the password-reset migration: schema.sql already includes it. No default accounts or administrator passwords are supplied. Create an account through registration and finish its authenticator enrollment. In phpMyAdmin find that exact user and set its users.role to admin, then sign in again. Do not publish phpMyAdmin or credentials.

A new config can be copied from backend/config.example.php in the source ZIP. Enter the DB credentials, a securely generated unique 64-hex-character MFA encryption key, Cloudflare Turnstile site/secret keys and exact hostname, app_origin and mail_from. Generate a key using a trusted command such as: php -r "echo bin2hex(random_bytes(32)), PHP_EOL;". Keep it private and backed up. Real Turnstile keys must be authorized for your hostname. This schema is for this project and is not automatically compatible with the unrelated uploaded SQL file. Import the latter only after a separate compatibility review; do not overwrite your existing database.

LOCAL INSTALL — EDITABLE NEXT.JS + PHP API
1. Install Node.js 20 or newer with npm, PHP 8.2+ (PDO MySQL, mbstring, OpenSSL and sessions), and MySQL/MariaDB. Install/configure an email transport for real reset emails. Unzip dashboard-v15-source.zip into a project folder.
2. Create a local database and DB user. Import database/schema.sql once and database/branding-migration.sql as described above.
3. Copy backend/config.example.php to diaspora-config.php in the PROJECT ROOT (next to package.json), not inside backend/api. Enter local database details, MFA key, Turnstile settings and sender. Set 'allow_http_local' => true, 'app_origin' => 'http://localhost:3000'. Configure Turnstile for local use according to Cloudflare's documentation. Test keys are not permitted in production.
4. In the project folder run:
     npm install
     npm run build
     npm run local
   Open http://localhost:3000. The local helper serves the static Next.js export and starts PHP on 127.0.0.1:8081, proxying /api/ on the same origin. Keep the terminal open; stop with Ctrl+C. Free ports 3000 and 8081 if already occupied. The helper is for local development only, not internet deployment. Rebuild after source changes. npm run dev starts Next.js alone and does NOT start the PHP API; use npm run local for the connected local preview.
5. Create an account and MFA enrollment, then promote it to admin through your local database if needed. Test reset mail using your local mail transport. Plain localhost HTTP is allowed only with the local setting; use HTTPS in deployment.

TESTING AND LIMITATIONS
The Next.js production export compiled successfully. Mobile route smoke checks and the drawer and reset forms were checked in a browser using a simulated API. The PHP code passed PHP 8.2 syntax checks. In a separate local PHP 8.2/MariaDB test with a synthetic account and captured mail, the reset request produced a link, changed the password, rejected reuse, invalidated an existing session, rejected the old password and retained MFA; a nonexistent address received the same response. The local same-origin proxy, admin branding persistence and authenticated password change were also tested with the synthetic account. The real hosting account, its database, HTTPS, Turnstile and actual email delivery have not been tested. Before production, obtain a security and privacy review and replace the embedded snapshot.

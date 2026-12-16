<?php
// Save as diaspora-config.php in the private parent of the site document root.
return [
  'db_host' => 'localhost',
  'db_name' => 'CPANEL_DATABASE_NAME',
  'db_user' => 'CPANEL_DATABASE_USER',
  'db_password' => 'CHANGE_ME',
  'allow_http_local' => false,
  // A unique random 64-character hexadecimal key, generated securely on the server.
  // Back it up securely. Changing or losing it makes saved authenticator secrets unreadable.
  'mfa_encryption_key' => 'REPLACE_WITH_64_HEX_CHARACTERS',
  // Cloudflare Turnstile keys and your exact website hostname (no https:// or path).
  'turnstile_site_key' => 'YOUR_TURNSTILE_SITE_KEY',
  'turnstile_secret_key' => 'YOUR_TURNSTILE_SECRET_KEY',
  'turnstile_hostname' => 'app.example.com',
  // Fixed public origin, not taken from an incoming request. Use HTTPS except on localhost.
  'app_origin' => 'https://app.example.com',
  // Mail must be configured on your server. This address must be allowed to send mail.
  'mail_from' => 'no-reply@example.com',
];

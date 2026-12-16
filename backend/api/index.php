<?php
declare(strict_types=1);
ini_set('display_errors', '0');
set_exception_handler(function(Throwable $e): void { http_response_code(500); header('Content-Type: application/json'); echo json_encode(['error'=>'Unexpected server error.']); });
// Deploy this file at /api/index.php and the config file OUTSIDE public_html.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
$confPath = dirname(__DIR__, 2) . '/diaspora-config.php';
if (!is_file($confPath)) { http_response_code(503); echo json_encode(['error'=>'Server configuration is missing.']); exit; }
$config = require $confPath;
if (!is_array($config) || empty($config['db_host']) || empty($config['db_name']) || empty($config['db_user'])) { http_response_code(503); echo json_encode(['error'=>'Server configuration is incomplete.']); exit; }
$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
if (!$isHttps && (empty($config['allow_http_local']) || !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1','::1'], true))) { http_response_code(403); echo json_encode(['error'=>'HTTPS is required.']); exit; }
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('diaspora_session');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$isHttps,'httponly'=>true,'samesite'=>'Strict']);
session_start();
define('DIASPORA_API_ENTRY', true);
require __DIR__ . '/security.php';
function reply(int $code, array $data): never { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function fail(int $code, string $message): never { reply($code, ['error'=>$message]); }
try {
  $pdo = new PDO('mysql:host='.$config['db_host'].';dbname='.$config['db_name'].';charset=utf8mb4', $config['db_user'], $config['db_password'] ?? '', [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES=>false, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
} catch (Throwable $e) { fail(503, 'Database connection failed. Check server configuration.'); }
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'POST') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = $_SERVER['HTTP_HOST'] ?? '';
  if ($origin !== ($isHttps ? 'https://' : 'http://') . $host) fail(403, 'Invalid request origin.');
  if (!hash_equals($_SESSION['csrf'], (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) fail(403, 'Your session expired. Refresh and retry.');
  $limit = $action === 'admin_branding' ? 360000 : 16384;
  $body = file_get_contents('php://input', false, null, 0, $limit + 1);
  if ($body === false || strlen($body) > $limit) fail(413, 'Request too large.');
  $data = json_decode($body, true);
  if (!is_array($data)) fail(400, 'Invalid request.');
}
function user(PDO $pdo): array {
  if (empty($_SESSION['user_id']) || empty($_SESSION['mfa_verified'])) fail(401, 'Please sign in.');
  $q=$pdo->prepare('SELECT u.id,u.name,u.email,u.role,u.status,u.created_at,u.last_login,u.auth_version,p.country_code,p.phone_e164 FROM users u LEFT JOIN account_profiles p ON p.user_id=u.id WHERE u.id=?');
  $q->execute([$_SESSION['user_id']]); $u=$q->fetch();
  if (!$u || $u['status'] !== 'active' || !isset($_SESSION['auth_version']) || (int)$u['auth_version'] !== (int)$_SESSION['auth_version']) { $_SESSION=[]; session_destroy(); fail(401, 'Please sign in.'); }
  unset($u['auth_version']); return $u;
}
function admin(PDO $pdo): array { $u=user($pdo); if ($u['role'] !== 'admin') fail(403, 'Administrator access required.'); return $u; }
function audit(PDO $pdo, ?int $id, string $event): void { $q=$pdo->prepare('INSERT INTO audit_log (user_id,event) VALUES (?,?)'); $q->execute([$id,$event]); }
function throttleKey(string $email): string { return hash('sha256', strtolower($email).'|'.($_SERVER['REMOTE_ADDR'] ?? 'unknown')); }
function checkThrottle(PDO $pdo, string $key): void { $q=$pdo->prepare('SELECT attempts, updated_at FROM login_attempts WHERE attempt_key=?'); $q->execute([$key]); $a=$q->fetch(); if ($a && (int)$a['attempts']>=5 && strtotime($a['updated_at'])>time()-900) fail(429,'Too many attempts. Try again in 15 minutes.'); }
function failedLogin(PDO $pdo, string $key): void { $q=$pdo->prepare("INSERT INTO login_attempts (attempt_key,attempts,updated_at) VALUES (?,1,NOW()) ON DUPLICATE KEY UPDATE attempts=IF(updated_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE),1,attempts+1),updated_at=NOW()"); $q->execute([$key]); }
if ($method==='GET' && $action==='csrf') reply(200, ['csrf'=>$_SESSION['csrf']]);
if ($method==='GET' && $action==='me') reply(200, ['user'=>user($pdo)]);
if ($method==='GET' && $action==='branding') {
  try { $r=$pdo->query('SELECT site_name,logo,accent_color FROM site_branding WHERE id=1')->fetch(); } catch (Throwable $e) { $r=false; }
  reply(200,['branding'=>$r ?: ['site_name'=>'Diaspora Markets','logo'=>'/assets/logo.svg','accent_color'=>'#1688da']]);
}
if ($method==='POST' && $action==='admin_branding') {
  $u=admin($pdo); $name=trim((string)($data['site_name']??'')); $color=(string)($data['accent_color']??''); $logo=(string)($data['logo']??'');
  if (mb_strlen($name)<2 || mb_strlen($name)>80 || preg_match('/[\x00-\x1F\x7F]/u',$name)) fail(422,'Site name must be 2–80 characters.');
  if (!preg_match('/^#[0-9a-fA-F]{6}$/',$color)) fail(422,'Invalid accent colour.');
  if ($logo !== '/assets/logo.svg') {
    if (!preg_match('#^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$#',$logo,$m)) fail(422,'Invalid logo format.');
    $image=base64_decode($m[2],true); if ($image===false || strlen($image)>256000) fail(422,'Logo must be no larger than 250 KB.');
    $info=@getimagesizefromstring($image); $types=['png'=>IMAGETYPE_PNG,'jpeg'=>IMAGETYPE_JPEG,'webp'=>IMAGETYPE_WEBP];
    if (!$info || $info[2]!==$types[$m[1]] || $info[0]>4096 || $info[1]>4096) fail(422,'Invalid image.');
  }
  try { $q=$pdo->prepare('INSERT INTO site_branding (id,site_name,logo,accent_color) VALUES (1,?,?,?) ON DUPLICATE KEY UPDATE site_name=VALUES(site_name),logo=VALUES(logo),accent_color=VALUES(accent_color)');$q->execute([$name,$logo,$color]); } catch (Throwable $e) { fail(503,'Branding database table unavailable. Run the supplied branding migration.'); }
  audit($pdo,(int)$u['id'],'branding_updated'); reply(200,['ok'=>true]);
}
if ($method==='GET' && $action==='public_config') {
  reply(200,['turnstile_site_key'=>(string)($config['turnstile_site_key']??'')]);
}
if ($method==='POST' && $action==='forgot_password') {
  $origin=rtrim((string)($config['app_origin']??''),'/');$from=(string)($config['mail_from']??'');
  $parts=parse_url($origin);$local=!empty($config['allow_http_local'])&&in_array($parts['host']??'', ['localhost','127.0.0.1'],true);
  if(!$parts||empty($parts['host'])||(!isset($parts['scheme']))||($parts['scheme']!=='https'&&!($local&&$parts['scheme']==='http'))||isset($parts['user'])||isset($parts['pass'])||isset($parts['path'])||isset($parts['query'])||isset($parts['fragment'])||!filter_var($from,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$from))fail(503,'Password recovery is not configured. Contact the administrator.');
  $email=strtolower(trim((string)($data['email']??'')));if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>190)fail(422,'Enter a valid email address.');
  $ipkey=hash('sha256','forgot-ip|'.($_SERVER['REMOTE_ADDR']??'unknown'));$emailkey=hash('sha256','forgot-email|'.$email);checkThrottle($pdo,$ipkey);checkThrottle($pdo,$emailkey);failedLogin($pdo,$ipkey);failedLogin($pdo,$emailkey);
  $q=$pdo->prepare("SELECT id FROM users WHERE email=? AND status='active'");$q->execute([$email]);$id=$q->fetchColumn();
  if($id){$token=bin2hex(random_bytes(32));$hash=hash('sha256',$token);$pdo->beginTransaction();try{$pdo->prepare('DELETE FROM password_reset_tokens WHERE user_id=? OR expires_at<NOW()')->execute([$id]);$pdo->prepare('INSERT INTO password_reset_tokens (user_id,token_hash,expires_at) VALUES (?,?,DATE_ADD(NOW(),INTERVAL 30 MINUTE))')->execute([$id,$hash]);$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
    $url=$origin.'/reset-password/#token='.$token;$subject='Reset your password';$message="A password reset was requested for your account. Open this link within 30 minutes:\n\n".$url."\n\nIf you did not request this, ignore this email. Your authenticator will still be required to sign in.";
    if(!@mail($email,$subject,$message,"From: ".$from."\r\nContent-Type: text/plain; charset=UTF-8"))error_log('Password recovery mail delivery failed; check server mail configuration.');
  }
  reply(200,['message'=>'If an eligible account exists, a password reset link has been sent. Check your inbox.']);
}
if ($method==='POST' && $action==='reset_password') {
  $ipkey=hash('sha256','reset-ip|'.($_SERVER['REMOTE_ADDR']??'unknown'));checkThrottle($pdo,$ipkey);failedLogin($pdo,$ipkey);
  $token=(string)($data['token']??'');$password=(string)($data['password']??'');if(!preg_match('/^[a-f0-9]{64}$/D',$token))fail(422,'The reset link is invalid or expired. Request a new link.');if(strlen($password)<10||strlen($password)>72)fail(422,'Password must be 10–72 bytes.');
  $pdo->beginTransaction();try{$q=$pdo->prepare("SELECT t.user_id FROM password_reset_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.expires_at>NOW() AND u.status='active' FOR UPDATE");$q->execute([hash('sha256',$token)]);$id=$q->fetchColumn();if(!$id){$pdo->rollBack();fail(422,'The reset link is invalid or expired. Request a new link.');}$hash=password_hash($password,PASSWORD_DEFAULT);if(!$hash)throw new RuntimeException('Password hashing failed');$pdo->prepare('UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE id=?')->execute([$hash,$id]);$pdo->prepare('DELETE FROM password_reset_tokens WHERE user_id=?')->execute([$id]);audit($pdo,(int)$id,'password_reset');$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  $_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));reply(200,['message'=>'Password reset. Sign in with your new password and authenticator.']);
}
if ($method==='POST' && $action==='register') {
  mfaKey($config); checkTurnstile($config,(string)($data['turnstile_token']??''));
  $name=trim((string)($data['name']??''));$email=strtolower(trim((string)($data['email']??'')));$password=(string)($data['password']??'');
  $country=strtoupper(trim((string)($data['country_code']??'')));$phone=trim((string)($data['phone_e164']??''));
  $countries=json_decode((string)file_get_contents(__DIR__.'/country-calling-codes.json'),true);
  if(mb_strlen($name)<2||mb_strlen($name)>100||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>190||strlen($password)<10||strlen($password)>72||!is_array($countries)||!isset($countries[$country])||!preg_match('/^\+[1-9][0-9]{6,14}$/D',$phone)||!str_starts_with($phone,'+'.$countries[$country]))fail(422,'Enter valid account details, country and international phone number.');
  $registerKey=hash('sha256','register|'.($_SERVER['REMOTE_ADDR']??'unknown'));checkThrottle($pdo,$registerKey);failedLogin($pdo,$registerKey);
  $hash=password_hash($password,PASSWORD_DEFAULT);if(!$hash)fail(500,'Could not create account.');
  $pdo->beginTransaction();try{
    $q=$pdo->prepare("INSERT INTO users (name,email,password_hash,role,status) VALUES (?,?,?,'user','active')");$q->execute([$name,$email,$hash]);$id=(int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO account_profiles (user_id,country_code,phone_e164) VALUES (?,?,?)')->execute([$id,$country,$phone]);audit($pdo,$id,'register');$pdo->commit();
  }catch(PDOException $e){if($pdo->inTransaction())$pdo->rollBack();if($e->getCode()==='23000')fail(409,'Unable to create account with that email.');throw $e;}
  startMfa($pdo,['id'=>$id,'email'=>$email,'auth_version'=>1]);
}
if ($method==='POST' && $action==='login') {
  mfaKey($config);$email=strtolower(trim((string)($data['email']??'')));$password=(string)($data['password']??'');$key=throttleKey($email);checkThrottle($pdo,$key);
  $q=$pdo->prepare('SELECT id,email,password_hash,status,auth_version FROM users WHERE email=?');$q->execute([$email]);$row=$q->fetch();
  $valid=password_verify($password,$row['password_hash']??'$2y$10$wH9QaI/1kCe0HRGVTfu4GeYEC1wV7aXXufJfzlm.hivhGfz1rxyiG');
  if(!$row||!$valid||$row['status']!=='active'){failedLogin($pdo,$key);fail(401,'Invalid email or password.');}
  $pdo->prepare('DELETE FROM login_attempts WHERE attempt_key=?')->execute([$key]);startMfa($pdo,$row);
}
if ($method==='POST' && $action==='mfa_confirm') {
  $key=mfaKey($config);$p=$_SESSION['pending_mfa']??null;
  if(!is_array($p)||empty($p['id'])||empty($p['issued'])||time()-(int)$p['issued']>600){unset($_SESSION['pending_mfa']);fail(401,'Verification session expired. Please sign in again.');}
  $id=(int)$p['id'];$attempt=hash('sha256','mfa|'.$id);checkThrottle($pdo,$attempt);
  $q=$pdo->prepare('SELECT status,auth_version FROM users WHERE id=?');$q->execute([$id]);$state=$q->fetch();if(!$state||$state['status']!=='active'||(int)$state['auth_version']!==(int)($p['auth_version']??0)){unset($_SESSION['pending_mfa']);fail(401,'Please sign in again.');}
  $pdo->beginTransaction();
  try {
    $q=$pdo->prepare('SELECT encrypted_secret,last_counter FROM user_mfa WHERE user_id=? FOR UPDATE');$q->execute([$id]);$current=$q->fetch();
    if(!empty($p['setup'])){if($current){$pdo->rollBack();unset($_SESSION['pending_mfa']);fail(409,'Security setup changed. Please sign in again.');}$secret=(string)($p['secret']??'');}
    else {if(!$current){$pdo->rollBack();unset($_SESSION['pending_mfa']);fail(401,'Please sign in again.');}$secret=decryptMfa((string)$current['encrypted_secret'],$key);}
    $counter=totpMatch($secret,(string)($data['code']??''));
    if($counter===null||($current && $counter<=(int)$current['last_counter'])){$pdo->rollBack();failedLogin($pdo,$attempt);fail(401,'Invalid or already used verification code.');}
    if($current){$pdo->prepare('UPDATE user_mfa SET last_counter=? WHERE user_id=?')->execute([$counter,$id]);}
    else {$pdo->prepare('INSERT INTO user_mfa (user_id,encrypted_secret,last_counter) VALUES (?,?,?)')->execute([$id,encryptMfa($secret,$key),$counter]);}
    $pdo->prepare('DELETE FROM login_attempts WHERE attempt_key=?')->execute([$attempt]);$pdo->prepare('UPDATE users SET last_login=NOW() WHERE id=?')->execute([$id]);audit($pdo,$id,$current?'login':'mfa_enabled');$pdo->commit();
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  session_regenerate_id(true);unset($_SESSION['pending_mfa']);$_SESSION['user_id']=$id;$_SESSION['mfa_verified']=true;$_SESSION['auth_version']=(int)$p['auth_version'];$_SESSION['csrf']=bin2hex(random_bytes(32));reply(200,['user'=>user($pdo)]);
}
if ($method==='POST' && $action==='logout') { $u=user($pdo); audit($pdo,(int)$u['id'],'logout'); $_SESSION=[]; session_destroy(); setcookie(session_name(),'', ['expires'=>time()-3600,'path'=>'/','secure'=>$isHttps,'httponly'=>true,'samesite'=>'Strict']); reply(200,['ok'=>true]); }
if ($method==='POST' && $action==='profile') { $u=user($pdo); $name=trim((string)($data['name']??'')); if (mb_strlen($name)<2 || mb_strlen($name)>100) fail(422,'Name must be 2–100 characters.'); $pdo->prepare('UPDATE users SET name=? WHERE id=?')->execute([$name,$u['id']]); audit($pdo,(int)$u['id'],'profile_updated'); reply(200,['user'=>user($pdo)]); }
if ($method==='GET' && $action==='admin_users') { admin($pdo); $q=$pdo->query('SELECT u.id,u.name,u.email,u.role,u.status,u.created_at,u.last_login,p.country_code,p.phone_e164,(m.user_id IS NOT NULL) AS mfa_enabled FROM users u LEFT JOIN account_profiles p ON p.user_id=u.id LEFT JOIN user_mfa m ON m.user_id=u.id ORDER BY u.id DESC LIMIT 200'); reply(200,['users'=>$q->fetchAll()]); }
if ($method==='GET' && $action==='account_activity') { $u=user($pdo);$q=$pdo->prepare('SELECT event,created_at FROM audit_log WHERE user_id=? ORDER BY id DESC LIMIT 20');$q->execute([$u['id']]);reply(200,['events'=>$q->fetchAll()]); }
if ($method==='GET' && $action==='admin_audit') { admin($pdo);$q=$pdo->query('SELECT a.id,a.event,a.created_at,u.name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200');reply(200,['events'=>$q->fetchAll()]); }
if ($method==='POST' && $action==='admin_update_user') {
  $actor=admin($pdo); $targetId=filter_var($data['id']??null,FILTER_VALIDATE_INT); $role=(string)($data['role']??''); $status=(string)($data['status']??'');
  if (!$targetId || !in_array($role,['user','admin'],true) || !in_array($status,['active','blocked'],true)) fail(422,'Invalid user update.');
  if ((int)$actor['id']===(int)$targetId) fail(422,'You cannot change your own role or status.');
  $q=$pdo->prepare('SELECT id FROM users WHERE id=?'); $q->execute([$targetId]); if (!$q->fetch()) fail(404,'User not found.');
  $pdo->prepare('UPDATE users SET role=?, status=? WHERE id=?')->execute([$role,$status,$targetId]);
  audit($pdo,(int)$actor['id'],'admin_update:'.$targetId.':'.$role.':'.$status); reply(200,['ok'=>true]);
}
if ($method==='POST' && $action==='change_password') {
  $u=user($pdo);$old=(string)($data['current']??'');$new=(string)($data['password']??'');if(strlen($new)<10||strlen($new)>72)fail(422,'Password must be 10–72 bytes.');
  $pdo->beginTransaction();try{$q=$pdo->prepare('SELECT password_hash,auth_version FROM users WHERE id=? FOR UPDATE');$q->execute([$u['id']]);$state=$q->fetch();if(!$state||(int)$state['auth_version']!==(int)($_SESSION['auth_version']??0)){$pdo->rollBack();fail(401,'Please sign in again.');}if(!password_verify($old,(string)$state['password_hash'])){$pdo->rollBack();fail(401,'Current password is incorrect.');}$hash=password_hash($new,PASSWORD_DEFAULT);if(!$hash)throw new RuntimeException('Password hashing failed');$pdo->prepare('UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE id=?')->execute([$hash,$u['id']]);$pdo->prepare('DELETE FROM password_reset_tokens WHERE user_id=?')->execute([$u['id']]);$_SESSION['auth_version']=(int)$state['auth_version']+1;$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));audit($pdo,(int)$u['id'],'password_changed');reply(200,['ok'=>true]);
}
require __DIR__ . '/support.php';
if (str_starts_with($action,'sandbox_')) fail(503,'Financial actions are disabled in the UI-only preview.');

fail(404,'Endpoint not found.');

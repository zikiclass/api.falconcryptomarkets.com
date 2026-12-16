<?php
declare(strict_types=1);
if (!defined('DIASPORA_API_ENTRY')) { http_response_code(404); exit; }
function mfaKey(array $config): string {
  $hex=(string)($config['mfa_encryption_key']??'');
  if (!preg_match('/^[a-fA-F0-9]{64}$/D',$hex) || !extension_loaded('openssl')) fail(503,'Two-factor authentication is not configured on the server.');
  return hex2bin($hex);
}
function b32encode(string $data): string {
  $alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $buffer=0;$bits=0;$out='';
  for($i=0;$i<strlen($data);$i++){ $buffer=($buffer<<8)|ord($data[$i]);$bits+=8; while($bits>=5){$bits-=5;$out.=$alphabet[($buffer>>$bits)&31];$buffer&=(1<<$bits)-1;} }
  if($bits>0)$out.=$alphabet[($buffer<<(5-$bits))&31]; return $out;
}
function b32decode(string $s): string {
  $alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';$buffer=0;$bits=0;$out='';
  foreach(str_split($s) as $char){$n=strpos($alphabet,$char);if($n===false)throw new RuntimeException('Invalid 2FA secret');$buffer=($buffer<<5)|$n;$bits+=5;if($bits>=8){$bits-=8;$out.=chr(($buffer>>$bits)&255);$buffer&=(1<<$bits)-1;}}
  return $out;
}
function encryptMfa(string $secret,string $key): string {
  $iv=random_bytes(12);$tag='';$cipher=openssl_encrypt($secret,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,'diaspora-mfa-v1',16);
  if($cipher===false||strlen($tag)!==16)throw new RuntimeException('Encryption unavailable');
  return 'v1:'.base64_encode($iv.$tag.$cipher);
}
function decryptMfa(string $stored,string $key): string {
  if(!str_starts_with($stored,'v1:'))throw new RuntimeException('Invalid secret format');
  $bin=base64_decode(substr($stored,3),true);if($bin===false||strlen($bin)<29)throw new RuntimeException('Invalid encrypted secret');
  $plain=openssl_decrypt(substr($bin,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($bin,0,12),substr($bin,12,16),'diaspora-mfa-v1');
  if($plain===false)throw new RuntimeException('Unable to decrypt 2FA secret');return $plain;
}
function totpMatch(string $secret,string $code): ?int {
  if(!preg_match('/^[0-9]{6}$/D',$code))return null;$key=b32decode($secret);$now=intdiv(time(),30);
  foreach([$now-1,$now,$now+1] as $counter){$h=hash_hmac('sha1',pack('N2',0,$counter),$key,true);$offset=ord($h[19])&15;$v=unpack('N',substr($h,$offset,4))[1]&0x7fffffff;$candidate=str_pad((string)($v%1000000),6,'0',STR_PAD_LEFT);if(hash_equals($candidate,$code))return $counter;}return null;
}
function startMfa(PDO $pdo,array $row): void {
  session_regenerate_id(true);unset($_SESSION['user_id']);
  $q=$pdo->prepare('SELECT 1 FROM user_mfa WHERE user_id=?');$q->execute([(int)$row['id']]);$enabled=(bool)$q->fetchColumn();
  $pending=['id'=>(int)$row['id'],'email'=>(string)$row['email'],'issued'=>time(),'setup'=>!$enabled,'auth_version'=>(int)$row['auth_version']];
  if(!$enabled)$pending['secret']=b32encode(random_bytes(20));
  $_SESSION['pending_mfa']=$pending;$_SESSION['csrf']=bin2hex(random_bytes(32));
  if(!$enabled){$label=rawurlencode('Account:'.$pending['email']);$uri='otpauth://totp/'.$label.'?secret='.$pending['secret'].'&issuer=Account&algorithm=SHA1&digits=6&period=30';reply(200,['mfa_setup'=>true,'secret'=>$pending['secret'],'otpauth_uri'=>$uri]);}
  reply(200,['mfa_required'=>true]);
}
function checkTurnstile(array $config,string $token): void {
  $secret=(string)($config['turnstile_secret_key']??'');$site=(string)($config['turnstile_site_key']??'');$hostname=(string)($config['turnstile_hostname']??'');
  if($secret===''||$site===''||$hostname==='')fail(503,'Human verification is not configured on the server.');
  if(empty($config['allow_http_local'])&&preg_match('/^[123]x0000000000000000000000000000000AA$/D',$secret))fail(503,'Test verification keys are not permitted on this server.');
  if($token===''||strlen($token)>2048)fail(422,'Complete the human verification challenge.');
  $payload=http_build_query(['secret'=>$secret,'response'=>$token]);
  $context=stream_context_create(['http'=>['method'=>'POST','header'=>"Content-Type: application/x-www-form-urlencoded\r\n",'content'=>$payload,'timeout'=>8,'ignore_errors'=>true]]);
  $response=@file_get_contents('https://challenges.cloudflare.com/turnstile/v0/siteverify',false,$context);
  if($response===false)fail(503,'Human verification is temporarily unavailable. Please try again.');
  $v=json_decode($response,true);if(!is_array($v)||($v['success']??false)!==true||!isset($v['hostname'])||!hash_equals(strtolower($hostname),strtolower((string)$v['hostname'])))fail(422,'Human verification failed or expired. Please try again.');
}

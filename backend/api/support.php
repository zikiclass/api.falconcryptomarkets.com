<?php
declare(strict_types=1);
if (!defined('DIASPORA_API_ENTRY')) { http_response_code(404); exit; }
function requestKey(mixed $key): string {
  if(!is_string($key)||!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/Di',$key))fail(422,'Invalid request identifier.');
  return strtolower($key);
}
function supportTicket(PDO $pdo,array $u,int $ticketId,bool $lock=false): array {
  $q=$pdo->prepare('SELECT id,user_id,subject,status,created_at,updated_at FROM support_tickets WHERE id=?'.($lock?' FOR UPDATE':''));$q->execute([$ticketId]);$t=$q->fetch();
  if(!$t||($u['role']!=='admin'&&(int)$t['user_id']!==(int)$u['id']))fail(404,'Ticket not found.');return $t;
}
function supportNotify(PDO $pdo,array $u,array $ticket,string $message): void {
  if($u['role']==='admin'&&(int)$ticket['user_id']!==(int)$u['id']){
    $pdo->prepare('INSERT INTO user_notifications (user_id,message,ticket_id) VALUES (?,?,?)')->execute([(int)$ticket['user_id'],$message,(int)$ticket['id']]);
  }else{
    $q=$pdo->prepare("INSERT INTO user_notifications (user_id,message,ticket_id) SELECT id,?,? FROM users WHERE role='admin' AND status='active' AND id<>?");$q->execute([$message,(int)$ticket['id'],(int)$u['id']]);
  }
}
if ($method==='GET' && $action==='support_list') {
  $u=user($pdo);$sql='SELECT t.id,t.user_id,t.subject,t.status,t.created_at,t.updated_at,u.name AS owner_name FROM support_tickets t JOIN users u ON u.id=t.user_id';$args=[];
  if($u['role']!=='admin'){$sql.=' WHERE t.user_id=?';$args[]=$u['id'];}
  $q=$pdo->prepare($sql.' ORDER BY t.updated_at DESC,t.id DESC LIMIT 100');$q->execute($args);reply(200,['tickets'=>$q->fetchAll()]);
}
if ($method==='GET' && $action==='support_get') {
  $u=user($pdo);$id=filter_var($_GET['id']??null,FILTER_VALIDATE_INT);if(!$id||$id<1)fail(422,'Invalid ticket.');$t=supportTicket($pdo,$u,$id);
  $q=$pdo->prepare('SELECT m.id,m.body,m.created_at,u.name AS author_name,m.author_id FROM support_messages m JOIN users u ON u.id=m.author_id WHERE m.ticket_id=? ORDER BY m.id DESC LIMIT 500');$q->execute([$id]);reply(200,['ticket'=>$t,'messages'=>array_reverse($q->fetchAll())]);
}
if ($method==='POST' && $action==='support_create') {
  $u=user($pdo);$key=requestKey($data['request_key']??null);$subject=trim((string)($data['subject']??''));$body=trim((string)($data['body']??''));
  if(mb_strlen($subject)<3||mb_strlen($subject)>150||mb_strlen($body)<2||mb_strlen($body)>4000)fail(422,'Enter a subject and a message of up to 4,000 characters.');
  $q=$pdo->prepare('SELECT id,user_id FROM support_tickets WHERE request_key=?');$q->execute([$key]);$existing=$q->fetch();if($existing){if((int)$existing['user_id']!==(int)$u['id'])fail(409,'Request identifier is already in use.');reply(200,['id'=>(int)$existing['id']]);}
  $throttle=hash('sha256','support_create|'.$u['id']);checkThrottle($pdo,$throttle);failedLogin($pdo,$throttle);
  $pdo->beginTransaction();try{$q=$pdo->prepare('INSERT INTO support_tickets(user_id,request_key,subject) VALUES(?,?,?)');$q->execute([$u['id'],$key,$subject]);$id=(int)$pdo->lastInsertId();$pdo->prepare('INSERT INTO support_messages(ticket_id,author_id,request_key,body) VALUES(?,?,?,?)')->execute([$id,$u['id'],$key,$body]);supportNotify($pdo,$u,['id'=>$id,'user_id'=>$u['id']],'A new support ticket was created.');audit($pdo,(int)$u['id'],'support_created');$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}reply(201,['id'=>$id]);
}
if ($method==='POST' && $action==='support_reply') {
  $u=user($pdo);$key=requestKey($data['request_key']??null);$id=filter_var($data['id']??null,FILTER_VALIDATE_INT);$body=trim((string)($data['body']??''));if(!$id||$id<1||mb_strlen($body)<2||mb_strlen($body)>4000)fail(422,'Enter a message of 2–4,000 characters.');
  $t=supportTicket($pdo,$u,$id);$q=$pdo->prepare('SELECT id,ticket_id,author_id FROM support_messages WHERE request_key=?');$q->execute([$key]);$existing=$q->fetch();if($existing){if((int)$existing['author_id']!==(int)$u['id']||(int)$existing['ticket_id']!==$id)fail(409,'Request identifier is already in use.');reply(200,['id'=>(int)$existing['id']]);}
  $throttle=hash('sha256','support_reply|'.$u['id']);checkThrottle($pdo,$throttle);failedLogin($pdo,$throttle);$pdo->beginTransaction();
  try{$t=supportTicket($pdo,$u,$id,true);if($t['status']!=='open'){$pdo->rollBack();fail(409,'Reopen this ticket before replying.');}$q=$pdo->prepare('INSERT INTO support_messages(ticket_id,author_id,request_key,body) VALUES(?,?,?,?)');$q->execute([$id,$u['id'],$key,$body]);$msgId=(int)$pdo->lastInsertId();$pdo->prepare('UPDATE support_tickets SET updated_at=NOW() WHERE id=?')->execute([$id]);supportNotify($pdo,$u,$t,'A support ticket has a new reply.');audit($pdo,(int)$u['id'],'support_replied');$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}reply(201,['id'=>$msgId]);
}
if ($method==='POST' && $action==='support_status') {
  $u=user($pdo);$id=filter_var($data['id']??null,FILTER_VALIDATE_INT);$status=(string)($data['status']??'');if(!$id||$id<1||!in_array($status,['open','closed'],true))fail(422,'Invalid ticket status.');
  $pdo->beginTransaction();try{$t=supportTicket($pdo,$u,$id,true);if($t['status']!==$status){$pdo->prepare('UPDATE support_tickets SET status=?,updated_at=NOW() WHERE id=?')->execute([$status,$id]);supportNotify($pdo,$u,$t,'A support ticket status changed.');audit($pdo,(int)$u['id'],'support_status_changed');}$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}reply(200,['ok'=>true]);
}
if ($method==='GET' && $action==='notifications') {
  $u=user($pdo);$q=$pdo->prepare('SELECT id,message,ticket_id,read_at,created_at FROM user_notifications WHERE user_id=? ORDER BY id DESC LIMIT 50');$q->execute([$u['id']]);$rows=$q->fetchAll();$c=$pdo->prepare('SELECT COUNT(*) FROM user_notifications WHERE user_id=? AND read_at IS NULL');$c->execute([$u['id']]);reply(200,['notifications'=>$rows,'unread'=>(int)$c->fetchColumn()]);
}
if ($method==='POST' && $action==='notifications_read') {
  $u=user($pdo);$pdo->prepare('UPDATE user_notifications SET read_at=NOW() WHERE user_id=? AND read_at IS NULL')->execute([$u['id']]);reply(200,['ok'=>true]);
}

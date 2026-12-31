<?php
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
require_once __DIR__ . '/notification-functions.php';
require_once __DIR__ . '/request-auth.php';
require_once __DIR__ . '/request-db-common.php';
$method=$_SERVER['REQUEST_METHOD']??'GET'; $id=$_GET['id']??null;
try {
    $user=requestApiCurrentUser();
    if ($method==='GET') {
        if (!requestApiHasRole($user,'admin') && !requestApiHasRole($user,'customer') && !requestApiHasRole($user,'interpreter')) requestApiAnswer(403,['error'=>'You cannot view interpreter requests.']);
        $s=$pdo->query('SELECT * FROM interpreter_request ORDER BY request_id ASC'); $visible=[];
        foreach($s->fetchAll() as $row) { $r=rdbInterpreterOut($pdo,$row); if (!requestApiVisibleTo($r,$user,'inter_id')) continue; $visible[]=requestApiProtectVisibleRecord($r,$user,'inter_id'); }
        if ($id===null) requestApiAnswer(200,$visible);
        foreach($visible as $r) if (($r['request_id']??null)===$id) requestApiAnswer(200,$r);
        requestApiAnswer(404,['error'=>'Request not found.']);
    }
    if (!in_array($method,['POST','PUT','DELETE'],true)) { header('Allow: GET, POST, PUT, DELETE'); requestApiAnswer(405,['error'=>'Method not allowed.']); }
    if ($method==='POST') {
        requestApiRequireCustomer($user); $input=requestApiInput();
        foreach(['inter_id','appointment_datetime','expected_duration','service_method','purpose'] as $field) if (!isset($input[$field]) || trim((string)$input[$field])==='') requestApiAnswer(400,['error'=>"$field is required."]);
        requestApiRequireApprovedProfessional($input['inter_id'],'interpreter');
        if (!in_array($input['service_method'],['remote','on-site'],true)) requestApiAnswer(400,['error'=>'Invalid service method.']);
        requestApiValidateProfessionalMethod($input['inter_id'],$input['service_method']);
        if (!is_numeric($input['expected_duration']) || (int)$input['expected_duration']<1 || (int)$input['expected_duration']>1440) requestApiAnswer(400,['error'=>'Expected duration must be between 1 and 1440 minutes.']);
        $duration=(int)$input['expected_duration']; $start=requestApiValidateAppointment($input['appointment_datetime'],$duration);
        if (!is_string($input['purpose']) || trim($input['purpose'])==='') requestApiAnswer(400,['error'=>'purpose must be non-empty text.']);
        $details=$input['location_details']??null;
        if ($input['service_method']==='on-site') {
            if (empty($input['location']) || !is_string($input['location']) || strlen($input['location'])>255 || !is_array($details) || !is_string($details['place_type']??null) || trim($details['place_type'])==='' || strlen($details['place_type'])>80) requestApiAnswer(400,['error'=>'On-site requests require a valid location and place type.']);
            $mapLink=$details['map_link']??'';
            if ($mapLink!=='' && (!is_string($mapLink) || !filter_var($mapLink,FILTER_VALIDATE_URL) || !in_array(strtolower((string)parse_url($mapLink,PHP_URL_SCHEME)),['http','https'],true))) requestApiAnswer(400,['error'=>'The map link must be a valid HTTP or HTTPS URL.']);
        }
        if (isset($input['online_platform']) && (!is_string($input['online_platform']) || strlen($input['online_platform'])>120)) requestApiAnswer(400,['error'=>'Online platform must be text no longer than 120 characters.']);
        if (isset($input['additional_info']) && (!is_string($input['additional_info']) || strlen($input['additional_info'])>2000)) requestApiAnswer(400,['error'=>'Additional information must be text no longer than 2000 characters.']);
        $customerId=rdbUserId($pdo,$user['user_id']); $interpreterId=rdbUserId($pdo,$input['inter_id']);
        $pdo->beginTransaction(); rdbLockProfessional($pdo,'interpreter_request',$interpreterId);
        $existing=rdbRowsForCapacity($pdo,'interpreter_request','interpreter_id',$interpreterId);
        requestApiAssertBookingCapacity($existing,'inter_id',$input['inter_id'],$user['user_id'],$start,$duration);
        $preferences=is_array($input['preferences']??null)?$input['preferences']:[];
        $gender=$preferences['gender_preference']??($input['gender_preference']??'any');
        if (!in_array($gender,['any','male','female','no_preference'],true)) $gender='any';
        $record=['request_id'=>'ir-'.bin2hex(random_bytes(6)),'cust_id'=>$user['user_id'],'inter_id'=>$input['inter_id'],'appointment_datetime'=>$input['appointment_datetime'],'expected_duration'=>$duration,'service_method'=>$input['service_method'],'location'=>$input['location']??null,'location_details'=>$details,'online_platform'=>$input['online_platform']??null,'purpose'=>trim($input['purpose']),'preferences'=>$preferences,'additional_info'=>$input['additional_info']??null,'created_at'=>gmdate('Y-m-d\TH:i:s\Z'),'status'=>'pending','decision'=>null,'cancelled_at'=>null,'completed_at'=>null];
        $q=$pdo->prepare('INSERT INTO interpreter_request (legacy_request_id,customer_id,interpreter_id,appointment_datetime,expected_duration,service_method,location,location_place_type,location_map_link,location_details,online_platform,purpose,gender_preference,preferences,additional_info,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,\'pending\')');
        $q->execute([$record['request_id'],$customerId,$interpreterId,rdbDateIn($record['appointment_datetime']),$duration,$record['service_method'],$record['location'],$details['place_type']??null,$details['map_link']??null,rdbJson($details),$record['online_platform'],$record['purpose'],$gender,rdbJson($preferences),$record['additional_info']]);
        $pdo->commit(); uaNotifyRequestEvent($record['inter_id'],'request','New request','A customer sent you a new request.',$record['request_id'],'#incoming'); requestApiAnswer(201,$record);
    }
    if (!$id) requestApiAnswer(400,['error'=>'A request id is required.']);
    $row=rdbGetRequest($pdo,'interpreter_request',$id); if (!$row) requestApiAnswer(404,['error'=>'Request not found.']);
    $record=rdbInterpreterOut($pdo,$row);
    if ($method==='PUT') {
        if (!requestApiVisibleTo($record,$user,'inter_id')) requestApiAnswer(404,['error'=>'Request not found.']);
        $input=requestApiInput(); $pdo->beginTransaction();
        $lock=$pdo->prepare('SELECT * FROM interpreter_request WHERE request_id=? FOR UPDATE'); $lock->execute([$row['request_id']]); $row=$lock->fetch();
        if (!$row) { $pdo->rollBack(); requestApiAnswer(404,['error'=>'Request not found.']); }
        [$status,$decision,$decisionDate,$decisionReason,$decidedBy,$cancelled,$completed]=rdbApplyStatus($pdo,$row,$user,'inter_id',$input);
        $q=$pdo->prepare('UPDATE interpreter_request SET status=?,decision_metadata=?,decision_date=?,decision_reason=?,decided_by=?,cancelled_at=?,completed_at=? WHERE request_id=?');
        $q->execute([$status,$decision,$decisionDate,$decisionReason,$decidedBy,$cancelled,$completed,$row['request_id']]);
        $pdo->commit(); $updated=rdbInterpreterOut($pdo,rdbGetRequest($pdo,'interpreter_request',$id));
        $recipient=$updated['status']==='cancelled'?$updated['inter_id']:$updated['cust_id']; $link=$updated['status']==='cancelled'?'#incoming':'#requests';
        uaNotifyRequestEvent($recipient,'request','Request updated','Your request status is now '.$updated['status'].'.',$updated['request_id'],$link); requestApiAnswer(200,$updated);
    }
    if ($method==='DELETE') {
        if (!requestApiHasRole($user,'admin') && !(requestApiHasRole($user,'customer') && $record['cust_id']===$user['user_id'])) requestApiAnswer(403,['error'=>'You cannot delete this request.']);
        $q=$pdo->prepare('DELETE FROM interpreter_request WHERE request_id=?'); $q->execute([$row['request_id']]); requestApiAnswer(204);
    }
} catch (Throwable $e) { if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) $pdo->rollBack(); error_log('Interpreter requests API: '.$e->getMessage()); requestApiAnswer(500,['error'=>'The request could not be completed.']); }

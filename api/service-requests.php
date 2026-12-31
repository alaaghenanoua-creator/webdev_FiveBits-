<?php
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
require_once __DIR__ . '/notification-functions.php';
require_once __DIR__ . '/request-auth.php';
require_once __DIR__ . '/request-db-common.php';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$id = $_GET['id'] ?? null;
try {
    $user = requestApiCurrentUser();
    if ($method === 'GET') {
        if (!requestApiHasRole($user,'admin') && !requestApiHasRole($user,'customer') && !requestApiHasRole($user,'service_provider')) requestApiAnswer(403,['error'=>'You cannot view service requests.']);
        $s=$pdo->query('SELECT * FROM service_request ORDER BY request_id ASC'); $visible=[];
        foreach ($s->fetchAll() as $row) {
            $r=rdbServiceOut($pdo,$row);
            if (!requestApiVisibleTo($r,$user,'serv_id')) continue;
            $visible[]=requestApiProtectVisibleRecord($r,$user,'serv_id');
        }
        if ($id===null) requestApiAnswer(200,$visible);
        foreach($visible as $r) if (($r['request_id']??null)===$id) requestApiAnswer(200,$r);
        requestApiAnswer(404,['error'=>'Request not found.']);
    }
    if (!in_array($method,['POST','PUT','DELETE'],true)) { header('Allow: GET, POST, PUT, DELETE'); requestApiAnswer(405,['error'=>'Method not allowed.']); }
    if ($method==='POST') {
        requestApiRequireCustomer($user); $input=requestApiInput();
        if (!isset($input['serv_id']) || trim((string)$input['serv_id'])==='') requestApiAnswer(400,['error'=>'serv_id is required.']);
        requestApiValidateCommon($input); requestApiRequireApprovedProfessional($input['serv_id'],'service_provider');
        requestApiValidateProfessionalMethod($input['serv_id'],$input['service_method']);
        $duration=requestApiProfessionalSlotDuration($input['serv_id']);
        $start=requestApiValidateAppointment($input['requested_datetime'],$duration);
        if (isset($input['additional_info']) && (!is_string($input['additional_info']) || strlen($input['additional_info'])>2000)) requestApiAnswer(400,['error'=>'Additional information must be text no longer than 2000 characters.']);
        $customerId=rdbUserId($pdo,$user['user_id']); $providerId=rdbUserId($pdo,$input['serv_id']);
        $pdo->beginTransaction(); rdbLockProfessional($pdo,'service_request',$providerId);
        $existing=rdbRowsForCapacity($pdo,'service_request','provider_id',$providerId);
        requestApiAssertBookingCapacity($existing,'serv_id',$input['serv_id'],$user['user_id'],$start,$duration);
        $providerServiceId=null;
        $legacyService=$input['provider_service_id']??($input['service_id']??null);
        if (is_string($legacyService) && $legacyService!=='') {
            $q=$pdo->prepare('SELECT provider_service_id FROM provider_service WHERE legacy_service_id=? AND provider_id=? AND is_active=1 LIMIT 1'); $q->execute([$legacyService,$providerId]); $v=$q->fetchColumn();
            if ($v===false) { $pdo->rollBack(); requestApiAnswer(400,['error'=>'The selected provider service is not available.']); } $providerServiceId=(int)$v;
        }
        $record=['request_id'=>'sr-'.bin2hex(random_bytes(6)),'cust_id'=>$user['user_id'],'serv_id'=>$input['serv_id'],'requested_datetime'=>$input['requested_datetime'],'service_method'=>$input['service_method'],'purpose'=>$input['purpose']??null,'expected_duration'=>$duration,'additional_info'=>$input['additional_info']??null,'created_at'=>gmdate('Y-m-d\TH:i:s\Z'),'status'=>'pending','decision'=>null,'cancelled_at'=>null,'completed_at'=>null];
        $q=$pdo->prepare('INSERT INTO service_request (legacy_request_id,customer_id,provider_id,provider_service_id,requested_datetime,expected_duration,service_method,purpose,additional_info,status) VALUES (?,?,?,?,?,?,?,?,?,\'pending\')');
        $q->execute([$record['request_id'],$customerId,$providerId,$providerServiceId,rdbDateIn($input['requested_datetime']),$duration,$input['service_method'],$record['purpose'],$record['additional_info']]);
        $pdo->commit(); uaNotifyRequestEvent($record['serv_id'],'request','New request','A customer sent you a new request.',$record['request_id'],'#service-requests'); requestApiAnswer(201,$record);
    }
    if (!$id) requestApiAnswer(400,['error'=>'A request id is required.']);
    $row=rdbGetRequest($pdo,'service_request',$id); if (!$row) requestApiAnswer(404,['error'=>'Request not found.']);
    $record=rdbServiceOut($pdo,$row);
    if ($method==='PUT') {
        if (!requestApiVisibleTo($record,$user,'serv_id')) requestApiAnswer(404,['error'=>'Request not found.']);
        $input=requestApiInput(); $pdo->beginTransaction();
        $lock=$pdo->prepare('SELECT * FROM service_request WHERE request_id=? FOR UPDATE'); $lock->execute([$row['request_id']]); $row=$lock->fetch();
        if (!$row) { $pdo->rollBack(); requestApiAnswer(404,['error'=>'Request not found.']); }
        [$status,$decision,$decisionDate,$decisionReason,$decidedBy,$cancelled,$completed]=rdbApplyStatus($pdo,$row,$user,'serv_id',$input);
        $q=$pdo->prepare('UPDATE service_request SET status=?,decision_metadata=?,decision_date=?,decision_reason=?,decided_by=?,cancelled_at=?,completed_at=? WHERE request_id=?');
        $q->execute([$status,$decision,$decisionDate,$decisionReason,$decidedBy,$cancelled,$completed,$row['request_id']]);
        $pdo->commit(); $updated=rdbServiceOut($pdo,rdbGetRequest($pdo,'service_request',$id));
        $recipient=$updated['status']==='cancelled'?$updated['serv_id']:$updated['cust_id']; $link=$updated['status']==='cancelled'?'#service-requests':'#requests';
        uaNotifyRequestEvent($recipient,'request','Request updated','Your request status is now '.$updated['status'].'.',$updated['request_id'],$link); requestApiAnswer(200,$updated);
    }
    if ($method==='DELETE') {
        if (!requestApiHasRole($user,'admin') && !(requestApiHasRole($user,'customer') && $record['cust_id']===$user['user_id'])) requestApiAnswer(403,['error'=>'You cannot delete this request.']);
        $q=$pdo->prepare('DELETE FROM service_request WHERE request_id=?'); $q->execute([$row['request_id']]); requestApiAnswer(204);
    }
} catch (Throwable $e) { if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) $pdo->rollBack(); error_log('Service requests API: '.$e->getMessage()); requestApiAnswer(500,['error'=>'The request could not be completed.']); }

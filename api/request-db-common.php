<?php
/* PDO adapter for the two request endpoints. Keeps legacy API identifiers and JSON response shapes. */
require_once __DIR__ . '/db.php';

function rdbUserId(PDO $pdo, $legacyId) {
    $s = $pdo->prepare('SELECT user_id FROM `user` WHERE legacy_user_id = ? LIMIT 1');
    $s->execute([$legacyId]);
    $id = $s->fetchColumn();
    if ($id === false) requestApiAnswer(404, ['error' => 'The selected account was not found in the database.']);
    return (int)$id;
}
function rdbLegacyId(PDO $pdo, $id) {
    if ($id === null) return null;
    $s = $pdo->prepare('SELECT legacy_user_id FROM `user` WHERE user_id = ? LIMIT 1');
    $s->execute([(int)$id]);
    $v = $s->fetchColumn();
    return $v === false ? null : $v;
}
function rdbDateOut($value) {
    if (!$value) return null;
    try { return (new DateTimeImmutable($value, new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z'); }
    catch (Throwable $e) { return $value; }
}
function rdbDateIn($value) {
    try { return (new DateTimeImmutable($value))->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s'); }
    catch (Throwable $e) { requestApiAnswer(400, ['error' => 'Invalid date and time.']); }
}
function rdbJson($value) {
    if ($value === null || $value === '') return null;
    if (is_string($value)) return $value;
    $json = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) throw new RuntimeException('Could not encode request JSON field.');
    return $json;
}
function rdbJsonOut($value) {
    if ($value === null || $value === '') return null;
    $decoded = json_decode($value, true);
    return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
}
function rdbServiceOut(PDO $pdo, array $r) {
    return [
        'request_id' => $r['legacy_request_id'], 'cust_id' => rdbLegacyId($pdo, $r['customer_id']),
        'serv_id' => rdbLegacyId($pdo, $r['provider_id']), 'requested_datetime' => rdbDateOut($r['requested_datetime']),
        'service_method' => $r['service_method'], 'purpose' => $r['purpose'],
        'expected_duration' => $r['expected_duration'] === null ? null : (int)$r['expected_duration'],
        'additional_info' => $r['additional_info'], 'created_at' => rdbDateOut($r['created_at']),
        'status' => $r['status'], 'decision' => rdbJsonOut($r['decision_metadata']),
        'cancelled_at' => rdbDateOut($r['cancelled_at']), 'completed_at' => rdbDateOut($r['completed_at'])
    ];
}
function rdbInterpreterOut(PDO $pdo, array $r) {
    return [
        'request_id' => $r['legacy_request_id'], 'cust_id' => rdbLegacyId($pdo, $r['customer_id']),
        'inter_id' => rdbLegacyId($pdo, $r['interpreter_id']), 'appointment_datetime' => rdbDateOut($r['appointment_datetime']),
        'expected_duration' => (int)$r['expected_duration'], 'service_method' => $r['service_method'],
        'location' => $r['location'],
        'location_details' => ($r['location_place_type'] === null && $r['location_map_link'] === null) ? rdbJsonOut($r['location_details']) : ['place_type' => $r['location_place_type'], 'map_link' => $r['location_map_link']],
        'online_platform' => $r['online_platform'], 'purpose' => $r['purpose'],
        'preferences' => rdbJsonOut($r['preferences']), 'additional_info' => $r['additional_info'],
        'created_at' => rdbDateOut($r['created_at']), 'status' => $r['status'],
        'decision' => rdbJsonOut($r['decision_metadata']), 'cancelled_at' => rdbDateOut($r['cancelled_at']),
        'completed_at' => rdbDateOut($r['completed_at'])
    ];
}
function rdbRowsForCapacity(PDO $pdo, $table, $professionalColumn, $professionalId) {
    $allowed = ['service_request' => ['provider_id','requested_datetime'], 'interpreter_request' => ['interpreter_id','appointment_datetime']];
    if (!isset($allowed[$table])) throw new RuntimeException('Invalid request table.');
    [$col, $dateCol] = $allowed[$table];
    $sql = "SELECT r.*, cu.legacy_user_id AS cust_legacy, pr.legacy_user_id AS professional_legacy FROM `$table` r JOIN `user` cu ON cu.user_id=r.customer_id JOIN `user` pr ON pr.user_id=r.`$col` WHERE r.`$col`=? AND r.status IN ('pending','accepted')";
    $s = $pdo->prepare($sql); $s->execute([$professionalId]); $out=[];
    foreach ($s->fetchAll() as $r) $out[] = [
        'cust_id'=>$r['cust_legacy'], ($table==='service_request'?'serv_id':'inter_id')=>$r['professional_legacy'],
        'requested_datetime'=>$r['requested_datetime'] ?? null, 'appointment_datetime'=>$r['appointment_datetime'] ?? null,
        'expected_duration'=>$r['expected_duration'] ?? 60, 'status'=>$r['status']
    ];
    return $out;
}
function rdbDecisionColumns(PDO $pdo, $decision) {
    if (!is_array($decision)) return [null, null, null];
    $date = isset($decision['date']) ? rdbDateIn($decision['date']) : null;
    $reason = $decision['reason'] ?? null;
    $by = !empty($decision['by']) ? rdbUserId($pdo, $decision['by']) : null;
    return [$date, $reason, $by];
}
function rdbGetRequest(PDO $pdo, $table, $id) {
    $s=$pdo->prepare("SELECT * FROM `$table` WHERE legacy_request_id=? LIMIT 1"); $s->execute([$id]); return $s->fetch();
}
function rdbLockProfessional(PDO $pdo, $table, $id) {
    $profile = $table === 'service_request' ? 'service_provider' : 'interpreter';
    $s=$pdo->prepare("SELECT user_id FROM `$profile` WHERE user_id=? FOR UPDATE"); $s->execute([$id]);
    if (!$s->fetchColumn()) requestApiAnswer(400, ['error'=>'The selected professional profile was not found.']);
}
function rdbApplyStatus(PDO $pdo, array $row, array $user, $recipientField, $input) {
    $status = $input['status'] ?? '';
    $recipientId = $recipientField === 'inter_id' ? rdbLegacyId($pdo, $row['interpreter_id']) : rdbLegacyId($pdo, $row['provider_id']);
    $customerId = rdbLegacyId($pdo, $row['customer_id']);
    $isAdmin = requestApiHasRole($user, 'admin');
    $isCustomer = requestApiHasRole($user, 'customer') && $customerId === $user['user_id'];
    $role = $recipientField === 'inter_id' ? 'interpreter' : 'service_provider';
    $isRecipient = requestApiHasRole($user, $role) && $recipientId === $user['user_id'];
    $current = $row['status'];
    $decision = rdbJsonOut($row['decision_metadata']);
    $cancelled = $row['cancelled_at']; $completed = $row['completed_at'];
    if ($status === 'cancelled') {
        if (!$isCustomer && !$isAdmin) requestApiAnswer(403, ['error'=>'Only the customer who created this request can cancel it.']);
        if (!in_array($current, ['pending','accepted'], true)) requestApiAnswer(409, ['error'=>'Only pending or accepted requests can be cancelled.']);
        $cancelled = gmdate('Y-m-d H:i:s'); $decision = null;
    } elseif ($status === 'accepted' || $status === 'rejected') {
        if (!$isRecipient && !$isAdmin) requestApiAnswer(403, ['error'=>'You are not allowed to update this request.']);
        if ($current !== 'pending') requestApiAnswer(409, ['error'=>'Only pending requests can be accepted or rejected.']);
        $di = is_array($input['decision'] ?? null) ? $input['decision'] : [];
        $reason = $input['reason'] ?? ($di['reason'] ?? null);
        if ($reason !== null && !is_string($reason)) requestApiAnswer(400, ['error'=>'The decision reason must be text.']);
        if ($status === 'rejected' && trim((string)$reason) === '') requestApiAnswer(400, ['error'=>'A reason is required when rejecting a request.']);
        $decision = ['decision'=>$status,'date'=>gmdate('Y-m-d\TH:i:s\Z'),'reason'=>$status==='rejected'?trim((string)$reason):null,'by'=>$user['user_id']];
        $cancelled = null;
    } elseif ($status === 'completed') {
        if (!$isRecipient) requestApiAnswer(403, ['error'=>'Only the assigned professional can complete this request.']);
        if ($current !== 'accepted') requestApiAnswer(409, ['error'=>'Only accepted requests can be marked as completed.']);
        $completed = gmdate('Y-m-d H:i:s');
    } else requestApiAnswer(400, ['error'=>'Status must be accepted, rejected, cancelled, or completed.']);
    [$decisionDate,$decisionReason,$decidedBy] = rdbDecisionColumns($pdo, $decision);
    return [$status, rdbJson($decision), $decisionDate, $decisionReason, $decidedBy, $cancelled, $completed];
}

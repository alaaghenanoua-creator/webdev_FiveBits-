<?php
// Copies one account from data/users.json into MySQL (safe to run many times).
function dbSyncUser(PDO $pdo, $legacyId) {
    $users = json_decode(file_get_contents(__DIR__ . '/../data/users.json'), true) ?: [];
    $u = null;
    foreach ($users as $candidate) {
        if (($candidate['user_id'] ?? null) === $legacyId) { $u = $candidate; break; }
    }
    if (!$u) return null;

    $pdo->prepare('INSERT INTO `user`
            (legacy_user_id, full_name, email, phone, password_hash, gender, account_status, verification_status)
        VALUES (?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE user_id=LAST_INSERT_ID(user_id), full_name=VALUES(full_name),
            phone=VALUES(phone), password_hash=VALUES(password_hash),
            account_status=VALUES(account_status), verification_status=VALUES(verification_status)')
        ->execute([
            $legacyId, $u['full_name'], $u['email'], $u['phone'] ?? null, $u['password_hash'] ?? '',
            $u['gender'] ?? 'unspecified', $u['account_status'] ?? 'pending_verification',
            $u['verification_status'] ?? 'pending'
        ]);
    $id = (int)$pdo->lastInsertId();

    $roles = $u['roles'] ?? [];
    $addRole = $pdo->prepare('INSERT IGNORE INTO user_role (user_id, role_id)
        SELECT ?, role_id FROM `role` WHERE role_name = ?');
    foreach ($roles as $role) $addRole->execute([$id, $role]);

    if (in_array('customer', $roles, true)) {
        $pdo->prepare('INSERT IGNORE INTO customer (user_id) VALUES (?)')->execute([$id]);
    }
    if (in_array('interpreter', $roles, true)) {
        $pdo->prepare('INSERT IGNORE INTO interpreter (user_id) VALUES (?)')->execute([$id]);
    }
    if (in_array('service_provider', $roles, true)) {
        $pdo->prepare('INSERT IGNORE INTO service_provider (user_id, organization_name) VALUES (?,?)')
            ->execute([$id, $u['full_name']]);
    }
    return $id;
}
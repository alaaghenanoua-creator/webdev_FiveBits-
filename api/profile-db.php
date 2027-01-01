<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/db-sync.php';

const PDB_COLUMNS = [
    'customer' => ['address', 'bio', 'communication', 'reading_writing', 'other_languages',
        'accessibility_needs', 'interpreter_needs'],
    'interpreter' => ['bio', 'hourly_rate', 'years_experience', 'service_methods'],
    'teacher' => ['bio', 'years_experience', 'specialties'],
    'service_provider' => ['organization_name', 'service_type', 'operator_name', 'description',
        'website', 'team_size'],
    'admin' => ['bio'],
];
const PDB_JSON = ['accessibility_needs', 'interpreter_needs', 'specialties'];

function pdbRun(PDO $pdo, $sql, $params = []) {
    $s = $pdo->prepare($sql);
    $s->execute($params);
    return $s;
}

function pdbSave(PDO $pdo, $legacyId, $role, array $p) {
    $id = dbSyncUser($pdo, $legacyId);
    if ($id === null || !isset(PDB_COLUMNS[$role])) return;

    if (array_key_exists('profile_picture', $p)) {
        pdbRun($pdo, 'UPDATE `user` SET profile_picture=? WHERE user_id=?', [$p['profile_picture'], $id]);
    }
    if ($role === 'service_provider') {
        pdbRun($pdo, 'INSERT IGNORE INTO service_provider (user_id, organization_name) VALUES (?,?)',
            [$id, $p['organization_name'] ?? '']);
    } else {
        pdbRun($pdo, "INSERT IGNORE INTO `$role` (user_id) VALUES (?)", [$id]);
    }

    $values = [];
    foreach (PDB_COLUMNS[$role] as $col) {
        if (!array_key_exists($col, $p)) continue;
        $v = $p[$col];
        if (in_array($col, PDB_JSON, true)) $v = json_encode($v, JSON_UNESCAPED_UNICODE);
        elseif (is_array($v)) $v = implode($col === 'service_methods' ? ',' : ', ', $v);
        if ($v === '' && in_array($col, ['hourly_rate', 'years_experience', 'team_size'], true)) $v = null;
        $values[$col] = $v;
    }
    if (isset($p['location']) && is_array($p['location']) && $role !== 'admin') {
        $values['city'] = $p['location']['city'] ?? null;
        $values['country'] = $p['location']['country'] ?? null;
        if ($role === 'service_provider') $values['address'] = $p['location']['address'] ?? null;
    }
    if ($values) {
        $set = implode(',', array_map(fn($c) => "`$c`=?", array_keys($values)));
        pdbRun($pdo, "UPDATE `$role` SET $set WHERE user_id=?", [...array_values($values), $id]);
    }

    if ($role === 'customer' && array_key_exists('sign_language', $p)) {
        $name = trim((string)$p['sign_language']);
        if ($name !== '') pdbRun($pdo, 'INSERT IGNORE INTO sign_language (name) VALUES (?)', [$name]);
        pdbRun($pdo, 'UPDATE customer SET sign_language_id=
            (SELECT sign_language_id FROM sign_language WHERE name=?) WHERE user_id=?', [$name, $id]);
    }
    if ($role === 'customer' && array_key_exists('emergency_contact', $p)) {
        pdbRun($pdo, 'DELETE FROM emergency_contact WHERE customer_id=?', [$id]);
        $c = $p['emergency_contact'];
        if (!empty($c['name']) || !empty($c['phone'])) {
            pdbRun($pdo, 'INSERT INTO emergency_contact (customer_id,name,relation,phone) VALUES (?,?,?,?)',
                [$id, $c['name'] ?? '', $c['relation'] ?? null, $c['phone'] ?? '']);
        }
    }
    if ($role === 'interpreter' && is_array($p['languages'] ?? null)) {
        pdbRun($pdo, 'DELETE FROM interpreter_language WHERE interpreter_id=?', [$id]);
        foreach ($p['languages'] as $name) {
            pdbRun($pdo, 'INSERT IGNORE INTO sign_language (name) VALUES (?)', [$name]);
            pdbRun($pdo, 'INSERT IGNORE INTO interpreter_language (interpreter_id, sign_language_id)
                SELECT ?, sign_language_id FROM sign_language WHERE name=?', [$id, $name]);
        }
    }
}

function pdbLoad(PDO $pdo, $legacyId, $role) {
    if (!isset(PDB_COLUMNS[$role])) return [];
    $r = pdbRun($pdo, "SELECT t.*, u.user_id AS uid, u.profile_picture FROM `user` u
        JOIN `$role` t ON t.user_id=u.user_id WHERE u.legacy_user_id=?", [$legacyId])->fetch();
    if (!$r) return [];
    $id = $r['uid'];
    $p = [];
    foreach ([...PDB_COLUMNS[$role], 'profile_picture'] as $col) {
        $v = $r[$col] ?? null;
        if ($v === null) continue;
        if (in_array($col, PDB_JSON, true)) $v = json_decode($v, true);
        elseif (in_array($col, ['other_languages', 'service_methods'], true)) {
            $v = array_values(array_filter(array_map('trim', explode(',', $v)), 'strlen'));
        } elseif (in_array($col, ['hourly_rate', 'years_experience', 'team_size'], true)) $v += 0;
        $p[$col] = $v;
    }
    if (isset($r['city'])) {
        $p['location'] = ['city' => $r['city'], 'country' => $r['country'] ?? ''];
        if ($role === 'service_provider') $p['location']['address'] = $r['address'] ?? '';
    }
    if ($role === 'customer') {
        $name = pdbRun($pdo, 'SELECT s.name FROM customer c JOIN sign_language s
            ON s.sign_language_id=c.sign_language_id WHERE c.user_id=?', [$id])->fetchColumn();
        if ($name !== false) $p['sign_language'] = $name;
        $c = pdbRun($pdo, 'SELECT name,relation,phone FROM emergency_contact WHERE customer_id=?', [$id])->fetch();
        if ($c) $p['emergency_contact'] = $c;
    }
    if ($role === 'interpreter') {
        $langs = pdbRun($pdo, 'SELECT s.name FROM interpreter_language l JOIN sign_language s
            ON s.sign_language_id=l.sign_language_id WHERE l.interpreter_id=?', [$id])->fetchAll(PDO::FETCH_COLUMN);
        if ($langs) $p['languages'] = $langs;
    }
    return $p;
}
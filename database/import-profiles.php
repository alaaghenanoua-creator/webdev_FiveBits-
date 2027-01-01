<?php
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require __DIR__ . '/../api/profile-db.php';

$rows = json_decode(file_get_contents(__DIR__ . '/../data/profiles.json'), true) ?: [];
foreach ($rows as $row) {
    pdbSave($pdo, $row['user_id'], $row['role'], $row['profile'] ?? []);
    echo "{$row['user_id']} ({$row['role']}) imported\n";
}
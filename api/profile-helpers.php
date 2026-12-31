<?php
header("Content-Type: application/json; charset=UTF-8");

function answer($status, $data = null) {
    http_response_code($status);
    if ($data !== null) echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function saveProfiles($file, $profiles) {
    $json = json_encode(array_values($profiles), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    if ($json === false || file_put_contents($file, $json, LOCK_EX) === false) {
        answer(500, ["error" => "Could not save the profile"]);
    }
}

function onlyFields($input, $fields) {
    return array_intersect_key($input, array_flip($fields));
}

function handleProfiles($file, $privateField, $fields) {
    $profiles = json_decode(@file_get_contents($file), true);
    if (!is_array($profiles)) answer(500, ["error" => "Invalid JSON storage file"]);

    $method = $_SERVER["REQUEST_METHOD"];
    $id = $_GET["id"] ?? null;
    $index = null;
    foreach ($profiles as $i => $profile) {
        if ($id !== null && $profile["user_id"] === $id) $index = $i;
    }

    // GET: approved profiles only, without the private document
    if ($method === "GET") {
        $public = [];
        foreach ($profiles as $profile) {
            if (($profile["verification_status"] ?? "") === "approved") {
                unset($profile[$privateField]);
                $public[$profile["user_id"]] = $profile;
            }
        }
        if ($id === null) answer(200, array_values($public));
        if (isset($public[$id])) answer(200, $public[$id]);
        answer(404, ["error" => "Profile not found"]);
    }

    if (!in_array($method, ["POST", "PUT", "DELETE"])) answer(405, ["error" => "Method not allowed"]);

    // Writing needs a signed-in user
    session_start();
    $userId = $_SESSION["user_id"] ?? null;
    if ($userId === null) answer(401, ["error" => "Please sign in first"]);
    $isAdmin = false;
    $users = json_decode(@file_get_contents(__DIR__ . "/../data/users.json"), true);
    foreach ((array)$users as $user) {
        if ($user["user_id"] === $userId) $isAdmin = in_array("admin", $user["roles"]);
    }

    $input = [];
    if ($method !== "DELETE") {
        if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
            answer(415, ["error" => "Send the data as application/json"]);
        }
        $input = json_decode(file_get_contents("php://input"), true);
        if (!is_array($input)) answer(400, ["error" => "Invalid JSON input"]);
    }

    if ($method === "POST") {
        $newId = trim((string)($input["user_id"] ?? ""));
        if ($newId === "") answer(400, ["error" => "user_id is required"]);
        if (!$isAdmin && $newId !== $userId) answer(403, ["error" => "Not your profile"]);
        foreach ($profiles as $profile) {
            if ($profile["user_id"] === $newId) answer(409, ["error" => "Profile already exists"]);
        }
        $profile = ["user_id" => $newId] + onlyFields($input, $fields);
        $profile["verification_status"] = "pending";
        $profiles[] = $profile;
        saveProfiles($file, $profiles);
        answer(201, $profile);
    }

    if ($index === null) answer(404, ["error" => "Profile not found"]);
    if (!$isAdmin && $id !== $userId) answer(403, ["error" => "Not your profile"]);

    if ($method === "PUT") {
        $profiles[$index] = array_merge($profiles[$index], onlyFields($input, $fields));
        saveProfiles($file, $profiles);
        $updated = $profiles[$index];
        unset($updated[$privateField]);
        answer(200, $updated);
    }

    unset($profiles[$index]); // DELETE
    saveProfiles($file, $profiles);
    answer(204);
}
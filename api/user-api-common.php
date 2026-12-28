<?php
// Shared helpers for the profile, settings and notifications endpoints.
header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");

class UserApiException extends Exception {
    public $status;
    public function __construct($status, $message) {
        parent::__construct($message);
        $this->status = $status;
    }
}

function uaFail($status, $message) {
    throw new UserApiException($status, $message);
}

function uaRespond($status, $body) {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function uaRun($methods, $handler) {
    try {
        $method = $_SERVER["REQUEST_METHOD"] ?? "GET";
        if (!in_array($method, $methods, true)) {
            header("Allow: " . implode(", ", $methods));
            uaFail(405, "Method not allowed.");
        }
        $input = [];
        if ($method !== "GET") {
            if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
                uaFail(415, "Send application/json.");
            }
            $raw = file_get_contents("php://input", false, null, 0, 5000001);
            if ($raw === false || strlen($raw) > 5000000) uaFail(413, "Request is too large.");
            $input = json_decode($raw, true);
            if (!is_array($input) || substr(ltrim($raw), 0, 1) !== "{") uaFail(400, "Send a JSON object.");
        }
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_set_cookie_params(["httponly" => true, "samesite" => "Lax",
                "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off"]);
            session_start();
        }
        $id = $_SESSION["user_id"] ?? null;
        session_write_close();
        if (!is_string($id) || $id === "") uaFail(401, "Please sign in first.");
        $users = uaRead("users");
        $user = null;
        foreach ($users as $candidate) {
            if (($candidate["user_id"] ?? null) === $id) { $user = $candidate; break; }
        }
        if (!$user) uaFail(401, "Your session is no longer valid.");
        if (($user["account_status"] ?? "") === "suspended") uaFail(403, "This account is suspended.");
        $result = $handler($method, $user, $input);
        uaRespond($result[0], $result[1]);
    } catch (UserApiException $e) {
        uaRespond($e->status, ["error" => $e->getMessage()]);
    } catch (Throwable $e) {
        error_log("User API: " . $e->getMessage());
        uaRespond(500, ["error" => "Could not access the data store."]);
    }
}

function uaPath($name) {
    if (!in_array($name, ["users", "profiles", "settings", "notifications", "course-qualifications", "analytics"], true)) {
        throw new RuntimeException("Invalid store name");
    }
    $path = __DIR__ . "/../data/" . $name . ".json";
    // Keep existing records available until the one-time move is completed.
    $legacy = __DIR__ . "/../user-data/" . $name . ".json";
    if ($name !== "users" && !file_exists($path) && is_file($legacy)) return $legacy;
    return $path;
}

function uaRead($name) {
    $path = uaPath($name);
    if (!file_exists($path)) return [];
    $file = fopen($path, "r");
    if (!$file) throw new RuntimeException("Cannot read store");
    try {
        if (!flock($file, LOCK_SH)) throw new RuntimeException("Cannot lock store for reading");
        $raw = stream_get_contents($file);
    } finally {
        flock($file, LOCK_UN);
        fclose($file);
    }
    $data = json_decode($raw, true);
    if (!is_array($data) || substr(ltrim((string)$raw), 0, 1) !== "[") {
        throw new RuntimeException("Invalid JSON store: " . $name);
    }
    return $data;
}

// The separate lock covers the entire read/modify/write operation.
// users.lock is also used by users.php.
function uaUpdate($name, $change) {
    $path = uaPath($name);
    $lockPath = $name === "users" ? dirname($path) . "/users.lock" : $path . ".lock";
    $lock = fopen($lockPath, "c");
    if (!$lock) throw new RuntimeException("Cannot open store lock");
    try {
        if (!flock($lock, LOCK_EX)) throw new RuntimeException("Cannot lock store");
        $rows = uaRead($name);
        $result = $change($rows);
        $json = json_encode(array_values($rows), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false || file_put_contents($path, $json, LOCK_EX) === false) {
            throw new RuntimeException("Cannot save store");
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function uaRoleKey($user) {
    $roles = $user["roles"] ?? [];
    if (in_array("admin", $roles, true)) return "admin";
    if (in_array("interpreter", $roles, true) && in_array("teacher", $roles, true)) return "interpreter_teacher";
    foreach (["interpreter", "teacher", "service_provider"] as $role) {
        if (in_array($role, $roles, true)) return $role;
    }
    return "customer";
}

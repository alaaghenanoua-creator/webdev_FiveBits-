<?php
/*
  ISHARA - Users API (authentication, registration, role upgrades, verification)

  POST ?action=register               create an account and sign in
  POST ?action=login                  sign in
  POST ?action=logout                 sign out
  GET  ?action=me                     the signed-in user
  GET  (no action, optional ?id=)     admin: all users / owner or admin: one user
  GET  ?action=role-upgrades          own requests (admin: all)
  POST ?action=role-upgrades          interpreter asks for the teacher role
  PUT  ?action=role-upgrades&id=      admin approves or rejects
  GET  ?action=verifications          own requests (admin: all)
  POST ?action=verifications          professional submits documents again
  PUT  ?action=verifications&id=      admin approves or rejects
*/

header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");

require_once __DIR__ . "/verification-storage.php";

$dataDir = __DIR__ . "/../data";
$usersFile = "$dataDir/users.json";
$upgradesFile = "$dataDir/role-upgrades.json";
$verificationsFile = "$dataDir/verifications.json";

// An error that carries its HTTP status (and the form field, if any)
class ApiError extends Exception {
    public $field;
    public function __construct($status, $message, $field = null) {
        parent::__construct($message, $status);
        $this->field = $field;
    }
}

function answer($status, $data) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function load($file) {
    if (!file_exists($file)) return [];
    $data = json_decode(file_get_contents($file), true);
    if (!is_array($data)) throw new Exception("Invalid JSON storage file: " . basename($file));
    return $data;
}

function save($file, $records) {
    $json = json_encode($records, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    if ($json === false || file_put_contents($file, $json, LOCK_EX) === false) {
        throw new Exception("Could not save " . basename($file));
    }
}

// Read one text value from the input
function text($input, $key, $label, $required = true, $max = 150) {
    $value = $input[$key] ?? "";
    if (!is_string($value) && !is_int($value)) throw new ApiError(400, "Invalid $label.", $key);
    $value = trim((string)$value);
    if ($required && $value === "") throw new ApiError(400, "$label is required.", $key);
    if (strlen($value) > $max) throw new ApiError(400, "$label is too long.", $key);
    return $value;
}

function fileName($input, $key, $label, $extensions) {
    $name = text($input, $key, $label, true, 255);
    if (!in_array(strtolower(pathinfo($name, PATHINFO_EXTENSION)), $extensions, true)) {
        throw new ApiError(400, "$label must be: " . implode(", ", $extensions) . ".", $key);
    }
    return $name;
}

function findIndex($records, $key, $value) {
    foreach ($records as $i => $record) {
        if (($record[$key] ?? null) === $value) return $i;
    }
    return -1;
}

function newId($prefix) {
    return $prefix . "-" . bin2hex(random_bytes(6));
}

function dashboardFor($roles) {
    if (in_array("admin", $roles)) return "admin";
    if (in_array("interpreter", $roles) && in_array("teacher", $roles)) return "interpreter-teacher";
    if (in_array("service_provider", $roles)) return "service-provider";
    return $roles[0] ?? "customer";
}

// Never send the password hash to the browser
function publicUser($user) {
    unset($user["password_hash"]);
    $user["dashboard"] = dashboardFor($user["roles"]);
    return $user;
}

function signIn($user, $remember) {
    session_regenerate_id(true);
    $_SESSION["user_id"] = $user["user_id"];
    if ($remember) {
        $p = session_get_cookie_params();
        setcookie(session_name(), session_id(), [
            "expires" => time() + 60 * 60 * 24 * 30, "path" => $p["path"],
            "httponly" => true, "samesite" => "Lax"
        ]);
    }
}

function currentUser($users) {
    $i = findIndex($users, "user_id", $_SESSION["user_id"] ?? "");
    if ($i === -1) throw new ApiError(401, "Please sign in first.");
    if ($users[$i]["account_status"] === "suspended") throw new ApiError(403, "This account is suspended.");
    return $users[$i];
}

function isAdmin($user) {
    return in_array("admin", $user["roles"]);
}

function newVerification($userId, $type, $documents) {
    return [
        "verification_id" => newId("v-acc"),
        "user_id" => $userId,
        "submission_type" => $type,
        "submitted_documents" => $documents,
        "submission_date" => date("Y-m-d"),
        "status" => "pending",
        "decision_date" => null,
        "rejection_reason" => null,
        "reviewed_by" => null
    ];
}

// Validate the sign-up form and build the new account
function buildAccount($input) {
    $role = text($input, "role", "Role");
    // Admin accounts can never be created through registration
    $roles = ["customer" => ["customer", "cust"], "interpreter" => ["interpreter", "inter"],
              "provider" => ["service_provider", "prov"], "teacher" => ["teacher", "teach"]];
    if (!isset($roles[$role])) throw new ApiError(400, "Invalid role.", "role");

    $name = text($input, "name", "Name", true, 100);
    $email = strtolower(text($input, "email", "Email"));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new ApiError(400, "Enter a valid email address.", "email");

    $phone = text($input, "phone", "Phone number", true, 30);
    if (!preg_match('/^(\+213|0)( ?[0-9]){8,9}$/', $phone)) throw new ApiError(400, "Enter a valid phone number.", "phone");

    $password = $input["password"] ?? "";
    // bcrypt only reads the first 72 bytes
    if (!is_string($password) || strlen($password) < 10 || strlen($password) > 72) {
        throw new ApiError(400, "Your password must be 10 to 72 characters.", "password");
    }

    $gender = null;
    if ($role !== "provider") {
        $gender = strtolower(text($input, "gender", "Gender"));
        if (!in_array($gender, ["male", "female"])) throw new ApiError(400, "Invalid gender.", "gender");
    }

    $profile = [];
    if ($role !== "teacher") {
        $profile["location"] = ["city" => text($input, "city", "City", true, 60)];
    }

    if ($role === "interpreter" || $role === "teacher") {
        $years = text($input, "experience", "Years of experience");
        if (!ctype_digit($years) || (int)$years > 60) {
            throw new ApiError(400, "Experience must be a whole number from 0 to 60.", "experience");
        }
        $profile["experience"] = (int)$years;
    }

    $documents = [];
    if ($role === "interpreter") {
        $profile["service"] = text($input, "service", "Main service");
        $services = ["Sign-language interpretation", "Deaf interpreter", "Tactile / DeafBlind interpreting"];
        if (!in_array($profile["service"], $services)) throw new ApiError(400, "Invalid service.", "service");
        $documents[] = ["type" => "identity", "name" => "National identity card",
            "reference" => fileName($input, "national_id", "National ID card", ["png", "jpg", "jpeg"])];
        $documents[] = ["type" => "certificate", "name" => "Interpreter certificate",
            "reference" => fileName($input, "certificate", "Certificate", ["png", "pdf"])];
    }
    if ($role === "provider") {
        $profile["org"] = text($input, "org", "Organization name", false);
        $profile["service"] = text($input, "service", "Main domain");
        $domains = ["Healthcare", "Legal & justice", "Education", "Employment & workplace",
            "Government & public services", "Social services & community", "Business & finance",
            "Media, arts & events", "Other"];
        if (!in_array($profile["service"], $domains)) throw new ApiError(400, "Invalid domain.", "service");
        $profile["location"]["address"] = text($input, "address", "Address", true, 200);
        $profile["address"] = $profile["location"]["address"];
    }
    if ($role === "provider" || $role === "teacher") {
        $documents[] = ["type" => "certificate", "name" => "Certificate",
            "reference" => fileName($input, "certificate", "Certificate", ["png", "pdf"])];
    }

    $status = "not_required";
    if ($role !== "customer") $status = "pending";

    $user = [
        "user_id" => newId($roles[$role][1]),
        "full_name" => $name,
        "email" => $email,
        "phone" => $phone,
        "gender" => $gender,
        "roles" => [$roles[$role][0]],
        "account_status" => $status === "pending" ? "pending_verification" : "active",
        "verification_status" => $status,
        "created_at" => date("c"),
        "profile" => $profile,
        "password_hash" => password_hash($password, PASSWORD_DEFAULT)
    ];

    return [$user, $documents, $roles[$role][0]];
}

$method = $_SERVER["REQUEST_METHOD"];
$action = $_GET["action"] ?? "";
$id = $_GET["id"] ?? null;

try {
    if (!in_array($method, ["GET", "POST", "PUT"])) {
        header("Allow: GET, POST, PUT");
        throw new ApiError(405, "Method not allowed.");
    }

    $input = [];
    if ($method !== "GET") {
        // Requiring JSON also blocks forms posted from other websites
        if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
            throw new ApiError(415, "Send the data as application/json.");
        }
        $raw = file_get_contents("php://input");
        if ($raw !== "") {
            $input = json_decode($raw, true);
            if (!is_array($input)) throw new ApiError(400, "Invalid JSON input.");
        }
    }

    session_set_cookie_params(["httponly" => true, "samesite" => "Lax"]);
    session_start();

    // One lock per request, so two people cannot register the same email at once
    $lock = fopen("$dataDir/users.lock", "c");
    if (!$lock || !flock($lock, $method === "GET" ? LOCK_SH : LOCK_EX)) {
        throw new Exception("Could not lock the data folder");
    }

    $users = load($usersFile);

    // ---------- Registration ----------
    if ($action === "register" && $method === "POST") {
        list($user, $documents, $type) = buildAccount($input);

        if (findIndex($users, "email", $user["email"]) !== -1) {
            throw new ApiError(409, "An account with this email already exists. Please sign in instead.", "email");
        }

        $users[] = $user;
        save($usersFile, $users);

        if ($documents) {
            $verifications = load($verificationsFile);
            $verifications[] = newVerification($user["user_id"], $type, $documents);
            save($verificationsFile, $verifications);
        }

        signIn($user, false);
        answer(201, publicUser($user));
    }

    // ---------- Login / logout ----------
    if ($action === "login" && $method === "POST") {
        $email = strtolower(text($input, "email", "Email"));
        $password = $input["password"] ?? "";
        $i = findIndex($users, "email", $email);

        // Same message for both cases, so nobody can discover which emails exist
        if ($i === -1 || !is_string($password) || !password_verify($password, $users[$i]["password_hash"])) {
            throw new ApiError(401, "Check your email and password, then try again.");
        }
        if ($users[$i]["account_status"] === "suspended") throw new ApiError(403, "This account is suspended.");

        signIn($users[$i], !empty($input["remember"]));
        answer(200, publicUser($users[$i]));
    }

    if ($action === "logout" && $method === "POST") {
        $_SESSION = [];
        session_destroy();
        answer(200, ["message" => "Signed out."]);
    }

    // Everything below needs a signed-in user
    $me = currentUser($users);

    if ($action === "me" && $method === "GET") answer(200, publicUser($me));

    if ($action === "" && $method === "GET") {
        if ($id === null) {
            if (!isAdmin($me)) throw new ApiError(403, "Admin access only.");
            answer(200, array_map("publicUser", $users));
        }
        if (!isAdmin($me) && $id !== $me["user_id"]) throw new ApiError(403, "You cannot view this account.");
        $i = findIndex($users, "user_id", $id);
        if ($i === -1) throw new ApiError(404, "User not found.");
        answer(200, publicUser($users[$i]));
    }

    // ---------- Role upgrades and verification requests ----------
    if ($action !== "role-upgrades" && $action !== "verifications") {
        throw new ApiError(404, "Unknown action.");
    }

    $isUpgrade = $action === "role-upgrades";
    $file = $isUpgrade ? $upgradesFile : $verificationsFile;
    $key = $isUpgrade ? "request_id" : "verification_id";
    $records = load($file);

    if ($method === "GET") {
        if (!isAdmin($me)) {
            $records = array_values(array_filter($records, function ($r) use ($me) {
                return $r["user_id"] === $me["user_id"];
            }));
        }
        answer(200, $records);
    }

    if ($method === "POST") {
        foreach ($records as $r) {
            if ($r["user_id"] === $me["user_id"] && $r["status"] === "pending") {
                throw new ApiError(409, "You already have a request waiting for review.");
            }
        }

        if ($isUpgrade) {
            if (!in_array("interpreter", $me["roles"])) {
                throw new ApiError(403, "Only interpreters can request the teaching role.");
            }
            if (in_array("teacher", $me["roles"])) throw new ApiError(409, "You already have the teacher role.");

            $record = [
                "request_id" => newId("ru"),
                "user_id" => $me["user_id"],
                "requested_role" => "teacher",
                "qualification_documents" => [["type" => "qualification", "name" => "Teaching qualification",
                    "reference" => text($input, "qualification_document_reference", "Qualification document", true, 255)]],
                "specialty" => text($input, "specialty", "Specialty", false),
                "submission_date" => date("Y-m-d"),
                "status" => "pending",
                "decision_date" => null,
                "rejection_reason" => null,
                "reviewed_by" => null
            ];
        } else {
            $types = array_values(array_intersect($me["roles"], ["interpreter", "teacher", "service_provider"]));
            if (!$types) throw new ApiError(403, "Only professional accounts need verification.");
            if ($me["verification_status"] === "approved") throw new ApiError(409, "Your account is already verified.");
            $reference = text($input, "document_reference", "Document", true, 255);
            $record = newVerification($me["user_id"], $types[0],
                [["type" => "certificate", "name" => "Supporting document", "reference" => $reference]]);

            $i = findIndex($users, "user_id", $me["user_id"]);
            $users[$i]["verification_status"] = "pending";
            $users[$i]["account_status"] = "pending_verification";
            save($usersFile, $users);
        }

        $records[] = $record;
        save($file, $records);
        answer(201, $record);
    }

    // PUT: the admin's decision
    if (!isAdmin($me)) throw new ApiError(403, "Admin access only.");

    $i = findIndex($records, $key, $id);
    if ($i === -1) throw new ApiError(404, "Request not found.");
    if ($records[$i]["status"] !== "pending") throw new ApiError(409, "This request has already been reviewed.");

    $decision = text($input, "decision", "Decision");
    if ($decision !== "approved" && $decision !== "rejected") {
        throw new ApiError(400, "Decision must be approved or rejected.", "decision");
    }
    $reason = text($input, "reason", "Rejection reason", $decision === "rejected", 500);

    if ($decision === "approved") {
        $documentKey = $isUpgrade ? "qualification_documents" : "submitted_documents";
        $documents = $records[$i][$documentKey] ?? [];
        $hasQualification = $isUpgrade ? vdHasType($documents, "qualification")
            : vdHasProfessionalDocument($documents, $records[$i]["submission_type"] ?? "");
        if (!vdAllDocumentsPresent($documents) || !$hasQualification) {
            throw new ApiError(409, "The applicant must upload the actual documents before approval.");
        }
    }

    $records[$i]["status"] = $decision;
    $records[$i]["decision_date"] = date("Y-m-d");
    $records[$i]["rejection_reason"] = $decision === "rejected" ? $reason : null;
    $records[$i]["reviewed_by"] = $me["user_id"];

    $u = findIndex($users, "user_id", $records[$i]["user_id"]);
    if ($u === -1) throw new ApiError(404, "User not found.");

    if ($isUpgrade) {
        if ($decision === "approved" && !in_array("teacher", $users[$u]["roles"])) {
            $users[$u]["roles"][] = "teacher";
        }
    } else {
        $users[$u]["verification_status"] = $decision;
        if ($users[$u]["account_status"] !== "suspended") $users[$u]["account_status"] = "active";
    }

    save($usersFile, $users);
    save($file, $records);
    answer(200, $records[$i]);

} catch (ApiError $e) {
    $error = ["error" => $e->getMessage()];
    if ($e->field) $error["field"] = $e->field;
    answer($e->getCode(), $error);
} catch (Exception $e) {
    error_log($e->getMessage());
    answer(500, ["error" => "Server error. Please try again."]);
}
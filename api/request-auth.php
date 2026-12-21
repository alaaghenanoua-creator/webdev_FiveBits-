<?php
/*
 * ISHARA request API shared helpers.
 * Authentication is taken from the PHP session created by api/users.php.
 */

function requestApiAnswer($status, $data = null) {
    http_response_code($status);
    if ($data !== null) {
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    }
    exit;
}

function requestApiLoadJson($file) {
    if (!file_exists($file)) {
        if (file_put_contents($file, "[]", LOCK_EX) === false) {
            throw new Exception("Could not create JSON storage file.");
        }
    }
    $raw = file_get_contents($file);
    $data = json_decode($raw, true);
    if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception("Invalid JSON storage file: " . basename($file));
    }
    return $data;
}

function requestApiSaveJson($file, $records) {
    $json = json_encode($records, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    if ($json === false || file_put_contents($file, $json, LOCK_EX) === false) {
        throw new Exception("Could not save " . basename($file) . ".");
    }
}


/** Acquire a stable sidecar lock before reading or modifying request storage. */
function requestApiLock($file, $exclusive = true) {
    $handle = fopen($file . ".lock", "c");
    if (!$handle || !flock($handle, $exclusive ? LOCK_EX : LOCK_SH)) {
        if (is_resource($handle)) fclose($handle);
        throw new Exception("Could not lock request storage.");
    }
    return $handle;
}

function requestApiValidateAppointment($value, $durationMinutes = 60) {
    if (!is_string($value) || trim($value) === "") {
        requestApiAnswer(400, ["error" => "An appointment date and time are required."]);
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/', $value)) {
        requestApiAnswer(400, ["error" => "Appointment date and time must be ISO 8601 with a timezone."]);
    }
    try {
        $date = new DateTimeImmutable($value);
    } catch (Throwable $e) {
        requestApiAnswer(400, ["error" => "Invalid appointment date and time."]);
    }
    if ($date->getTimestamp() <= time()) {
        requestApiAnswer(400, ["error" => "The appointment must be in the future."]);
    }
    if (!is_numeric($durationMinutes) || (float)$durationMinutes !== (float)(int)$durationMinutes || (int)$durationMinutes < 1 || (int)$durationMinutes > 1440) {
        requestApiAnswer(400, ["error" => "Appointment duration must be between 1 and 1440 minutes."]);
    }
    return $date->getTimestamp();
}

/**
 * Temporary server-side mirror of the current demo availability seed.
 * New professionals default to one concurrent booking until availability is
 * persisted server-side by the availability module.
 */
function requestApiProfessionalCapacity($professionalId) {
    $seedCapacity = [
        "inter-001" => 1,
        "inter-002" => 1,
        "inter-003" => 1,
        "serv-001" => 4,
        "serv-002" => 2
    ];
    return $seedCapacity[$professionalId] ?? 1;
}

function requestApiProfessionalSlotDuration($professionalId) {
    $seedDuration = ["serv-001" => 60, "serv-002" => 90];
    return $seedDuration[$professionalId] ?? 60;
}

function requestApiValidateProfessionalMethod($professionalId, $method) {
    // Mirror known demo profiles. Newly registered profiles do not yet persist
    // supported methods in users.json, so the frontend profile remains their
    // source until that profile field is integrated server-side.
    $seedMethods = [
        "inter-001" => ["remote", "on-site"],
        "inter-002" => ["remote", "on-site"],
        "inter-003" => ["remote"],
        "serv-001" => ["remote", "on-site"],
        "serv-002" => ["on-site"]
    ];
    if (isset($seedMethods[$professionalId]) && !in_array($method, $seedMethods[$professionalId], true)) {
        requestApiAnswer(400, ["error" => "This professional does not offer the selected service method."]);
    }
}

/** Reject duplicate submissions by the same customer and enforce slot capacity. */
function requestApiAssertBookingCapacity($requests, $recipientField, $professionalId, $customerId, $start, $durationMinutes) {
    $end = $start + ((int)$durationMinutes * 60);
    $overlapping = 0;
    foreach ($requests as $existing) {
        if (($existing[$recipientField] ?? null) !== $professionalId ||
            !in_array(($existing["status"] ?? "pending"), ["pending", "accepted"], true)) {
            continue;
        }
        $existingDate = $existing["appointment_datetime"] ?? $existing["requested_datetime"] ?? null;
        if (!$existingDate) continue;
        try { $existingStart = (new DateTimeImmutable($existingDate))->getTimestamp(); }
        catch (Throwable $e) { continue; }
        $existingDuration = (int)($existing["expected_duration"] ?? $existing["duration_minutes"] ?? 60);
        if ($existingDuration < 1) $existingDuration = 60;
        $existingEnd = $existingStart + ($existingDuration * 60);
        if ($start < $existingEnd && $end > $existingStart) {
            if (($existing["cust_id"] ?? null) === $customerId && $existingStart === $start) {
                requestApiAnswer(409, ["error" => "You already submitted a request for this professional at that time."]);
            }
            $overlapping++;
        }
    }
    $capacity = requestApiProfessionalCapacity($professionalId);
    if ($overlapping >= $capacity) {
        requestApiAnswer(409, ["error" => "This time slot has reached the professional's booking capacity. Please choose another slot."]);
    }
}

/** Hide private on-site details from the assigned interpreter until acceptance. */
function requestApiProtectVisibleRecord($request, $user, $recipientField) {
    $isAssignedProfessional = ($request[$recipientField] ?? null) === ($user["user_id"] ?? null);
    if ($recipientField === "inter_id" && $isAssignedProfessional && ($request["status"] ?? "pending") === "pending") {
        unset($request["location"], $request["location_details"], $request["additional_info"]);
    }
    return $request;
}

function requestApiCurrentUser() {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params(["httponly" => true, "samesite" => "Lax"]);
        session_start();
    }

    $userId = $_SESSION["user_id"] ?? "";
    if ($userId === "") {
        requestApiAnswer(401, ["error" => "Please sign in first."]);
    }

    $usersFile = __DIR__ . "/../data/users.json";
    $users = requestApiLoadJson($usersFile);
    foreach ($users as $user) {
        if (($user["user_id"] ?? null) === $userId) {
            if (($user["account_status"] ?? "") === "suspended") {
                requestApiAnswer(403, ["error" => "This account is suspended."]);
            }
            return $user;
        }
    }

    requestApiAnswer(401, ["error" => "Your session is no longer valid. Please sign in again."]);
}

function requestApiHasRole($user, $role) {
    return in_array($role, $user["roles"] ?? [], true);
}

function requestApiRequireCustomer($user) {
    if (!requestApiHasRole($user, "customer") || ($user["account_status"] ?? "") !== "active") {
        requestApiAnswer(403, ["error" => "Only active customer accounts can create requests."]);
    }
}

function requestApiRequireApprovedProfessional($userId, $role) {
    $users = requestApiLoadJson(__DIR__ . "/../data/users.json");
    foreach ($users as $user) {
        if (($user["user_id"] ?? null) === $userId) {
            if (
                !requestApiHasRole($user, $role) ||
                ($user["account_status"] ?? "") !== "active" ||
                ($user["verification_status"] ?? "") !== "approved"
            ) {
                requestApiAnswer(400, ["error" => "The selected professional is not currently available for requests."]);
            }
            return;
        }
    }
    requestApiAnswer(404, ["error" => "The selected professional was not found."]);
}

function requestApiInput() {
    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        requestApiAnswer(415, ["error" => "Send the data as application/json."]);
    }
    $raw = file_get_contents("php://input");
    $input = json_decode($raw, true);
    if (!is_array($input) || json_last_error() !== JSON_ERROR_NONE) {
        requestApiAnswer(400, ["error" => "Invalid JSON input."]);
    }
    return $input;
}

function requestApiVisibleTo($request, $user, $recipientField) {
    if (requestApiHasRole($user, "admin")) return true;
    if (requestApiHasRole($user, "customer")) {
        return ($request["cust_id"] ?? null) === ($user["user_id"] ?? null);
    }
    return requestApiHasRole($user, $recipientField === "inter_id" ? "interpreter" : "service_provider")
        && ($request[$recipientField] ?? null) === ($user["user_id"] ?? null);
}

function requestApiValidateCommon($request) {
    foreach (["requested_datetime", "service_method"] as $field) {
        if (!isset($request[$field]) || !is_string($request[$field]) || trim($request[$field]) === "") {
            requestApiAnswer(400, ["error" => "$field must be non-empty text."]);
        }
    }
    if (!in_array($request["service_method"], ["remote", "on-site"], true)) {
        requestApiAnswer(400, ["error" => "Invalid service method."]);
    }
    if (strtotime($request["requested_datetime"]) === false) {
        requestApiAnswer(400, ["error" => "Invalid requested date and time."]);
    }
}

/*
 * Only the assigned professional can accept/reject pending requests or
 * complete accepted requests. The customer can cancel pending/accepted ones.
 * Decision metadata follows the existing project data format:
 * { decision, date, reason, by }.
 */
function requestApiUpdateRecord($requests, $index, $user, $recipientField) {
    $input = requestApiInput();
    $status = $input["status"] ?? "";
    $record = $requests[$index];
    $currentStatus = $record["status"] ?? "pending";

    $isAdmin = requestApiHasRole($user, "admin");
    $isCustomer = requestApiHasRole($user, "customer")
        && ($record["cust_id"] ?? null) === ($user["user_id"] ?? null);
    $recipientRole = $recipientField === "inter_id" ? "interpreter" : "service_provider";
    $isRecipient = requestApiHasRole($user, $recipientRole)
        && ($record[$recipientField] ?? null) === ($user["user_id"] ?? null);

    if ($status === "cancelled") {
        if (!$isCustomer && !$isAdmin) {
            requestApiAnswer(403, ["error" => "Only the customer who created this request can cancel it."]);
        }
        if (!in_array($currentStatus, ["pending", "accepted"], true)) {
            requestApiAnswer(409, ["error" => "Only pending or accepted requests can be cancelled."]);
        }
        $record["status"] = "cancelled";
        $record["cancelled_at"] = date("c");
        $record["decision"] = null;
    } elseif ($status === "accepted" || $status === "rejected") {
        if (!$isRecipient && !$isAdmin) {
            requestApiAnswer(403, ["error" => "You are not allowed to update this request."]);
        }
        if ($currentStatus !== "pending") {
            requestApiAnswer(409, ["error" => "Only pending requests can be accepted or rejected."]);
        }
        // Existing dashboards send decision.reason; accept that contract as well
        // as a top-level reason so the API remains compatible with both callers.
        $decisionInput = is_array($input["decision"] ?? null) ? $input["decision"] : [];
        $reason = $input["reason"] ?? ($decisionInput["reason"] ?? null);
        if ($reason !== null && !is_string($reason)) {
            requestApiAnswer(400, ["error" => "The decision reason must be text."]);
        }
        if ($status === "rejected" && trim((string)$reason) === "") {
            requestApiAnswer(400, ["error" => "A reason is required when rejecting a request."]);
        }
        $record["status"] = $status;
        $record["decision"] = [
            "decision" => $status,
            "date" => date("c"),
            "reason" => $status === "rejected" ? trim((string)$reason) : null,
            "by" => $user["user_id"]
        ];
        $record["cancelled_at"] = null;
    } elseif ($status === "completed") {
        if (!$isRecipient) {
            requestApiAnswer(403, ["error" => "Only the assigned professional can complete this request."]);
        }
        if ($currentStatus !== "accepted") {
            requestApiAnswer(409, ["error" => "Only accepted requests can be marked as completed."]);
        }
        $record["status"] = "completed";
        $record["completed_at"] = date("c");
    } else {
        requestApiAnswer(400, ["error" => "Status must be accepted, rejected, cancelled, or completed."]);
    }

    return $record;
}

?>

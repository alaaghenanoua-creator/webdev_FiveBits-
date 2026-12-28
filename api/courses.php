<?php
require_once __DIR__ . "/user-api-common.php";
require_once __DIR__ . "/course-qualification-storage.php";
require_once __DIR__ . "/notification-functions.php";

function coursePublic($course) {
    $keys = ["course_id", "creator_user_id", "title", "description", "start_datetime", "duration",
        "course_type", "price", "currency", "verification_status", "level", "delivery", "venue",
        "seats", "certificate_included", "materials_included", "learn", "plan", "audience", "created_at"];
    return array_intersect_key($course, array_flip($keys));
}

function courseHistory($course) {
    if (!empty($course["verification_history"]) && is_array($course["verification_history"])) return $course;
    $decision = $course["admin_decision"] ?? [];
    $status = $course["verification_status"] ?? "pending";
    $course["verification_history"] = [[
        "verification_id" => "cv-" . $course["course_id"],
        "course_id" => $course["course_id"], "creator_user_id" => $course["creator_user_id"],
        "submission_date" => substr($course["created_at"] ?? date("c"), 0, 10),
        "status" => $status, "admin_decision" => $status,
        "decision_date" => $decision["decision_date"] ?? null,
        "rejection_reason" => $decision["rejection_reason"] ?? null,
        "reviewed_by" => $decision["reviewed_by"] ?? null
    ]];
    return $course;
}

function coursePending($course) {
    return ["verification_id" => "cv-" . bin2hex(random_bytes(12)), "course_id" => $course["course_id"],
        "creator_user_id" => $course["creator_user_id"], "submission_date" => date("Y-m-d"),
        "status" => "pending", "admin_decision" => "pending", "decision_date" => null,
        "rejection_reason" => null, "reviewed_by" => null];
}

function courseChange($change) {
    $path = __DIR__ . "/../data/courses.json";
    $lock = fopen(__DIR__ . "/../data/courses.lock", "c");
    if (!$lock) throw new RuntimeException("Cannot open course lock");
    try {
        if (!flock($lock, LOCK_EX)) throw new RuntimeException("Cannot lock courses");
        $rows = cqRead("courses");
        $result = $change($rows);
        $json = json_encode(array_values($rows), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false || file_put_contents($path, $json, LOCK_EX) === false) throw new RuntimeException("Cannot save courses");
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function courseInput($input, $owner) {
    $title = trim(is_string($input["title"] ?? null) ? $input["title"] : "");
    $description = trim(is_string($input["description"] ?? null) ? $input["description"] : "");
    $start = $input["start_datetime"] ?? "";
    $timestamp = is_string($start) ? strtotime($start) : false;
    $duration = $input["duration"] ?? 0;
    $type = $input["course_type"] ?? "";
    $price = $input["price"] ?? null;
    if (strlen($title) < 4 || strlen($title) > 150 || strlen($description) < 20 || strlen($description) > 5000)
        uaFail(400, "Add a valid title and description.");
    if ($timestamp === false || $timestamp <= time()) uaFail(400, "Choose a future course start.");
    if (!is_numeric($duration) || $duration < 15 || $duration > 480) uaFail(400, "Duration must be 15 to 480 minutes.");
    if (!in_array($type, ["free", "paid"], true) || ($type === "paid" && (!is_numeric($price) || $price <= 0)))
        uaFail(400, "Choose a valid course type and price.");
    $doc = cqResolve($owner, $input["qualification_document_reference"] ?? "");
    if (!$doc) uaFail(400, "Upload or select an available teaching certificate.");
    return ["title" => $title, "description" => $description, "start_datetime" => $start,
        "duration" => (int)$duration, "course_type" => $type, "price" => $type === "paid" ? (float)$price : null,
        "currency" => "DZD", "qualification_document_reference" => $doc["key"]];
}

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";
if ($method === "GET" && ($_GET["action"] ?? "") !== "dashboard") {
    try {
        $rows = array_values(array_filter(cqRead("courses"), function ($c) {
            return ($c["verification_status"] ?? "") === "approved" &&
                (!isset($_GET["creator_user_id"]) || $c["creator_user_id"] === $_GET["creator_user_id"]) &&
                (!isset($_GET["verification_status"]) || $c["verification_status"] === $_GET["verification_status"]);
        }));
        if (isset($_GET["id"])) {
            foreach ($rows as $c) if ($c["course_id"] === $_GET["id"]) uaRespond(200, coursePublic($c));
            uaRespond(404, ["error" => "Course not found."]);
        }
        uaRespond(200, array_map("coursePublic", $rows));
    } catch (Throwable $e) {
        error_log("Courses: " . $e->getMessage());
        uaRespond(500, ["error" => "Could not read courses."]);
    }
}

uaRun(["GET", "POST", "PUT"], function ($method, $user, $input) {
    $id = $user["user_id"];
    $roles = $user["roles"] ?? [];
    $admin = in_array("admin", $roles, true);
    if ($method === "GET") {
        $rows = [];
        foreach (cqRead("courses") as $course) {
            if ($admin || $course["creator_user_id"] === $id) $rows[] = courseHistory($course);
            elseif (($course["verification_status"] ?? "") === "approved") $rows[] = coursePublic($course);
        }
        return [200, $rows];
    }
    if ($method === "PUT" && ($_GET["action"] ?? "") === "review") {
        if (!$admin) uaFail(403, "Only administrators can review courses.");
        $decision = $input["decision"] ?? "";
        $reason = trim(is_string($input["reason"] ?? null) ? $input["reason"] : "");
        if (!in_array($decision, ["approved", "rejected"], true) || ($decision === "rejected" && $reason === ""))
            uaFail(400, "Choose a decision and provide a reason for rejection.");
        $result = courseChange(function (&$rows) use ($id, $decision, $reason) {
            foreach ($rows as &$course) {
                $course = courseHistory($course);
                foreach ($course["verification_history"] as &$review) {
                    if ($review["verification_id"] !== ($_GET["id"] ?? "")) continue;
                    if ($review["status"] !== "pending" || $course["verification_status"] !== "pending")
                        uaFail(409, "This course has already been reviewed.");
                    if ($decision === "approved" && !cqResolve($course["creator_user_id"], $course["qualification_document_reference"] ?? ""))
                        uaFail(400, "An uploaded certificate is required before approval.");
                    $review["status"] = $review["admin_decision"] = $decision;
                    $review["decision_date"] = date("Y-m-d");
                    $review["rejection_reason"] = $decision === "rejected" ? substr($reason, 0, 1000) : null;
                    $review["reviewed_by"] = $id;
                    $course["verification_status"] = $decision;
                    $course["admin_decision"] = ["decision" => $decision, "decision_date" => $review["decision_date"],
                        "rejection_reason" => $review["rejection_reason"], "reviewed_by" => $id];
                    return $course;
                }
                unset($review);
            }
            uaFail(404, "Course review not found.");
        });
        uaNotifyRequestEvent($result["creator_user_id"], "verification", "Course " . $decision,
            $result["title"] . ($decision === "rejected" ? " — " . $reason : " was approved."),
            $result["course_id"], "#courses");
        return [200, $result];
    }
    if (!in_array("teacher", $roles, true) || ($user["account_status"] ?? "") !== "active" ||
        ($user["verification_status"] ?? "") !== "approved") uaFail(403, "Only verified teachers can submit courses.");
    $clean = courseInput($input, $id);
    $result = courseChange(function (&$rows) use ($method, $id, $clean) {
        if ($method === "POST") {
            $course = array_merge($clean, ["course_id" => "c-" . bin2hex(random_bytes(12)),
                "creator_user_id" => $id, "created_at" => date("c"), "verification_status" => "pending",
                "admin_decision" => ["decision" => "pending", "decision_date" => null, "rejection_reason" => null, "reviewed_by" => null]]);
            $course["verification_history"] = [coursePending($course)];
            $rows[] = $course;
            return $course;
        }
        foreach ($rows as &$course) {
            if ($course["course_id"] !== ($_GET["id"] ?? "")) continue;
            if ($course["creator_user_id"] !== $id) uaFail(403, "Access denied.");
            if ($course["verification_status"] === "approved") uaFail(409, "Approved courses cannot be edited directly.");
            $course = courseHistory($course);
            $resubmit = $course["verification_status"] === "rejected";
            $course = array_merge($course, $clean);
            if ($resubmit) {
                $course["verification_status"] = "pending";
                $course["admin_decision"] = ["decision" => "pending", "decision_date" => null, "rejection_reason" => null, "reviewed_by" => null];
                array_unshift($course["verification_history"], coursePending($course));
            }
            return $course;
        }
        uaFail(404, "Course not found.");
    });
    if ($method === "POST" || ($method === "PUT" && $result["verification_status"] === "pending")) {
        foreach (uaRead("users") as $recipient) {
            if (!in_array("admin", $recipient["roles"] ?? [], true)) continue;
            uaNotifyRequestEvent($recipient["user_id"], "verification", "Course verification pending",
                $result["title"] . " is waiting for review.", $result["course_id"], "#course-verification");
        }
    }
    return [$method === "POST" ? 201 : 200, $result];
});

<?php
require_once __DIR__ . "/user-api-common.php";

// Only these server-owned stores are read for overview totals.
function analyticsRead($name) {
    if (!in_array($name, ["interpreter-requests", "service-requests", "course-requests",
        "verifications", "role-upgrades", "courses"], true)) throw new RuntimeException("Invalid store");
    $path = __DIR__ . "/../data/" . $name . ".json";
    if (!is_file($path)) return [];
    $file = fopen($path, "r");
    if (!$file) throw new RuntimeException("Cannot open store");
    try {
        if (!flock($file, LOCK_SH)) throw new RuntimeException("Cannot lock store");
        $rows = json_decode(stream_get_contents($file), true);
    } finally {
        flock($file, LOCK_UN);
        fclose($file);
    }
    if (!is_array($rows)) throw new RuntimeException("Invalid store");
    return $rows;
}

function analyticsOverview() {
    $users = uaRead("users");
    $counts = ["total" => count($users), "customers" => 0, "interpreters" => 0, "teachers" => 0, "providers" => 0];
    $names = [];
    foreach ($users as $user) {
        $names[$user["user_id"]] = $user["full_name"] ?? $user["user_id"];
        foreach (["customer" => "customers", "interpreter" => "interpreters", "teacher" => "teachers",
            "service_provider" => "providers"] as $role => $key) {
            if (in_array($role, $user["roles"] ?? [], true)) $counts[$key]++;
        }
    }
    $requests = ["total" => 0, "by_status" => ["pending" => 0, "accepted" => 0, "completed" => 0, "rejected" => 0, "cancelled" => 0],
        "by_type" => ["interpreter" => 0, "service" => 0, "course" => 0]];
    foreach (["interpreter" => "interpreter-requests", "service" => "service-requests", "course" => "course-requests"] as $type => $file) {
        foreach (analyticsRead($file) as $row) {
            $requests["total"]++;
            $requests["by_type"][$type]++;
            if (isset($requests["by_status"][$row["status"] ?? ""])) $requests["by_status"][$row["status"]]++;
        }
    }
    $pending = ["account" => 0, "course" => 0, "roleUpgrades" => 0];
    $decisions = ["approved" => 0, "rejected" => 0];
    $history = [];
    $courses = ["total" => 0, "approved" => 0, "pending" => 0, "rejected" => 0];
    $recordDecision = function ($status, $date, $target, $title) use (&$decisions, &$history) {
        if (!isset($decisions[$status])) return;
        $decisions[$status]++;
        if ($date) $history[] = ["decision" => $status, "created_at" => $date,
            "target_user_id" => $target, "title" => $title];
    };
    foreach (["verifications" => "account", "role-upgrades" => "roleUpgrades"] as $file => $kind) {
        foreach (analyticsRead($file) as $row) {
            $status = $row["status"] ?? "";
            if ($status === "pending") $pending[$kind]++;
            $recordDecision($status, $row["decision_date"] ?? null, $row["user_id"] ?? "",
                $kind === "account" ? "Account verification" : "Role upgrade");
        }
    }
    foreach (analyticsRead("courses") as $course) {
        $status = $course["verification_status"] ?? "";
        $courses["total"]++;
        if (isset($courses[$status]) && $status !== "total") $courses[$status]++;
        if ($status === "pending") $pending["course"]++;
        $records = $course["verification_history"] ?? [$course["admin_decision"] ?? []];
        foreach ($records as $record) {
            $recordDecision($record["status"] ?? $record["decision"] ?? "", $record["decision_date"] ?? null,
                $course["creator_user_id"] ?? "", "Course: " . ($course["title"] ?? ""));
        }
    }
    usort($history, function ($a, $b) { return strcmp($b["created_at"], $a["created_at"]); });
    foreach ($history as &$item) $item["target_name"] = $names[$item["target_user_id"]] ?? $item["target_user_id"];
    unset($item);
    // The XAMPP web server owns data/ and creates the store on first admin access.
    if (!is_file(uaPath("analytics"))) uaUpdate("analytics", function (&$rows) {});
    $stored = [];
    foreach (uaRead("analytics") as $row) if (isset($row["date"])) $stored[$row["date"]] = $row;
    $daily = [];
    $visits = 0;
    $visitors = [];
    $today = new DateTimeImmutable("today", new DateTimeZone("UTC"));
    for ($i = 11; $i >= 0; $i--) {
        $date = $today->modify("-" . $i . " days")->format("Y-m-d");
        $row = $stored[$date] ?? [];
        $accounts = array_unique($row["accounts"] ?? []);
        foreach ($accounts as $account) $visitors[$account] = true;
        $count = (int)($row["page_visits"] ?? 0);
        $visits += $count;
        $daily[] = ["date" => $date, "page_visits" => $count, "unique_visitors" => count($accounts)];
    }
    return ["users" => $counts, "pending" => $pending, "courses" => $courses,
        "requests" => $requests, "decisions" => $decisions, "history" => array_slice($history, 0, 5),
        "activity" => ["period_days" => 12, "daily" => $daily,
            "totals" => ["page_visits" => $visits, "unique_visitors" => count($visitors)]]];
}

uaRun(["GET", "POST"], function ($method, $user, $input) {
    if ($method === "GET") {
        if (!in_array("admin", $user["roles"] ?? [], true)) uaFail(403, "Admin access required.");
        return [200, analyticsOverview()];
    }
    $role = $input["role"] ?? "";
    $route = $input["route"] ?? "";
    $roles = ["admin" => ["admin"], "customer" => ["customer"], "interpreter" => ["interpreter"],
        "teacher" => ["teacher"], "service-provider" => ["service_provider"],
        "interpreter-teacher" => ["interpreter", "teacher"]];
    if (!is_string($role) || !isset($roles[$role]) || !is_string($route) ||
        !preg_match('/^[a-z0-9-]{1,60}$/D', $route)) uaFail(400, "Invalid dashboard event.");
    foreach ($roles[$role] as $required) {
        if (!in_array($required, $user["roles"] ?? [], true)) uaFail(403, "Dashboard access denied.");
    }
    $date = gmdate("Y-m-d");
    $account = hash("sha256", $user["user_id"]);
    uaUpdate("analytics", function (&$rows) use ($date, $account, $role, $route) {
        $index = null;
        foreach ($rows as $i => $row) if (($row["date"] ?? "") === $date) { $index = $i; break; }
        if ($index === null) {
            $rows[] = ["date" => $date, "page_visits" => 0, "accounts" => [], "by_role" => [], "by_route" => []];
            $index = count($rows) - 1;
        }
        $rows[$index]["page_visits"]++;
        if (!in_array($account, $rows[$index]["accounts"], true)) $rows[$index]["accounts"][] = $account;
        $rows[$index]["by_role"][$role] = ($rows[$index]["by_role"][$role] ?? 0) + 1;
        $key = $role . "/" . $route;
        $rows[$index]["by_route"][$key] = ($rows[$index]["by_route"][$key] ?? 0) + 1;
        // Keep one year of daily aggregates.
        $cutoff = gmdate("Y-m-d", time() - 365 * 86400);
        $rows = array_values(array_filter($rows, function ($row) use ($cutoff) { return ($row["date"] ?? "") >= $cutoff; }));
    });
    return [201, ["recorded" => true]];
});

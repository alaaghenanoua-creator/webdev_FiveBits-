<?php
require_once __DIR__ . "/user-api-common.php";

require_once __DIR__ . "/notification-functions.php";

uaRun(["GET", "PATCH", "PUT", "POST"], function ($method, $user, $input) {
    $id = $user["user_id"];
    if ($method === "GET") {
        $items = array_values(array_filter(uaRead("notifications"), function ($n) use ($id) {
            return ($n["user_id"] ?? null) === $id && (($_GET["unread"] ?? "") !== "1" || empty($n["read"]));
        }));
        usort($items, function ($a, $b) { return strcmp($b["created_at"] ?? "", $a["created_at"] ?? ""); });
        $all = array_filter(uaRead("notifications"), function ($n) use ($id) {
            return ($n["user_id"] ?? null) === $id && empty($n["read"]);
        });
        return [200, ["notifications" => $items, "unread_count" => count($all)]];
    }
    if ($method === "POST") {
        if (!in_array("admin", $user["roles"] ?? [], true)) uaFail(403, "Admin access required.");
        $recipient = $input["user_id"] ?? null;
        $found = false;
        foreach (uaRead("users") as $u) {
            if (($u["user_id"] ?? null) === $recipient && ($u["account_status"] ?? "") !== "suspended") $found = true;
        }
        if (!$found) uaFail(404, "Recipient not found.");
        foreach (["title" => 150, "message" => 2000, "type" => 60, "link" => 500, "related_id" => 100] as $key => $max) {
            if (isset($input[$key]) && (!is_string($input[$key]) || strlen($input[$key]) > $max)) uaFail(400, "Invalid " . $key);
        }
        if (trim($input["title"] ?? "") === "") uaFail(400, "Title is required.");
        return [201, uaCreateNotification($recipient, $input)];
    }
    $notificationId = $_GET["id"] ?? null;
    $all = ($_GET["action"] ?? "") === "read-all";
    if (!$all && (!is_string($notificationId) || $notificationId === "")) uaFail(400, "Provide id or action=read-all.");
    $result = uaUpdate("notifications", function (&$rows) use ($id, $notificationId, $all) {
        $count = 0;
        foreach ($rows as &$row) {
            if (($row["user_id"] ?? null) !== $id) continue;
            if (!$all && ($row["notification_id"] ?? null) !== $notificationId) continue;
            if (empty($row["read"])) { $row["read"] = true; $count++; }
            if (!$all) return $row;
        }
        unset($row);
        if (!$all) uaFail(404, "Notification not found.");
        return ["updated" => $count];
    });
    return [200, $result];
});

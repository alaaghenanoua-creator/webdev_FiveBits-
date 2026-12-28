<?php
require_once __DIR__ . "/user-api-common.php";

// Call this from trusted server-side event handlers after checking the recipient.
function uaCreateNotification($userId, $payload) {
    return uaUpdate("notifications", function (&$rows) use ($userId, $payload) {
        $record = [
            "notification_id" => "n-" . bin2hex(random_bytes(12)),
            "user_id" => $userId,
            "type" => $payload["type"] ?? "system",
            "title" => $payload["title"],
            "message" => $payload["message"] ?? "",
            "created_at" => date("c"),
            "read" => false,
            "link" => $payload["link"] ?? null,
            "related_id" => $payload["related_id"] ?? null
        ];
        $rows[] = $record;
        return $record;
    });
}


// Request writes remain successful if notification storage is temporarily unavailable.
function uaNotifyRequestEvent($recipient, $type, $title, $message, $relatedId, $link) {
    try {
        uaCreateNotification($recipient, ["type" => $type, "title" => $title,
            "message" => $message, "related_id" => $relatedId, "link" => $link]);
    } catch (Throwable $error) {
        error_log("Could not create request notification: " . $error->getMessage());
    }
}

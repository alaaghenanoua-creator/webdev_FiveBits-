<?php
require_once __DIR__ . "/user-api-common.php";
require_once __DIR__ . "/course-qualification-storage.php";
try {
    $method = $_SERVER["REQUEST_METHOD"] ?? "GET";
    if (!in_array($method, ["GET", "POST"], true)) uaFail(405, "Method not allowed.");
    if ($method === "POST" && ($_SERVER["HTTP_X_REQUESTED_WITH"] ?? "") !== "XMLHttpRequest") uaFail(403, "Invalid upload request.");
    session_set_cookie_params(["httponly" => true, "samesite" => "Lax",
        "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off"]);
    session_start();
    $id = $_SESSION["user_id"] ?? null;
    session_write_close();
    $user = null;
    foreach (uaRead("users") as $row) if (($row["user_id"] ?? null) === $id) { $user = $row; break; }
    if (!$user || ($user["account_status"] ?? "") === "suspended") uaFail(401, "Please sign in.");
    $admin = in_array("admin", $user["roles"] ?? [], true);
    if ($method === "GET") {
        $owner = $_GET["user_id"] ?? $id;
        if (!is_string($owner) || ($owner !== $id && !$admin)) uaFail(403, "Access denied.");
        $action = $_GET["action"] ?? "list";
        if ($action === "list") uaRespond(200, cqDocuments($owner));
        $doc = cqResolve($owner, $_GET["reference"] ?? "");
        if (!$doc) uaFail(404, "No matching uploaded certificate.");
        if ($action === "view") vdServeDocument($doc);
        if ($action === "resolve") uaRespond(200, $doc);
        uaFail(400, "Unknown action.");
    }
    if (!in_array("teacher", $user["roles"] ?? [], true) ||
        ($user["account_status"] ?? "") !== "active" || ($user["verification_status"] ?? "") !== "approved") {
        uaFail(403, "Only verified teachers can upload course qualifications.");
    }
    $file = vdReceiveFile($_FILES["document"] ?? null, ["application/pdf", "image/png", "image/jpeg"]);
    try {
        $record = array_merge($file, ["qualification_id" => "q-" . bin2hex(random_bytes(12)),
            "user_id" => $id, "created_at" => date("c")]);
        uaUpdate("course-qualifications", function (&$rows) use ($record) { $rows[] = $record; });
    } catch (Throwable $e) {
        $path = vdFilePath($file["document_id"]);
        if ($path && is_file($path)) unlink($path);
        throw $e;
    }
    uaRespond(201, ["key" => "upload:" . $record["qualification_id"], "name" => "Teaching qualification",
        "reference" => $record["document_reference"], "document_id" => $record["document_id"],
        "mime_type" => $record["mime_type"]]);
} catch (UserApiException $e) {
    uaRespond($e->status, ["error" => $e->getMessage()]);
} catch (Throwable $e) {
    error_log("Course qualification: " . $e->getMessage());
    uaRespond(500, ["error" => "Could not access qualification documents."]);
}

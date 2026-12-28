<?php
require_once __DIR__ . "/user-api-common.php";
require_once __DIR__ . "/verification-storage.php";

try {
    $method = $_SERVER["REQUEST_METHOD"] ?? "GET";
    if (!in_array($method, ["GET", "POST"], true)) {
        header("Allow: GET, POST");
        uaFail(405, "Method not allowed.");
    }
    if ($method === "POST" && ($_SERVER["HTTP_X_REQUESTED_WITH"] ?? "") !== "XMLHttpRequest") {
        uaFail(403, "Invalid upload request.");
    }
    session_set_cookie_params(["httponly" => true, "samesite" => "Lax",
        "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off"]);
    session_start();
    $userId = $_SESSION["user_id"] ?? null;
    session_write_close();
    $user = null;
    foreach (uaRead("users") as $row) if (($row["user_id"] ?? null) === $userId) { $user = $row; break; }
    if (!$user || ($user["account_status"] ?? "") === "suspended") uaFail(401, "Please sign in.");
    if ($method === "GET" && !in_array("admin", $user["roles"] ?? [], true)) uaFail(403, "Admin access required.");

    $kind = $_GET["kind"] ?? "verification";
    if (!in_array($kind, ["verification", "role-upgrade"], true)) uaFail(400, "Invalid document type.");
    $id = $_GET["id"] ?? "";
    if (!is_string($id) || $id === "" || strlen($id) > 100) uaFail(400, "A request ID is required.");
    $file = __DIR__ . "/../data/" . ($kind === "verification" ? "verifications.json" : "role-upgrades.json");
    $key = $kind === "verification" ? "verification_id" : "request_id";
    $docsKey = $kind === "verification" ? "submitted_documents" : "qualification_documents";

    // Match users.php's lock so decisions and uploads cannot race.
    $lock = fopen(__DIR__ . "/../data/users.lock", "c");
    if (!$lock || !flock($lock, $method === "POST" ? LOCK_EX : LOCK_SH)) {
        throw new RuntimeException("Cannot lock verification records.");
    }
    try {
        $records = json_decode(file_get_contents($file), true);
        if (!is_array($records)) throw new RuntimeException("Invalid verification store.");
        $index = null;
        foreach ($records as $i => $row) if (($row[$key] ?? null) === $id) { $index = $i; break; }
        if ($index === null) uaFail(404, "Request not found.");
        $record = $records[$index];
        $docs = $record[$docsKey] ?? [];

        if ($method === "GET") {
            $documentId = $_GET["document"] ?? "";
            $doc = null;
            foreach ($docs as $item) {
                if (($item["document_id"] ?? null) === $documentId && vdHasDocument($item)) { $doc = $item; break; }
            }
            if (!$doc) uaFail(404, "Document not found.");
            $mime = $doc["mime_type"] ?? "";
            if (!in_array($mime, ["application/pdf", "image/png", "image/jpeg"], true)) uaFail(404, "Invalid document.");
            $path = vdFilePath($documentId);
            header("Content-Type: " . $mime);
            header("X-Content-Type-Options: nosniff");
            header("Content-Security-Policy: default-src 'none'; sandbox");
            header("Content-Disposition: inline; filename=\"verification." . [
                "application/pdf" => "pdf", "image/png" => "png", "image/jpeg" => "jpg"
            ][$mime] . "\"");
            header("Content-Length: " . filesize($path));
            readfile($path);
            exit;
        }

        if (($record["user_id"] ?? null) !== $userId) uaFail(403, "You cannot upload to this request.");
        if (($record["status"] ?? "") !== "pending") uaFail(409, "Only pending requests accept uploads.");
        $docIndex = filter_var($_POST["index"] ?? null, FILTER_VALIDATE_INT);
        if ($docIndex === false || $docIndex === null || $docIndex < 0) uaFail(400, "Invalid document index.");
        // Older interpreter requests may only contain an identity reference.
        if (!isset($docs[$docIndex]) && $docIndex === count($docs) && $kind === "verification"
            && ($record["submission_type"] ?? "") === "interpreter" && ($_POST["type"] ?? "") === "certificate") {
            foreach ($docs as $doc) if (($doc["type"] ?? "") === "certificate") uaFail(409, "Certificate already exists.");
            $docs[] = ["type" => "certificate", "name" => "Interpreter certificate", "reference" => ""];
            $records[$index][$docsKey] = $docs;
        }
        if (!isset($docs[$docIndex])) uaFail(400, "Invalid document index.");
        $upload = $_FILES["document"] ?? null;
        if (!$upload || !isset($upload["error"]) || is_array($upload["error"]) || $upload["error"] !== UPLOAD_ERR_OK) {
            uaFail(400, "Upload failed. Choose a file up to 5 MB.");
        }
        $tmp = $upload["tmp_name"];
        if (!is_uploaded_file($tmp) || filesize($tmp) < 1 || filesize($tmp) > 5 * 1024 * 1024) uaFail(400, "File must be at most 5 MB.");
        $type = $docs[$docIndex]["type"] ?? "";
        $allowed = $type === "identity" ? ["image/png", "image/jpeg"] : ["application/pdf", "image/png"];
        if (!in_array($type, ["identity", "certificate", "qualification", "organization"], true)) uaFail(400, "Unsupported document type.");
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp);
        if (!in_array($mime, $allowed, true)) uaFail(400, "Invalid file type for this document.");
        if (strpos($mime, "image/") === 0) {
            $image = @getimagesize($tmp);
            if (!$image || ($image["mime"] ?? "") !== $mime) uaFail(400, "Invalid image.");
        } else {
            $handle = fopen($tmp, "rb");
            $magic = $handle ? fread($handle, 5) : "";
            if ($handle) fclose($handle);
            if ($magic !== "%PDF-") uaFail(400, "Invalid PDF.");
        }
        $dir = vdDirectory();
        if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException("Cannot create private directory.");
        // Defense in depth alongside data/.htaccess.
        if (!is_file($dir . "/.htaccess") && file_put_contents($dir . "/.htaccess", "Require all denied\n", LOCK_EX) === false) {
            throw new RuntimeException("Cannot protect document directory.");
        }
        $documentId = bin2hex(random_bytes(32));
        $path = vdFilePath($documentId);
        if (!move_uploaded_file($tmp, $path)) throw new RuntimeException("Cannot store document.");
        chmod($path, 0600);
        $oldPath = vdFilePath($docs[$docIndex]["document_id"] ?? null);
        $name = preg_replace('/[^a-zA-Z0-9._ -]/', "_", basename(str_replace("\\", "/", (string)$upload["name"])));
        $records[$index][$docsKey][$docIndex]["reference"] = substr($name ?: "Document", 0, 150);
        $records[$index][$docsKey][$docIndex]["document_id"] = $documentId;
        $records[$index][$docsKey][$docIndex]["mime_type"] = $mime;
        $records[$index][$docsKey][$docIndex]["size"] = filesize($path);
        $json = json_encode($records, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        if ($json === false || file_put_contents($file, $json, LOCK_EX) === false) {
            unlink($path);
            throw new RuntimeException("Cannot save document metadata.");
        }
        if ($oldPath && is_file($oldPath)) unlink($oldPath);
        $response = $records[$index][$docsKey][$docIndex];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    uaRespond(200, $response);
} catch (UserApiException $e) {
    uaRespond($e->status, ["error" => $e->getMessage()]);
} catch (Throwable $e) {
    error_log("Verification documents: " . $e->getMessage());
    uaRespond(500, ["error" => "Could not access the document store."]);
}

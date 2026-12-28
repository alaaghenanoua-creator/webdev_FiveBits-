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
    $id = $_SESSION["user_id"] ?? null;
    session_write_close();
    $user = null;
    foreach (uaRead("users") as $row) if (($row["user_id"] ?? null) === $id) { $user = $row; break; }
    if (!$user || ($user["account_status"] ?? "") === "suspended") uaFail(401, "Please sign in.");

    if ($method === "GET") {
        $owner = $_GET["user_id"] ?? "";
        $certificateId = $_GET["id"] ?? "";
        if (!is_string($owner) || !is_string($certificateId) || $owner === "" || $certificateId === "") {
            uaFail(400, "Certificate and user IDs are required.");
        }
        if ($owner !== $id && !in_array("admin", $user["roles"] ?? [], true)) uaFail(403, "Access denied.");
        foreach (uaRead("profiles") as $row) {
            if (($row["user_id"] ?? null) !== $owner || ($row["role"] ?? null) !== "interpreter") continue;
            foreach ($row["certificates"] ?? [] as $cert) {
                if (($cert["certificate_id"] ?? null) === $certificateId) vdServeDocument($cert);
            }
        }
        uaFail(404, "Certificate not found.");
    }

    if (!in_array("interpreter", $user["roles"] ?? [], true)) uaFail(403, "Interpreter access required.");
    if (!is_string($_POST["title"] ?? null) || !is_string($_POST["issuer"] ?? null)) {
        uaFail(400, "Enter a valid title and issuer.");
    }
    $title = trim($_POST["title"]);
    $issuer = trim($_POST["issuer"]);
    $year = filter_var($_POST["year"] ?? null, FILTER_VALIDATE_INT);
    if ($title === "" || strlen($title) > 150 || $issuer === "" || strlen($issuer) > 150 ||
        $year === false || $year === null || $year < 1900 || $year > (int)date("Y") + 1) {
        uaFail(400, "Enter a valid title, issuer and year.");
    }
    $file = vdReceiveFile($_FILES["document"] ?? null, ["application/pdf", "image/png", "image/jpeg"]);
    try {
        $certificate = array_merge([
            "certificate_id" => "cert-" . bin2hex(random_bytes(12)),
            "title" => $title, "issuer" => $issuer, "year" => $year
        ], $file);
        uaUpdate("profiles", function (&$rows) use ($id, $user, $certificate) {
            foreach ($rows as &$row) {
                if (($row["user_id"] ?? null) === $id && ($row["role"] ?? null) === "interpreter") {
                    if (!isset($row["certificates"]) || !is_array($row["certificates"])) $row["certificates"] = [];
                    $row["certificates"][] = $certificate;
                    return;
                }
            }
            unset($row);
            $rows[] = ["user_id" => $id, "role" => "interpreter",
                "profile" => is_array($user["profile"] ?? null) ? $user["profile"] : [],
                "certificates" => [$certificate]];
        });
    } catch (Throwable $e) {
        $path = vdFilePath($file["document_id"]);
        if ($path && is_file($path)) unlink($path);
        throw $e;
    }
    uaRespond(201, $certificate);
} catch (UserApiException $e) {
    uaRespond($e->status, ["error" => $e->getMessage()]);
} catch (Throwable $e) {
    error_log("Profile certificate: " . $e->getMessage());
    uaRespond(500, ["error" => "Could not save or open the certificate."]);
}

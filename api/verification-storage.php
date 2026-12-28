<?php
// Verification files are private. Apache denies all direct access to data/.
function vdDirectory() {
    // Set this server environment variable to an absolute path outside the
    // web root in production. The XAMPP default is protected by data/.htaccess.
    $configured = getenv("ISHARA_VERIFICATION_DIR");
    if ($configured !== false && $configured !== "") return rtrim($configured, "/\\");
    return __DIR__ . "/../data/verification-files";
}

function vdFilePath($documentId) {
    if (!is_string($documentId) || !preg_match('/^[a-f0-9]{64}$/D', $documentId)) return null;
    return vdDirectory() . "/" . $documentId . ".bin";
}

function vdHasDocument($doc) {
    if (!is_array($doc)) return false;
    $path = vdFilePath($doc["document_id"] ?? null);
    return $path !== null && is_file($path) && is_readable($path);
}

function vdAllDocumentsPresent($docs) {
    if (!is_array($docs) || !$docs) return false;
    foreach ($docs as $doc) if (!vdHasDocument($doc)) return false;
    return true;
}

function vdHasType($docs, $type) {
    foreach ($docs as $doc) {
        if (($doc["type"] ?? "") === $type && vdHasDocument($doc)) return true;
    }
    return false;
}

function vdHasProfessionalDocument($docs, $submissionType) {
    if (vdHasType($docs, "certificate")) return true;
    if ($submissionType === "teacher") return vdHasType($docs, "qualification");
    if ($submissionType === "service_provider") return vdHasType($docs, "organization");
    return false;
}

// Validate and store an uploaded document without using its name as a path.
function vdReceiveFile($upload, $allowed) {
    if (!$upload || !isset($upload["error"]) || is_array($upload["error"]) || $upload["error"] !== UPLOAD_ERR_OK) {
        uaFail(400, "Upload failed. Choose a file up to 5 MB.");
    }
    $tmp = $upload["tmp_name"];
    if (!is_uploaded_file($tmp) || filesize($tmp) < 1 || filesize($tmp) > 5 * 1024 * 1024) {
        uaFail(400, "File must be at most 5 MB.");
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp);
    if (!in_array($mime, $allowed, true)) uaFail(400, "Choose a PDF, PNG or JPEG file.");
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
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException("Cannot create document directory");
    if (!is_file($dir . "/.htaccess") && file_put_contents($dir . "/.htaccess", "Require all denied\n", LOCK_EX) === false) {
        throw new RuntimeException("Cannot protect document directory");
    }
    $id = bin2hex(random_bytes(32));
    $path = vdFilePath($id);
    if (!move_uploaded_file($tmp, $path)) throw new RuntimeException("Cannot store document");
    chmod($path, 0600);
    $name = preg_replace('/[^a-zA-Z0-9._ -]/', "_", basename(str_replace("\\", "/", (string)$upload["name"])));
    return ["document_id" => $id, "mime_type" => $mime, "size" => filesize($path),
        "document_reference" => substr($name ?: "Certificate", 0, 150)];
}

function vdServeDocument($doc) {
    if (!vdHasDocument($doc)) uaFail(404, "Document not found.");
    $extensions = ["application/pdf" => "pdf", "image/png" => "png", "image/jpeg" => "jpg"];
    $mime = $doc["mime_type"] ?? "";
    if (!isset($extensions[$mime])) uaFail(404, "Document not found.");
    $path = vdFilePath($doc["document_id"]);
    header("Content-Type: " . $mime);
    header("X-Content-Type-Options: nosniff");
    header("Content-Security-Policy: default-src 'none'; sandbox");
    header('Content-Disposition: inline; filename="certificate.' . $extensions[$mime] . '"');
    header("Content-Length: " . filesize($path));
    readfile($path);
    exit;
}

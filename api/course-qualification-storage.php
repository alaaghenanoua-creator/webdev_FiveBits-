<?php
require_once __DIR__ . "/verification-storage.php";

function cqRead($name) {
    $path = __DIR__ . "/../data/" . $name . ".json";
    if (!is_file($path)) return [];
    $file = fopen($path, "r");
    if (!$file) throw new RuntimeException("Cannot read " . $name);
    try {
        if (!flock($file, LOCK_SH)) throw new RuntimeException("Cannot lock " . $name);
        $rows = json_decode(stream_get_contents($file), true);
    } finally {
        flock($file, LOCK_UN);
        fclose($file);
    }
    if (!is_array($rows)) throw new RuntimeException("Invalid " . $name);
    return $rows;
}

function cqDocuments($owner) {
    $result = [];
    foreach ([
        ["verification", "verifications", "verification_id", "submitted_documents"],
        ["role-upgrade", "role-upgrades", "request_id", "qualification_documents"]
    ] as [$kind, $file, $idKey, $docsKey]) {
        foreach (cqRead($file) as $record) {
            if (($record["user_id"] ?? null) !== $owner || ($record["status"] ?? "") !== "approved") continue;
            if ($kind === "verification" && ($record["submission_type"] ?? "") !== "teacher") continue;
            if ($kind === "role-upgrade" && ($record["requested_role"] ?? "") !== "teacher") continue;
            foreach ($record[$docsKey] ?? [] as $doc) {
                if (!in_array($doc["type"] ?? "", ["certificate", "qualification"], true) || !vdHasDocument($doc)) continue;
                $result[] = [
                    "key" => $kind . ":" . $record[$idKey] . ":" . $doc["document_id"],
                    "name" => $doc["name"] ?? "Teaching qualification",
                    "reference" => $doc["document_reference"] ?? $doc["reference"] ?? "Certificate",
                    "document_id" => $doc["document_id"], "mime_type" => $doc["mime_type"] ?? ""
                ];
            }
        }
    }
    foreach (uaRead("course-qualifications") as $doc) {
        if (($doc["user_id"] ?? null) !== $owner || !vdHasDocument($doc)) continue;
        $result[] = [
            "key" => "upload:" . $doc["qualification_id"], "name" => "Teaching qualification",
            "reference" => $doc["document_reference"], "document_id" => $doc["document_id"],
            "mime_type" => $doc["mime_type"]
        ];
    }
    return $result;
}

function cqResolve($owner, $reference) {
    if (!is_string($reference) || $reference === "") return null;
    $docs = cqDocuments($owner);
    foreach ($docs as $doc) if ($doc["key"] === $reference) return $doc;
    // Legacy courses used the original filename as their reference.
    $matches = array_values(array_filter($docs, function ($doc) use ($reference) {
        return $doc["reference"] === $reference;
    }));
    return count($matches) === 1 ? $matches[0] : null;
}

<?php
require_once __DIR__ . "/user-api-common.php";
require_once __DIR__ . "/profile-db.php";

uaRun(["GET", "PUT", "PATCH"], function ($method, $user, $input) use ($pdo) {
    $fields = [
        "customer" => ["profile_picture", "location", "address", "bio", "sign_language",
            "other_languages", "communication", "reading_writing", "accessibility_needs",
            "interpreter_needs", "emergency_contact"],
        "interpreter" => ["profile_picture", "location", "languages", "service_methods",
            "hourly_rate", "years_experience", "bio"],
        "teacher" => ["profile_picture", "location", "specialties", "bio", "years_experience"],
        "service_provider" => ["profile_picture", "organization_name", "service_type",
            "location", "operator_name", "description", "website", "team_size"],
        "admin" => ["profile_picture", "bio"]
    ];
    $role = $_GET["role"] ?? uaRoleKey($user);
    if ($role === "interpreter_teacher") $role = "interpreter";
    if (!is_string($role) || !isset($fields[$role]) || !in_array($role, $user["roles"] ?? [], true)) {
        uaFail(403, "You do not have this profile role.");
    }
    $id = $user["user_id"];
    $allowed = array_flip($fields[$role]);
    $fallback = is_array($user["profile"] ?? null) ? $user["profile"] : [];
    $profile = array_intersect_key($fallback, $allowed);
    if (isset($fallback["experience"]) && isset($allowed["years_experience"]) && !isset($profile["years_experience"])) {
        $profile["years_experience"] = $fallback["experience"];
    }
    $certificates = [];
    foreach (uaRead("profiles") as $row) {
        if (($row["user_id"] ?? null) === $id && ($row["role"] ?? null) === $role) {
            $profile = array_replace($profile, array_intersect_key($row["profile"] ?? [], $allowed));
            if ($role === "interpreter" && is_array($row["certificates"] ?? null)) {
                $certificates = $row["certificates"];
            }
            break;
        }
    }
    // MySQL values win over the JSON ones.
    $profile = array_replace($profile, array_intersect_key(pdbLoad($pdo, $id, $role), $allowed));
    if ($method !== "GET") {
        if (!$input) uaFail(400, "Provide profile fields to update.");
        foreach ($input as $key => $value) {
            if ($key === "full_name" || $key === "phone") {
                if (!is_string($value) || strlen(trim($value)) > ($key === "full_name" ? 100 : 30)
                    || ($key === "full_name" && trim($value) === "")) uaFail(400, "Invalid " . $key);
                continue;
            }
            if (!isset($allowed[$key])) uaFail(400, "Unknown profile field: " . $key);
            if ($key === "profile_picture") {
                if ($value !== null && (!is_string($value) || strlen($value) > 4000000 ||
                    ($value !== "" && !preg_match('~^(https?://|/|assets/|data:image/(png|jpeg|webp);base64,)~i', $value)))) {
                    uaFail(400, "Invalid profile picture.");
                }
            } elseif (!uaValidProfileValue($value)) {
                uaFail(400, "Invalid value for " . $key);
            }
        }
        $patch = array_intersect_key($input, $allowed);
        if ($patch) {
            $profile = uaUpdate("profiles", function (&$rows) use ($id, $role, $patch, $fallback, $allowed) {
                foreach ($rows as &$row) {
                    if (($row["user_id"] ?? null) === $id && ($row["role"] ?? null) === $role) {
                        $row["profile"] = array_replace($row["profile"] ?? [], $patch);
                        return array_intersect_key($row["profile"], $allowed);
                    }
                }
                unset($row);
                $value = array_replace(array_intersect_key($fallback, $allowed), $patch);
                $rows[] = ["user_id" => $id, "role" => $role, "profile" => $value];
                return $value;
            });
        }
        if (array_key_exists("full_name", $input) || array_key_exists("phone", $input)) {
            $user = uaUpdate("users", function (&$rows) use ($id, $input) {
                foreach ($rows as &$row) {
                    if (($row["user_id"] ?? null) === $id) {
                        foreach (["full_name", "phone"] as $key) {
                            if (array_key_exists($key, $input)) $row[$key] = trim($input[$key]);
                        }
                        return $row;
                    }
                }
                uaFail(404, "User not found.");
            });
        }
    }
    if ($method !== "GET") pdbSave($pdo, $id, $role, $profile);
    if ($role === "interpreter") $profile["certificates"] = $certificates;
    return [200, ["user_id" => $id, "role" => $role,
        "full_name" => $user["full_name"] ?? "", "email" => $user["email"] ?? "",
        "phone" => $user["phone"] ?? "", "profile" => (object)$profile]];
});

function uaValidProfileValue($value, $depth = 0) {
    if ($depth > 4) return false;
    if ($value === null || is_bool($value) || is_int($value) || is_float($value)) return true;
    if (is_string($value)) return strlen($value) <= 5000;
    if (!is_array($value) || count($value) > 100) return false;
    foreach ($value as $key => $item) {
        if (is_string($key) && strlen($key) > 100) return false;
        if (!uaValidProfileValue($item, $depth + 1)) return false;
    }
    return true;
}
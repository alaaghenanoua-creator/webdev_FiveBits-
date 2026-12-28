<?php
require_once __DIR__ . "/user-api-common.php";

uaRun(["GET", "PUT", "PATCH"], function ($method, $user, $input) {
    $defaults = require __DIR__ . "/settings-defaults.php";
    $role = uaRoleKey($user);
    $base = $defaults[$role]["notifications"];
    $id = $user["user_id"];
    $merge = function ($stored) use ($base) {
        $values = $base;
        foreach ($base as $key => $default) {
            if (isset($stored[$key]) && is_bool($stored[$key])) $values[$key] = $stored[$key];
        }
        return $values;
    };
    if ($method === "GET") {
        $values = $base;
        foreach (uaRead("settings") as $row) {
            if (($row["user_id"] ?? null) === $id) {
                $values = $merge($row["settings"]["notifications"] ?? []);
                break;
            }
        }
        return [200, ["user_id" => $id, "role" => $role, "settings" => ["notifications" => $values]]];
    }
    if (array_keys($input) !== ["notifications"] || !is_array($input["notifications"]) || !$input["notifications"]) {
        uaFail(400, "Provide notification settings only.");
    }
    foreach ($input["notifications"] as $key => $value) {
        if (!array_key_exists($key, $base) || !is_bool($value)) uaFail(400, "Invalid notification setting.");
    }
    $values = uaUpdate("settings", function (&$rows) use ($id, $input, $merge) {
        foreach ($rows as &$row) {
            if (($row["user_id"] ?? null) === $id) {
                $values = array_replace($merge($row["settings"]["notifications"] ?? []), $input["notifications"]);
                $row["settings"] = ["notifications" => $values];
                return $values;
            }
        }
        unset($row);
        $values = array_replace($merge([]), $input["notifications"]);
        $rows[] = ["user_id" => $id, "settings" => ["notifications" => $values]];
        return $values;
    });
    return [200, ["user_id" => $id, "role" => $role, "settings" => ["notifications" => $values]]];
});

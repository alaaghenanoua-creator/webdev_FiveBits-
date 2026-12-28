<?php
header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");
require_once __DIR__ . "/notification-functions.php";
require_once __DIR__ . "/request-auth.php";

$file = __DIR__ . "/../data/interpreter-requests.json";
$method = $_SERVER["REQUEST_METHOD"];
$id = $_GET["id"] ?? null;

try {
    $user = requestApiCurrentUser();
    // Shared lock for reads; exclusive lock for create/update/delete prevents lost updates.
    $storageLock = requestApiLock($file, $method !== "GET");
    $requests = requestApiLoadJson($file);

    if ($method === "GET") {
        if (
            !requestApiHasRole($user, "admin") &&
            !requestApiHasRole($user, "customer") &&
            !requestApiHasRole($user, "interpreter")
        ) {
            requestApiAnswer(403, ["error" => "You cannot view interpreter requests."]);
        }

        $visible = array_values(array_map(function ($request) use ($user) {
            return requestApiProtectVisibleRecord($request, $user, "inter_id");
        }, array_filter($requests, function ($request) use ($user) {
            return requestApiVisibleTo($request, $user, "inter_id");
        })));

        if ($id === null) requestApiAnswer(200, $visible);

        foreach ($visible as $request) {
            if (($request["request_id"] ?? null) === $id) requestApiAnswer(200, $request);
        }
        requestApiAnswer(404, ["error" => "Request not found."]);
    }

    if (!in_array($method, ["POST", "PUT", "DELETE"], true)) {
        header("Allow: GET, POST, PUT, DELETE");
        requestApiAnswer(405, ["error" => "Method not allowed."]);
    }

    if ($method === "POST") {
        requestApiRequireCustomer($user);
        $input = requestApiInput();

        foreach (["inter_id", "appointment_datetime", "expected_duration", "service_method", "purpose"] as $field) {
            if (!isset($input[$field]) || trim((string)$input[$field]) === "") {
                requestApiAnswer(400, ["error" => "$field is required."]);
            }
        }
        requestApiRequireApprovedProfessional($input["inter_id"], "interpreter");

        if (!in_array($input["service_method"], ["remote", "on-site"], true)) {
            requestApiAnswer(400, ["error" => "Invalid service method."]);
        }
        requestApiValidateProfessionalMethod($input["inter_id"], $input["service_method"]);
        if (!is_numeric($input["expected_duration"]) || (int)$input["expected_duration"] < 1 || (int)$input["expected_duration"] > 1440) {
            requestApiAnswer(400, ["error" => "Expected duration must be between 1 and 1440 minutes."]);
        }
        $start = requestApiValidateAppointment($input["appointment_datetime"], $input["expected_duration"]);
        if (!is_string($input["purpose"]) || trim($input["purpose"]) === "") {
            requestApiAnswer(400, ["error" => "purpose must be non-empty text."]);
        }
        if ($input["service_method"] === "on-site") {
            if (empty($input["location"]) || !is_string($input["location"]) || strlen($input["location"]) > 500 ||
                !is_array($input["location_details"] ?? null) ||
                !is_string($input["location_details"]["place_type"] ?? null) ||
                trim($input["location_details"]["place_type"]) === "") {
                requestApiAnswer(400, ["error" => "On-site requests require a valid location and place type."]);
            }
            $mapLink = $input["location_details"]["map_link"] ?? "";
            if ($mapLink !== "" && (!is_string($mapLink) || !filter_var($mapLink, FILTER_VALIDATE_URL) || !in_array(strtolower((string)parse_url($mapLink, PHP_URL_SCHEME)), ["http", "https"], true))) {
                requestApiAnswer(400, ["error" => "The map link must be a valid HTTP or HTTPS URL."]);
            }
        }
        requestApiAssertBookingCapacity($requests, "inter_id", $input["inter_id"], $user["user_id"], $start, (int)$input["expected_duration"]);

        // Never trust identity, status, timestamps, or decision fields sent by the browser.
        unset($input["request_id"], $input["cust_id"], $input["created_at"], $input["status"],
            $input["decision"], $input["cancelled_at"], $input["completed_at"]);
        $record = $input;
        $record["request_id"] = "ir-" . bin2hex(random_bytes(6));
        $record["cust_id"] = $user["user_id"];
        $record["created_at"] = date("c");
        $record["status"] = "pending";
        $record["decision"] = null;
        $record["cancelled_at"] = null;
        $record["completed_at"] = null;

        $requests[] = $record;
        requestApiSaveJson($file, $requests);
        uaNotifyRequestEvent($record["inter_id"], "request", "New request",
            "A customer sent you a new request.", $record["request_id"], "#incoming");
        requestApiAnswer(201, $record);
    }

    $index = -1;
    if ($id !== null) {
        foreach ($requests as $i => $request) {
            if (($request["request_id"] ?? null) === $id) {
                $index = $i;
                break;
            }
        }
    }
    if ($index === -1) requestApiAnswer(404, ["error" => "Request not found."]);

    if ($method === "PUT") {
        if (!requestApiVisibleTo($requests[$index], $user, "inter_id")) {
            requestApiAnswer(404, ["error" => "Request not found."]);
        }
        $requests[$index] = requestApiUpdateRecord($requests, $index, $user, "inter_id");
        requestApiSaveJson($file, $requests);
        $updated = $requests[$index];
        $recipient = $updated["status"] === "cancelled" ? $updated["inter_id"] : $updated["cust_id"];
        $link = $updated["status"] === "cancelled" ? "#incoming" : "#requests";
        uaNotifyRequestEvent($recipient, "request", "Request updated",
            "Your request status is now " . $updated["status"] . ".", $updated["request_id"], $link);
        requestApiAnswer(200, $updated);
    }

    if ($method === "DELETE") {
        $record = $requests[$index];
        if (!requestApiHasRole($user, "admin") &&
            !(requestApiHasRole($user, "customer") && ($record["cust_id"] ?? null) === $user["user_id"])) {
            requestApiAnswer(403, ["error" => "You cannot delete this request."]);
        }
        array_splice($requests, $index, 1);
        requestApiSaveJson($file, $requests);
        requestApiAnswer(204);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    requestApiAnswer(500, ["error" => "The request could not be completed."]);
}
?>

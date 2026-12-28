<?php
header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");
require_once __DIR__ . "/notification-functions.php";
require_once __DIR__ . "/request-auth.php";

$file = __DIR__ . "/../data/service-requests.json";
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
            !requestApiHasRole($user, "service_provider")
        ) {
            requestApiAnswer(403, ["error" => "You cannot view service requests."]);
        }

        $visible = array_values(array_map(function ($request) use ($user) {
            return requestApiProtectVisibleRecord($request, $user, "serv_id");
        }, array_filter($requests, function ($request) use ($user) {
            return requestApiVisibleTo($request, $user, "serv_id");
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

        if (!isset($input["serv_id"]) || trim((string)$input["serv_id"]) === "") {
            requestApiAnswer(400, ["error" => "serv_id is required."]);
        }
        requestApiValidateCommon($input);
        // The server chooses duration from the current provider seed instead
        // of trusting a duration supplied by the browser.
        requestApiRequireApprovedProfessional($input["serv_id"], "service_provider");
        requestApiValidateProfessionalMethod($input["serv_id"], $input["service_method"]);
        $duration = requestApiProfessionalSlotDuration($input["serv_id"]);
        $start = requestApiValidateAppointment($input["requested_datetime"], $duration);
        requestApiAssertBookingCapacity($requests, "serv_id", $input["serv_id"], $user["user_id"], $start, $duration);
        $input["expected_duration"] = $duration;
        if (isset($input["additional_info"]) && (!is_string($input["additional_info"]) || strlen($input["additional_info"]) > 2000)) {
            requestApiAnswer(400, ["error" => "Additional information must be text no longer than 2000 characters."]);
        }

        unset($input["request_id"], $input["cust_id"], $input["created_at"], $input["status"],
            $input["decision"], $input["cancelled_at"], $input["completed_at"]);
        $record = $input;
        $record["request_id"] = "sr-" . bin2hex(random_bytes(6));
        $record["cust_id"] = $user["user_id"];
        $record["created_at"] = date("c");
        $record["status"] = "pending";
        $record["decision"] = null;
        $record["cancelled_at"] = null;
        $record["completed_at"] = null;

        $requests[] = $record;
        requestApiSaveJson($file, $requests);
        uaNotifyRequestEvent($record["serv_id"], "request", "New request",
            "A customer sent you a new request.", $record["request_id"], "#service-requests");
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
        if (!requestApiVisibleTo($requests[$index], $user, "serv_id")) {
            requestApiAnswer(404, ["error" => "Request not found."]);
        }
        $requests[$index] = requestApiUpdateRecord($requests, $index, $user, "serv_id");
        requestApiSaveJson($file, $requests);
        $updated = $requests[$index];
        $recipient = $updated["status"] === "cancelled" ? $updated["serv_id"] : $updated["cust_id"];
        $link = $updated["status"] === "cancelled" ? "#service-requests" : "#requests";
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


<?php
// Return all responses in JSON format.
header("Content-Type: application/json; charset=UTF-8");

// Location of the courses JSON file.
$file = __DIR__ . "/../data/courses.json";

// Send a JSON response with an HTTP status code.
function answer($status, $data = null) {
    http_response_code($status);

    if ($data !== null) {
        echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }

    exit;
}

// Read courses from the JSON file.
function loadCourses($file) {
    if (!file_exists($file)) {
        file_put_contents($file, "[]", LOCK_EX);
    }

    $content = file_get_contents($file);
    $courses = json_decode($content, true);

    if (!is_array($courses)) {
        answer(500, ["error" => "Invalid courses JSON file."]);
    }

    return $courses;
}

// Save courses to the JSON file.
function saveCourses($file, $courses) {
    $json = json_encode(
        $courses,
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE
    );

    if (file_put_contents($file, $json, LOCK_EX) === false) {
        answer(500, ["error" => "Could not save courses."]);
    }
}

// Validate the required course information.
function validateCourse($course) {
    $required = [
        "creator_user_id",
        "title",
        "description",
        "start_datetime",
        "duration",
        "course_type"
    ];

    foreach ($required as $field) {
        if (!isset($course[$field]) || $course[$field] === "") {
            answer(400, ["error" => "Missing required field: " . $field]);
        }
    }

    if (!is_numeric($course["duration"]) || $course["duration"] <= 0) {
        answer(400, ["error" => "Duration must be greater than zero."]);
    }

    if (!in_array($course["course_type"], ["free", "paid"], true)) {
        answer(400, ["error" => "Course type must be free or paid."]);
    }

    if ($course["course_type"] === "paid") {
        if (!isset($course["price"]) || !is_numeric($course["price"]) || $course["price"] <= 0) {
            answer(400, ["error" => "Paid courses must have a positive price."]);
        }
    }

    if ($course["course_type"] === "free") {
        $course["price"] = null;
    }

    if (strtotime($course["start_datetime"]) === false) {
        answer(400, ["error" => "Invalid course start date."]);
    }
}

// Read the HTTP method and current courses.
$method = $_SERVER["REQUEST_METHOD"];
$courses = loadCourses($file);

// Read the optional course ID from the URL.
$id = $_GET["id"] ?? null;

switch ($method) {

    // GET: Retrieve all courses or one course.
    case "GET":

        if ($id !== null) {
            foreach ($courses as $course) {
                if ($course["course_id"] === $id) {
                    answer(200, $course);
                }
            }

            answer(404, ["error" => "Course not found."]);
        }

        // Optional filters.
        if (isset($_GET["creator_user_id"])) {
            $courses = array_values(array_filter($courses, function ($course) {
                return $course["creator_user_id"] === $_GET["creator_user_id"];
            }));
        }

        if (isset($_GET["verification_status"])) {
            $courses = array_values(array_filter($courses, function ($course) {
                return $course["verification_status"] === $_GET["verification_status"];
            }));
        }

        answer(200, $courses);
        break;

    // POST: Create a new course.
    case "POST":

        $newCourse = json_decode(file_get_contents("php://input"), true);

        if (!is_array($newCourse)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        validateCourse($newCourse);

        // Generate a unique course ID.
        $newCourse["course_id"] = "c-" . uniqid();

        // Add default information.
        $newCourse["created_at"] = date("c");
        $newCourse["verification_status"] = "pending";
        $newCourse["admin_decision"] = [
            "decision" => "pending",
            "decision_date" => null,
            "rejection_reason" => null,
            "reviewed_by" => null
        ];

        $courses[] = $newCourse;

        saveCourses($file, $courses);

        answer(201, $newCourse);
        break;

    // PUT: Update an existing course.
    case "PUT":

        if ($id === null) {
            answer(400, ["error" => "Course ID is required."]);
        }

        $updates = json_decode(file_get_contents("php://input"), true);

        if (!is_array($updates)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        $found = false;

        foreach ($courses as $index => $course) {
            if ($course["course_id"] === $id) {

                // Merge new values with existing course information.
                $updatedCourse = array_merge($course, $updates);

                // Keep the original ID.
                $updatedCourse["course_id"] = $id;

                validateCourse($updatedCourse);

                $courses[$index] = $updatedCourse;
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Course not found."]);
        }

        saveCourses($file, $courses);

        answer(200, $updatedCourse);
        break;

    // DELETE: Remove a course.
    case "DELETE":

        if ($id === null) {
            answer(400, ["error" => "Course ID is required."]);
        }

        $found = false;

        foreach ($courses as $index => $course) {
            if ($course["course_id"] === $id) {
                array_splice($courses, $index, 1);
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Course not found."]);
        }

        saveCourses($file, $courses);

        answer(200, ["message" => "Course deleted successfully."]);
        break;

    // Reject unsupported HTTP methods.
    default:
        answer(405, ["error" => "Method not allowed."]);
}
?>

<?php

// Trackify REST API entry point (FlightPHP).
// Request flow: .htaccess -> index.php -> middleware (backend/middleware) -> route (rest/routes)
//               -> service (rest/services) -> DAO (rest/dao) -> MySQL.

// Never print PHP warnings into a JSON response. Flight turns every warning into an
// exception, and ErrorMiddleware logs it and answers with a JSON 500.
ini_set('display_errors', '0');
error_reporting(E_ALL);
date_default_timezone_set('Europe/Sarajevo');

require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/utils/exceptions.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/Logger.php';
require_once __DIR__ . '/utils/Roles.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/middleware/ErrorMiddleware.php';
require_once __DIR__ . '/rest/services/AuthService.php';
require_once __DIR__ . '/rest/services/UserService.php';
require_once __DIR__ . '/rest/services/WorkoutService.php';
require_once __DIR__ . '/rest/services/ExerciseService.php';
require_once __DIR__ . '/rest/services/WorkoutExerciseService.php';
require_once __DIR__ . '/rest/services/GoalService.php';
require_once __DIR__ . '/rest/services/WeatherService.php';

// One shared instance per service, available as Flight::userService() and so on.
Flight::register('authService', AuthService::class);
Flight::register('userService', UserService::class);
Flight::register('workoutService', WorkoutService::class);
Flight::register('exerciseService', ExerciseService::class);
Flight::register('workoutExerciseService', WorkoutExerciseService::class);
Flight::register('goalService', GoalService::class);
Flight::register('weatherService', WeatherService::class);

// Reads the request body as a JSON object. Malformed JSON, a list or a plain value gives 400.
Flight::map('jsonBody', function (): array {
    $data = json_decode(Flight::request()->getBody(), true);

    if (!is_array($data) || ($data !== [] && array_is_list($data))) {
        throw new ValidationException('The request body must be a valid JSON object.');
    }

    return $data;
});

// ---------- Global middleware: runs for every request, public or protected ----------

// Request logging: one line per request in logs/info.log.
$requestLogger = new RequestLogMiddleware();
Flight::before('start', function () use ($requestLogger) {
    $requestLogger->before();

    // config.php holds the JWT secret that AuthMiddleware needs before any service exists.
    // When the file is missing, the exception becomes a JSON 500 and is logged.
    BaseDao::loadConfig();
});

// Error handling: every exception, unknown URL and wrong method becomes a JSON answer.
// This is the only error handler of the application.
$errorHandler = new ErrorMiddleware();
Flight::map('error', [$errorHandler, 'handle']);
Flight::map('notFound', [$errorHandler, 'not_found']);
Flight::map('methodNotFound', [$errorHandler, 'method_not_found']);

// ---------- Public routes: no token needed ----------

// Health check.
Flight::route('GET /', function () {
    Flight::json(['message' => 'Trackify API is running.']);
});

// POST /auth/register and POST /auth/login (GET/PUT /auth/me add AuthMiddleware themselves).
require_once __DIR__ . '/rest/routes/AuthRoutes.php';

// ---------- Protected routes: AuthMiddleware runs before EVERY route in this group ----------
// A route added to one of these files later is protected automatically. Admin-only routes add
// RoleMiddleware themselves; group middleware runs first, so no token always means 401, not 403.
Flight::group('', function () {
    require_once __DIR__ . '/rest/routes/UserRoutes.php';
    require_once __DIR__ . '/rest/routes/WorkoutRoutes.php';
    require_once __DIR__ . '/rest/routes/ExerciseRoutes.php';
    require_once __DIR__ . '/rest/routes/WorkoutExerciseRoutes.php';
    require_once __DIR__ . '/rest/routes/GoalRoutes.php';
    require_once __DIR__ . '/rest/routes/WeatherRoutes.php';
}, [new AuthMiddleware()]);

Flight::start();

# Trackify Project Rules

## Project

Trackify is a fitness tracking single-page application. Milestone 1 established the static frontend and database plan. Milestone 2 added the MySQL schema and DAO layer. Milestone 3 added the service layer, FlightPHP REST routes, OpenAPI/Swagger documentation and the Open-Meteo weather endpoint. Milestone 4 adds JWT authentication, role and ownership checks, request-logging and error-handling middleware, the info and error logs, and the fully connected frontend. Frontend validation and deployment are Milestone 5.

## Technology and planned entities

- Frontend: HTML, CSS, JavaScript, Bootstrap 5, jQuery 3.7 (`$.ajax` only in `rest-client.js`), toastr and Chart.js, all from a CDN with a pinned version.
- Backend: PHP 8.2+ with FlightPHP 3 and PDO; JWT with firebase/php-jwt 7 (HS256); API documentation with swagger-php 5 (PHP 8 attributes, `OpenApi\Attributes`); database: MySQL 8.0.16+ with utf8mb4.
- Schema: `database/trackify.sql`.
- DAOs: `backend/rest/dao/`; shared PDO behavior lives in `BaseDao.php`.
- Services: `backend/rest/services/`; shared CRUD flow lives in `BaseService.php`.
- Routes: `backend/rest/routes/`, one `XxxRoutes.php` per entity plus `WeatherRoutes.php` and `AuthRoutes.php`.
- Test scripts (CLI only): `backend/test.php` (DAOs) and `backend/rest/services/test.php` (business rules).
- Roles: `admin` and `member`, as constants in `backend/utils/Roles.php` (`Roles::ADMIN`, `Roles::MEMBER`); never compare with a typed string.
- Entities: `users`, `workouts`, `exercises`, `workout_exercises`, and `goals`. See `ERD.png`. Milestone 3 added the nullable `users.city` column for the weather feature.
- External API: Open-Meteo geocoding and forecast (no API key), used only by `WeatherService` for `GET /users/{id}/weather`; shown as the weather card on the dashboard.

## Permission matrix (Milestone 4)

| Resource | member | admin |
|---|---|---|
| exercises | read | full CRUD |
| workouts | full CRUD on **own** workouts | full CRUD on every workout |
| workout_exercises | full CRUD on entries of **own** workouts | full CRUD |
| goals | full CRUD on **own** goals | full CRUD on every goal |
| users | only `GET`/`PUT /auth/me` (name, password, current_weight, city; never email or role) | full CRUD, but cannot delete their own account |
| weather | own forecast | any user |

- Deny by default: anything not in the table is not allowed.
- Guests (no token) may only call `GET /`, `POST /auth/register` and `POST /auth/login`, and only open the login and register views.
- Register always creates a `member`; a `role` in the body is overwritten.
- Tokens are valid for 24 hours (`JWT_EXPIRATION`); the frontend keeps the token in `localStorage` under `trackify_token`.

## Folder structure

- Frontend views are HTML fragments in `frontend/views/`; styles and JavaScript are in `frontend/assets/css/` and `frontend/assets/js/`; images belong in `frontend/assets/`.
- Frontend API services and utilities belong in `frontend/services/` and `frontend/utils/`.
- Frontend: `frontend/utils/config.js` (API base URL computed from the page URL, role names, token key), `frontend/utils/auth.js` (token in localStorage, decode the payload), `frontend/utils/utils.js` (escape, form helpers, modals, dates), `frontend/services/rest-client.js` (the only file that calls the API), `frontend/assets/js/pages/xxx-page.js` (one page object per view) and `frontend/assets/js/app.js` (router, guard, role class). `index.html` loads libraries first, then config, auth, rest-client, utils, the page scripts and `app.js` last.
- Backend entry point is `backend/index.php` (service registration, global middleware, public routes, one protected `Flight::group` with `AuthMiddleware`, `Flight::start()`); REST routes, services, and DAO belong in `backend/rest/`; middleware, config, and logs are in `backend/`.
- Middleware is in `backend/middleware/`: `AuthMiddleware.php` (401), `RoleMiddleware.php` (403), `RequestLogMiddleware.php` (info.log), `ErrorMiddleware.php` (the only error handler).
- Shared backend helpers are in `backend/utils/`: `exceptions.php`, `Validator.php`, `Logger.php`, `Roles.php`.
- OpenAPI files are in `backend/public/v1/docs/`: `index.html` (Swagger UI, pinned CDN version), `swagger.php`, `doc_setup.php` (info, server, shared responses, schemas) and `paths/XxxPaths.php` (one per routes file).
- Database schema belongs in `database/`.
- Project documentation belongs in `docs/`.

## Architecture rules

- Keep frontend and backend code separate. Frontend files contain only HTML, CSS, and JavaScript; backend files contain PHP.
- Keep frontend navigation within the SPA; use shared JavaScript rather than adding page-specific inline scripts.
- Backend request flow must be route -> service -> DAO -> database. Each layer calls only the layer directly below it. Only services call DAO classes.
- Routes read the request, call one service method and return JSON with `Flight::json()`. Routes contain no SQL, DAO calls, business rules or try/catch. Request bodies are read with `Flight::jsonBody()`.
- Services contain all validation and business rules (using `Validator`), never write SQL and never use `Flight::request()`. A broken rule throws an `HttpException` subclass (`ValidationException` 400, `UnauthorizedException` 401, `ForbiddenException` 403, `NotFoundException` 404, `ExternalServiceException` 503). Services never return `false` or error arrays.
- `ErrorMiddleware` (registered with `Flight::map('error' | 'notFound' | 'methodNotFound')`) turns every exception into `{"error": "..."}`. Unexpected errors return a generic 500 and are logged to `backend/logs/error.log` with class, message and `file:line`; responses never contain SQL, stack traces or file paths. Do not use `Flight::halt()` for errors: throw an exception so it is logged.

## Authentication and authorization rules

- The token is read only by `AuthMiddleware` from `Authorization: Bearer <token>` (with `REDIRECT_HTTP_AUTHORIZATION` as fallback); routes never read the header. On success it stores the payload user with `Flight::set('user', ...)`.
- Order: `AuthMiddleware` (group middleware, 401) runs before `RoleMiddleware` (route middleware, 403), so a request without a token always gets 401. A new protected routes file goes inside the protected group in `index.php`.
- Role checks: one line per route, `->addMiddleware(new RoleMiddleware([Roles::ADMIN]))`. Never write `if ($user['role'] ...)` in a route.
- Ownership checks live in the services: routes pass `Flight::get('user')` as `$current_user`, and `BaseService::check_owner()` answers 403 when a member touches another user's row (load first: 404, then 403). A `null` current user means no check (used by `test.php`).
- The owner of a new row (`user_id`) comes from the token, never from the body; only an admin may choose another user. List endpoints filter by owner in SQL for members (same URL, different data).
- The JWT payload holds only `id`, `name`, `email`, `role`, `iat`, `exp`; never a password or hash. Login answers the same message for an unknown email and a wrong password.

## Logging rules

- `RequestLogMiddleware` writes one `info.log` line per request after the response: method, URL, status, `user=`, `role=`, duration in ms.
- `info.log` also gets `LOGIN`, `REGISTER` and successful weather API calls. `error.log` gets unexpected exceptions and database errors, `LOGIN FAILED`, every 401 and 403, unknown URLs (404) and weather API failures.
- Never log passwords, hashes or tokens.

## Frontend rules

- Only `frontend/services/rest-client.js` talks to the backend. It sends JSON, adds the token, sends the user to the login view on 401 (except on the login form), shows "You do not have permission to do this." on 403 and otherwise shows the backend's `error` message.
- Views in `frontend/views/` contain markup only: no `<script>`, no inline event handlers, no hard-coded data. Every number, list and name comes from the API.
- Every API value put into HTML goes through `Utils.escape()` (or jQuery `.text()`).
- Page scripts bind events with `.off().on()` and use delegated events for buttons created by `render()`. After every successful change: close the modal or reset the form, show a toast, load the data again. On a 400 keep the form open and show the backend's message.
- Role-based UI uses the `admin-only` class (hidden unless `<body>` has `role-admin`). Hiding is convenience only; the backend is the guard.
- The frontend is served by the same Apache server as the backend (`/trackify/frontend/`); never hard-code `http://localhost` in a script.
- Each service lists its writable `$fields`; `BaseService::prepare()` drops everything else. Server-calculated values (password hashes, `goals.workouts_completed`, ids, timestamps) are never accepted from the client.
- A missing foreign key returns 400, and a parent that still has children cannot be deleted (400); never let a raw database error reach the client.
- The third-party API is called only from `WeatherService`, with connect and total timeouts. Failures are logged and become a 503 with a friendly message.
- Every route has exactly one OpenAPI operation and vice versa. Input schemas exclude server-calculated fields; output schemas exclude secrets. Every operation needs `bearerAuth` unless it says `security: []` (only `GET /`, register and login); protected operations document 401, role- or owner-restricted ones also 403.
- Use PDO prepared statements for all database queries.
- Keep credentials and keys (database password, `JWT_SECRET`) in `backend/config/config.php`; commit only `backend/config/config.example.php` with placeholder values.
- Never commit runtime logs or the `backend/vendor/` directory.
- Keep DAO SQL in DAO classes, not services, routes, or frontend files.
- DAO writable-column allowlists must exclude primary keys and database-generated timestamps.
- The user DAO's list and get-by-id queries must never return password hashes, and no endpoint may return one.
- Do not add dependencies beyond FlightPHP, firebase/php-jwt and swagger-php (backend) and Bootstrap, MDB UI Kit, jQuery, toastr and Chart.js (frontend), alter the data model, or claim later-milestone features are implemented without discussing the change.

## Conventions

- PHP classes use PascalCase and each file is named after its class; JavaScript variables and functions use camelCase.
- PHP CRUD and finder methods in DAOs and services use snake_case as in the course labs (`get_all`, `get_by_id`, `get_by_user`, `count_by_role`); internal helpers use camelCase (`getConnection`, `loadConfig`). Existing Milestone 2 helpers (`only_columns`, `query_unique`, `tableName`) keep their names.
- REST paths are lowercase plural nouns, with hyphens for two words (`/workout-exercises`); ids use `@id:[0-9]+`.
- Database tables and columns use snake_case.
- Use semantic HTML and responsive Bootstrap layout. Keep shared styling and behavior in their frontend CSS and JavaScript files.
- Surface errors to users appropriately and log technical details on the backend without exposing secrets.

## AI assistant rules

- Read this file before making project changes and stay within the folder boundaries for the task.
- Make small, reviewable changes and explain the files changed.
- Do not invent AI prompts, mistakes, test accounts, API behavior, or completed milestone work in documentation.
- Update `docs/AI_LOG.md` truthfully when AI is used, and ask the student to verify entries that require personal confirmation.

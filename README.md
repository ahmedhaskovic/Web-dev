# Trackify

Trackify is a fitness tracking single-page application. Members register, log their workouts and the exercises inside them, set weight goals, and see a personal dashboard with their statistics and an outdoor-workout weather forecast. Admins also manage the shared exercise library and every user account.

| Milestone | Status |
|---|---|
| M1: static SPA frontend, ERD | done |
| M2: MySQL schema and DAO layer | done |
| M3: services, REST routes, OpenAPI/Swagger, external API | done |
| M4: JWT authentication, role middleware, logging middleware, connected frontend | done (this branch) |
| M5: frontend MVC, validations, deployment | planned |

## Technology

- Frontend: HTML, CSS, JavaScript, Bootstrap 5, jQuery 3.7 (Ajax), toastr (messages), Chart.js
- Backend: PHP 8.2+, FlightPHP 3, PDO, firebase/php-jwt 7 (JWT), swagger-php 5 (OpenAPI attributes)
- Database: MySQL 8.0.16+ (needed for `CHECK` constraints), utf8mb4
- External API: [Open-Meteo](https://open-meteo.com) geocoding and forecast (free, no API key)

## Entities and relationships

| Table | Main columns | Relationships |
|---|---|---|
| `users` | name, email (unique), password (bcrypt hash), role, current_weight, city | has many workouts and goals |
| `workouts` | user_id, date, total_calories, notes | belongs to a user; has many workout_exercises |
| `exercises` | name (unique), description, muscle_group | used by many workout_exercises |
| `workout_exercises` | workout_id, exercise_id, duration, sets, reps, weight | join table between workouts and exercises |
| `goals` | user_id, target_weight, start_weight, target_date, workouts_completed | belongs to a user |

`workouts` and `exercises` are many-to-many through `workout_exercises`. Every table has an auto-increment `id` and generated `created_at`/`updated_at` timestamps. See `ERD.png` (Milestone 3 added the `users.city` column).

## Roles and test accounts

Roles: `admin` and `member`. Everybody who registers becomes a member. The sample data contains these accounts, all with the local-only password `TrackifyDemo!2026`:

| Role | Email | City |
|---|---|---|
| admin | `admin@trackify.local` | Sarajevo |
| member | `marko@trackify.local` | Mostar |
| member | `lejla@trackify.local` | Bihać |

### Permission matrix

| Resource | member | admin |
|---|---|---|
| Exercises | read | create, read, update, delete |
| Workouts | create, read, update, delete **own** | all workouts of every user |
| Workout exercises | create, read, update, delete in **own** workouts | all entries |
| Goals | create, read, update, delete **own** | all goals of every user |
| Users | only their own profile through `/auth/me` (name, password, weight, city) | create, read, update, delete every user, except deleting their own account |
| Weather forecast | own | any user |

A guest (not logged in) can only open the login and register pages. Roles are checked in the backend by `RoleMiddleware` (403); "own" is checked in the services with `check_owner()` (403), and the owner of a new workout or goal is always taken from the token. The frontend hides admin buttons and pages for members, but that is only convenience: the backend refuses the request anyway.

## Authentication

- `POST /auth/register` creates a member and `POST /auth/login` checks the bcrypt hash with `password_verify()`. Both answer `{"user": {...}, "token": "..."}`.
- The token is a JWT signed with HS256 and `JWT_SECRET`, valid for 24 hours (`JWT_EXPIRATION`). It contains the user's id, name, email and role, never the password.
- The frontend keeps the token in `localStorage` and sends it with every request as `Authorization: Bearer <token>`. `AuthMiddleware` answers `401` when it is missing, invalid or expired; the frontend then removes it and opens the login page.
- A wrong password and an unknown email get the same message: `Invalid email or password.`

## Logging

Middleware writes two log files (both ignored by Git):

- `backend/logs/info.log`: one line per request (`[2026-12-21 10:15:04] INFO GET /workouts 200 user=2 role=member 14ms`), successful logins and registrations, and every successful weather API call.
- `backend/logs/error.log`: unexpected exceptions and database errors with class, message and `file:line`, failed logins, every 401 and 403, unknown URLs (404) and weather API failures.

Passwords and tokens are never logged.

## External API: outdoor workout forecast

`GET /users/{id}/weather?days=1..7` reads the user's city, finds it with the Open-Meteo geocoding API, loads the daily forecast and returns, per day: description, min/max temperature, chance of rain, wind, `outdoor_ok` and a short advice text. The dashboard shows it as the "Outdoor workout conditions" card (3 days) with a loading state, and a friendly message when the user has no city or the API is unavailable. A member can only see their own forecast; the city is set at registration or on the Edit profile page.

- No API key is needed; the URLs and the 5-second timeout are in `backend/config/config.php`.
- Timeouts, connection errors, non-2xx responses, invalid JSON and missing fields are written to `backend/logs/error.log` and return `503` with a friendly message. The rest of the API keeps working.
- A user without a city or `days` outside 1-7 returns `400`; a city Open-Meteo cannot find returns `404`.
- Each successful call writes one line to `backend/logs/info.log`.

## Run locally

1. **Database.** Start MySQL. If you imported an older version of `trackify.sql`, drop the old database first (`DROP DATABASE trackify;`), because Milestone 3 added a column. Then import the file as UTF-8:
   - phpMyAdmin: **Import** tab, choose `database/trackify.sql`, character set `utf-8`.
   - Command line: `mysql -u root --default-character-set=utf8mb4 < database/trackify.sql`

2. **Configuration.** Copy the template, adjust the database settings if they differ from the XAMPP defaults (`127.0.0.1:3306`, database `trackify`, user `root`, empty password) and replace the example `JWT_SECRET` with your own random string of at least 32 characters (`php -r "echo bin2hex(random_bytes(32));"`). Every value can also be set as an environment variable of the same name.

   ```powershell
   Copy-Item .\backend\config\config.example.php .\backend\config\config.php
   ```

   `backend/config/config.php` is ignored by Git; only `config.example.php` is committed.

3. **Dependencies.** From `backend/` run `composer install` (installs FlightPHP, firebase/php-jwt and swagger-php into `backend/vendor/`, which is ignored by Git).

4. **Serve the API.**
   - XAMPP/Apache: put the project in `htdocs` (for example `htdocs/trackify`) with `mod_rewrite` enabled. The API is then at `http://localhost/trackify/backend/`. `backend/.htaccess` passes the `Authorization` header to PHP and blocks direct access to `config`, `logs`, `vendor`, `utils`, `rest`, `middleware` and the test scripts.
   - Quick alternative for development only (no `.htaccess` protection): `php -S 127.0.0.1:8080 -t backend`, API at `http://127.0.0.1:8080/`.

5. **Swagger documentation:** `http://localhost/trackify/backend/public/v1/docs/` (or `http://127.0.0.1:8080/public/v1/docs/` with the PHP server). The server URL in the document is worked out automatically from the folder.

6. **Frontend:** open <http://localhost/trackify/frontend/> through the same Apache server and log in with a test account. The frontend computes the API address from its own URL (`frontend/` -> `backend/`), so it must be served from the same server as the backend; VS Code Live Server is another origin and cannot reach the API.

Deployed application: pending (Milestone 5).

## Tests

Run from the project root:

```powershell
php .\backend\test.php
php .\backend\rest\services\test.php
```

- `backend/test.php` checks the DAO layer.
- `backend/rest/services/test.php` tries to break every business rule (validation, uniqueness, foreign keys, delete protection, calculated fields). It runs inside one transaction that is always rolled back, so it leaves no data behind, and it exits with code 1 if any check fails. It cannot be run from a browser.

## API endpoints

All responses are JSON. Errors look like `{"error": "..."}`. Every endpoint except the first three needs the token; without a valid one it answers `401`.

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/` | 200 health check (public) | |
| POST | `/auth/register` | 201 `{user, token}` (public) | 400 |
| POST | `/auth/login` | 200 `{user, token}` (public) | 400, 401 |
| GET / PUT | `/auth/me` | 200 own profile / `{user, token}` | 400, 401 |
| GET | `/users`, `/workouts`, `/exercises`, `/workout-exercises`, `/goals` | 200 list (members get only their own workouts, entries and goals; `/users` is admin-only) | 401, 403 |
| GET | `/{entity}/{id}` | 200 | 401, 403, 404 |
| POST | `/{entity}` | 201 created row | 400, 401, 403 |
| PUT | `/{entity}/{id}` (full replace) | 200 updated row | 400, 401, 403, 404 |
| DELETE | `/{entity}/{id}` | 200 `{"message": "... deleted."}` | 400, 401, 403, 404 |
| GET | `/users/{id}/workouts` | 200 the user's workouts, newest first | 401, 403, 404 |
| GET | `/users/{id}/goals` | 200 the user's goals | 401, 403, 404 |
| GET | `/workouts/{id}/exercises` | 200 the workout's exercises with names | 401, 403, 404 |
| GET | `/exercises/muscle-groups` | 200 workouts per muscle group | 401 |
| GET | `/users/{id}/weather?days=3` | 200 forecast | 400, 401, 403, 404, 503 |

`/users` and the create, update and delete routes of `/exercises` are admin-only (`403` for a member). An unknown URL returns a JSON `404`; a known URL with the wrong method returns a JSON `405` with an `Allow` header. Unexpected errors return a generic `500` and are logged to `backend/logs/error.log` without exposing SQL, stack traces or file paths.

## Business rules

- **Users:** name 2-100 characters; email valid, unique and stored in lowercase; password 8-72 characters with a letter and a digit, stored only as a bcrypt hash and never returned (on update it is optional and kept when left out); role `admin` or `member` (default `member`); weight 20-500 kg; optional city. The last admin cannot be deleted or changed to a member, and an admin cannot delete their own account. A user who still has workouts or goals cannot be deleted.
- **Workouts:** the user must exist and cannot change; the date is a real `YYYY-MM-DD` date, not in the future and not before 2000; calories 0-10000 (default 0); notes up to 1000 characters. Deleting a workout also deletes its exercise entries.
- **Exercises:** name unique (ignoring case), description and muscle group required. An exercise used in any workout cannot be deleted.
- **Workout exercises:** the workout and exercise must exist; an exercise appears at most once per workout; an entry cannot move to another workout; duration 1-600 minutes, sets 1-100, reps 1-1000, weight 0-1000 kg (default 0).
- **Goals:** the user must exist and cannot change; both weights 20-500 kg and different from each other; a new or changed target date must be in the future. `workouts_completed` is calculated by the server (the user's workouts from the goal's creation date to its target date) and recalculated whenever the user's workouts change; a client value is ignored.
- **All entities:** only known fields are accepted (ids, timestamps and calculated values are ignored), arrays or objects in place of a single value are rejected, names and notes cannot contain `<` or `>`.

## Project structure

```text
frontend/
  index.html              SPA shell: libraries, shared confirm dialog, scripts in order
  views/                  HTML fragments, one per page (markup only, no data)
  utils/                  config.js (API URL), auth.js (token), utils.js (escape, forms, modals)
  services/rest-client.js the only file that calls the API ($.ajax, token, 401/403 handling)
  assets/js/app.js        SPA router: login guard, admin-only views, role class on <body>
  assets/js/pages/        one page script per view: init, load, render, save, remove
  assets/css/styles.css   shared styles
backend/
  index.php               Flight entry point: services, middleware, public routes, protected group
  .htaccess               Authorization header, rewrite to index.php, 403 for private folders
  composer.json / .lock   FlightPHP, firebase/php-jwt and swagger-php
  config/                 config.example.php (committed), config.php (private)
  utils/                  exceptions.php, Validator.php, Logger.php, Roles.php
  rest/
    routes/               AuthRoutes.php, one XxxRoutes.php per entity + WeatherRoutes.php
    services/             BaseService, AuthService, one XxxService per entity, WeatherService, test.php
    dao/                  BaseDao and one DAO per entity
  middleware/             AuthMiddleware (401), RoleMiddleware (403), RequestLogMiddleware, ErrorMiddleware
  public/v1/docs/         Swagger UI (index.html), swagger.php, doc_setup.php, paths/
  logs/                   info.log and error.log (ignored by Git)
  test.php                DAO tests
database/trackify.sql     schema and sample data
docs/AI_LOG.md            AI usage log
AGENTS.md                 rules for AI coding assistants
```

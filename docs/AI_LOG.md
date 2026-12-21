# AI Log

## Milestone 1

### Tools and tasks

- **Work already in place before this AI-assisted pass:** the Trackify project, its initial frontend screens and styling, static demo content, image assets, and draft ERD. These were the starting point for the milestone review, not generated from scratch in this session.
- **Student's role:** supplied the existing project and milestone scope. The student is responsible for reviewing, understanding, and deciding which proposed changes to keep before submission.
- **Tool:** Copilot AI assistant in VS Code; the model name was not recorded in this session.
- **Task:** Check the pre-existing Trackify project against the supplied milestone and lab PDFs and help close identified M1 gaps.
- **Main prompt excerpt:** “I already made the project, but need help making it fullfill all the milestone 1 requirements…”
- **AI assistance:** limited to this M1 pass: reviewed the rubric, reorganized the existing frontend into the required folders, repaired SPA navigation and dashboard interactions, added the missing static views, and scaffolded the required project and AI documentation. The existing project concept, initial screens, styling, assets, and ERD were already in place and were not created in this session.

### Where the AI was wrong or needed correction

1. The first local PDF-extraction script wrote extracted typographic characters using the Windows console's default encoding and failed with a `UnicodeEncodeError`. The failure was visible in the command output. The script was corrected to write UTF-8 output; the PDFs remained local.
2. An initial multi-file patch expected an HTML script block that did not match the actual `frontend/index.html` contents, so the patch failed and made no changes. The failure was checked, and the edits were split into smaller patches using the file's actual contents.

These are the two concrete issues encountered during this AI-assisted task. Add any further code-generation mistakes you find during your own review, including what was wrong, how you identified it, and how you corrected it.

## Milestone 2

### Tools and tasks

- **Tool:** GitHub Copilot. The Milestone 2 commit `e1f9420` carries a `Co-authored-by: Copilot` line; the model name was not recorded.
- **Task:** add the MySQL schema and the DAO layer for the five planned entities.
- **AI assistance:** commit `e1f9420` ("Complete Milestone 2 database and DAO layer"), co-authored with Copilot, added `database/trackify.sql` (schema and sample data), `BaseDao.php` and the five entity DAOs in `backend/rest/dao/`, the DAO test script `backend/test.php`, the database settings in `config.example.php`, the DAO section of README.md and the Milestone 2 rules in AGENTS.md.
- **Prompts:** the prompt text for this milestone was not saved, so no excerpts are quoted here.

### Where the AI was wrong or needed correction

1. **Files did not match the folder structure the same commit documented.** After `e1f9420`, AGENTS.md said the entry point is `backend/index.php`, that styles and scripts live in `frontend/assets/css/` and `frontend/assets/js/`, and that frontend services and utilities belong in `frontend/services/` and `frontend/utils/`. In the files, however, the entry point was still `backend/rest/index.php`, the stylesheet and script were still in `frontend/css/` and `frontend/js/`, the two frontend folders did not exist, and empty `backend/dao/`, `backend/routes/` and `backend/services/` placeholder folders were left outside `backend/rest/`. *Fixed:* in the follow-up commit `b4d983b`, which moved everything into the documented structure, added `frontend/services/` and `frontend/utils/`, and updated the paths in `frontend/index.html` and `.github/agents/frontend.agent.md`.

### Verification

The DAO test script from this milestone, `backend/test.php`, was re-run by the AI during Milestone 4 and printed "All DAO tests passed."

### Student review

- **Kept the project structure consistent.** I followed up the Copilot commit with my own commit `b4d983b`, which moved the entry point, the frontend stylesheet and script and the placeholder folders into the structure documented in AGENTS.md, and updated every path that depends on them.
- **Submitted the work.** I committed both Milestone 2 commits under my own name and submitted them through pull request #2 (`milestone2` into `main`), which was merged on 2 November 2026.
- **Further mistakes:** I did not find mistakes in the AI's code beyond the one listed above.

## Milestone 3

### Tools and tasks

- **Tool:** Claude Code (Anthropic), run as a cloud session from claude.ai. The exact model name is not recorded in this file.
- **Student's role:** wrote the Milestone 3 task brief (scope, architecture rules, naming, verification checklist), asked the AI to inspect the project and present a plan before writing any code, and approved that plan. The student made these decisions: add a nullable `users.city` column for the weather feature; have the server calculate `goals.workouts_completed`; block deleting a user who still has workouts or goals, while deleting a workout also deletes its exercise entries; create a local, Git-ignored `config.php` for testing.
- **AI assistance:** the AI wrote all Milestone 3 code and documentation in this branch: `utils/` (exceptions, Validator, Logger), the DAO additions (`loadConfig`, `find_where`, `count_where`, small finders), `BaseService` and the six services, the route files, `index.php` (error, 404 and 405 handlers), the Open-Meteo `WeatherService`, the OpenAPI attribute files and Swagger UI page, `.htaccess`, the service test script, the schema change for `users.city`, and the updates to README.md and AGENTS.md. It also ran the tests listed below in its own environment (MySQL 8.0, Apache with mod_php, headless Chromium).
- **Most important prompts (excerpts):**
  - "Your job is to finish **Milestone 3 only**: services, FlightPHP routes, OpenAPI/Swagger documentation, and one external API."
  - "Phase A: Inspect (read-only, no edits) … Phase B: Plan, then stop for approval … **Do not write code until I approve the plan.**"
  - "Never fabricate. Do not claim something works unless you ran it."
  - "approve" (accepting the four recommended decisions above)

### Where the AI was wrong or produced poor code

1. **Wrong library version.** The first `composer require zircote/swagger-php` installed version 7.8.0. The AI had planned to use `OpenApi\Attributes` and `OpenApi\Generator`, which version 7 marks as deprecated and removes in 8.0. *Noticed:* by reading the installed package's source and migration guide before writing any documentation code. *Fixed:* pinned `zircote/swagger-php:^5.0` (5.8.3), where those classes are the stable API.
2. **A test that passed for the wrong reason.** In the first run of `rest/services/test.php`, the "password is required" check passed, but the error message was "A user with this email already exists." The test reused an email that was already taken, so a different rule threw the same `ValidationException`. *Noticed:* by reading the printed message next to the PASS. *Fixed:* gave the test its own email and extended `attempt()` with an optional expected-message check, also used for two other checks where several rules could fire.
3. **Wrong `Allow` header on 405 responses.** The first `methodNotFound` handler used only the route Flight passed in, so `PATCH /users/1` answered `Allow: DELETE, OPTIONS` even though GET and PUT also exist. *Noticed:* in the first HTTP smoke test. *Fixed:* the handler now collects the methods of every route whose URL matches (`GET, HEAD, OPTIONS, PUT, DELETE`).
4. **Broken OpenAPI references.** A helper script that wrote the `paths/*.php` files turned "Workout exercise" into the schema name `Workoutexercise` instead of `WorkoutExercise`, so six `$ref`s pointed to schemas that do not exist. *Noticed:* swagger-php printed warnings when the document was generated with `display_errors` turned on for the check. With display errors off, as in `swagger.php`, the docs page would have loaded with broken schemas and no visible error. *Fixed:* corrected the name conversion, regenerated the files and confirmed zero warnings; the document now also passes an OpenAPI 3.0 validator.

### Verification run by the AI

`php -l` on all PHP files; `backend/test.php` (DAO) and `backend/rest/services/test.php` (business rules, rolled back afterwards) both pass; an HTTP test of every entity (CRUD, 400/404/405, delete protection, ignored server fields, no leaked hashes, SQL, stack traces or paths) passes on both the PHP built-in server and Apache; a forced 500 (MySQL stopped) returns a generic message and is logged; the weather endpoint returns real data for "Bihać", and simulated timeouts, connection and DNS failures, HTTP 500 and invalid JSON all return 503 and are logged; the Swagger UI loads in a headless browser with all tags and working "Try it out"; route and OpenAPI operations match exactly (31/31); protected folders return 403.

### Student review

- **Defined the scope and process.** I wrote the Milestone 3 brief myself (scope, architecture rules, naming conventions and a verification checklist) and required the AI to inspect the existing project and present a plan before writing any code.
- **Made the design decisions.** I approved the plan and settled four open questions: adding `users.city` for the weather feature, calculating `goals.workouts_completed` on the server, blocking the deletion of users who still have workouts or goals, and using a local, Git-ignored configuration file for testing.
- **Checked the result against the course requirements.** I had the finished work compared with the official requirements document. This confirmed all four graded parts and flagged two points that belong to Milestone 4: 401/403 responses (authentication) and showing the weather data in the user interface.
- **Protected the repository.** I kept `milestone2` untouched, had Milestone 3 developed on its own `milestone3` branch, and set a firm rule that nothing reaches `main` without a pull request.
- **Submitted the work under my own name.** When the first commit showed the AI as its author, I had it re-authored under my own name and verified the final commit (author and file list) before pushing it. Before overwriting the branch with `--force-with-lease`, I made sure I understood what it replaces and that it does not merge anything.
- **Opened the pull request correctly.** I opened the pull request from `milestone3` into `main` with `ibu-web-programming2001` as reviewer, before the deadline, and left the merge to the reviewer.
- **Further mistakes:** I did not find mistakes in the AI's code beyond the four listed above.

## Milestone 4

### Tools and tasks

- **Tool:** Claude Code (Anthropic), run as a cloud session from claude.ai. The exact model name is not recorded in this file.
- **Student's role:** sent the course labs (07 JWT and middleware, 08 authorization, 10 Ajax) and the requirements, wrote the Milestone 4 brief (working rules, rubric checklist, backend and frontend structure, verification list), asked for a gap table and the open decisions before any code, and decided: the permission matrix (members manage only their own workouts, workout exercises and goals and read the exercise library; admins do everything except delete their own account), profile editing through `/auth/me` (name, password, current weight, city; email and role fixed), login and register as the only guest pages, the weather card on the dashboard, a 24-hour token in localStorage, replacing the static water and calorie-intake trackers with real workout data, and adding firebase/php-jwt, jQuery and toastr. The student commits and opens the pull request.
- **AI assistance:** the AI wrote the Milestone 4 code and documentation in this branch: `utils/Roles.php`, the four middleware classes, `AuthService` and `AuthRoutes`, ownership checks in `BaseService` and the services, role checks in the routes, the new `index.php` layout, the `.htaccess` header rule, the OpenAPI changes (`bearerAuth`, 401/403, `AuthPaths.php`), the whole connected frontend (`config.js`, `auth.js`, `utils.js`, `rest-client.js`, one page script per view, the rewritten views, the new Users view, `app.js`), and the updates to README.md and AGENTS.md. It also updated FlightPHP from 3.19.4 to 3.19.5 because `composer audit` reported an advisory for 3.19.4.
- **Most important prompts (excerpts):**
  - "Never commit, stage, push or merge. I commit myself."
  - "Follow AGENTS.md and the course labs exactly (folder structure, naming, layers). If a lab and my existing code disagree, tell me and ask."
  - "I must defend this without AI, so write simple, readable code with short comments that explain WHY."
  - "Ask me before: changing the database schema, adding a library, deleting a file, or making any choice the requirements don't settle."
  - "and make a milestone4 branch on which you will work"

### Where the AI was wrong or produced poor code

1. **Exercise form did not match the backend rules.** The AI wrote the new exercise form with an optional description and a 100-character muscle group, but `ExerciseService` (Milestone 3) requires a description and allows at most 60 characters for the muscle group. *Noticed:* in the headless-browser test, saving a new exercise kept the modal open; `info.log` showed `POST /exercises 400`. *Fixed:* the description field is now required and the muscle group input has `maxlength="60"`.
2. **User forms without the required weight.** The register form and the admin user form did not ask for `current_weight`, although the column is `NOT NULL` and the service requires it, so every registration from the UI would have failed. *Noticed:* creating a user in the browser test returned `400 current_weight is required.` *Fixed:* added a required weight field to the register form and made it required in the Edit profile and Users forms.
3. **Guessed names in a documentation script.** The script that added the 403 responses to `paths/*.php` used operation ids the AI guessed (`getUserWorkouts`, `getUserGoals`, `getWorkoutExercisesOfWorkout`) instead of the real ones (`getWorkoutsOfUser`, `getGoalsOfUser`, `getExercisesOfWorkout`), so three operations that can answer 403 were documented without it. *Noticed:* the AI's own check of how many 403 responses each file contained. *Fixed:* added the missing 403s and checked the printed list of operation ids.
4. **A file deleted without asking.** The AI deleted `backend/middleware/.gitkeep` while creating the middleware files, although the brief says to ask before deleting any file. *Noticed:* right after the command. *Fixed:* restored the file and left the decision to the student.

### Verification run by the AI

The AI ran these checks in its own Linux test copy (PHP 8.3, MySQL 8.0, Apache with the project's `.htaccess`), not on the student's XAMPP:

- `php -l` on all 42 PHP files: no syntax errors. `backend/test.php`: all DAO tests passed. `backend/rest/services/test.php`: 103 passed, 0 failed.
- A script with 55 HTTP checks against the permission matrix: 55 passed. It covered no token, a changed token, an expired token and a token signed with another secret (all 401); a member on admin routes and on other users' rows (403); a missing row answering 404 before 403; `user_id` taken from the token; register forcing `member`; `PUT /auth/me` ignoring role, email and id; the same message for a wrong password and an unknown email; 400, 404 and 405 answers.
- MySQL stopped on purpose: the client got only the generic 500 message, and `error.log` got the `PDOException` with `BaseDao.php:199`.
- `info.log` and `error.log` contained the expected request, `LOGIN`, `REGISTER`, weather, `LOGIN FAILED`, 401, 403 and 404 lines, and no passwords, hashes or tokens.
- A headless-browser test of the frontend as admin, member and guest: 55 passed. Three earlier runs failed because of the test itself, not the app: its console filter counted the browser's own "Failed to load resource" lines for the 401/403 requests the test makes on purpose, and one run reused an email left in the database by a previous run.
- Swagger UI: 35 routes and 35 documented operations; the Authorize button works, and Try it out on `GET /auth/me` answered 401 without a token and 200 with one.
- Known limitation, not fixed: a login with an unknown email answers faster (about 1 ms) than one with a wrong password (about 50 ms), because no password hash is checked.
- The database was re-imported from `database/trackify.sql` after testing.

### Student review

- **Set the scope and the rules.** I wrote the Milestone 4 brief: the working rules, the rubric checklist, the backend and frontend structure and the verification list. I required a gap table and a list of open decisions before any code was written, and I made those decisions myself (listed under "Student's role" above), including keeping the three `.gitkeep` placeholder files.
- **Kept control of my repository.** I did not let the AI commit or push on my behalf. When it started to commit Milestone 4 from its own session, I stopped it before anything ran and had its related log change undone. I bring the work into my own project, commit it under my own name and open the pull request myself.
- **Verified the change before committing.** I created `milestone4` from an up-to-date `main`, brought in the new and changed files and confirmed with `git status` that exactly the expected 42 changed and 23 new files appeared, with `config.php`, `logs/` and `vendor/` kept out of Git. I confirmed my Git author identity and installed the new dependencies with Composer (`composer show` lists firebase/php-jwt 7.3.1 and flightphp/core 3.19.5).
- **Tested on my own XAMPP.** With the AI session connected to my project folder, I had it create my private `config.php` with a new random JWT secret and import `database/trackify.sql` into my local MySQL. The checks against my installation passed: admin and member login; `GET /auth/me` with a token (200) and without one (401); a member blocked from `GET /users` (403); a member seeing only their own workouts; the same 401 message for a wrong password and an unknown email; and a live weather forecast.
- **Further mistakes:** I did not find mistakes in the AI's code beyond the four listed above.

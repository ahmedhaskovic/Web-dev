<?php

// User endpoints (the admin panel). Routes only read the request, call one service method and return JSON.
// Errors are thrown by the service and turned into JSON by ErrorMiddleware.
// Every route is admin-only; a member reads and changes their own account through /auth/me.
// Exception: GET /users/{id}/workouts, /goals and /weather are in their own routes files.

Flight::route('GET /users', function () {
    Flight::json(Flight::userService()->get_all());
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('GET /users/@id:[0-9]+', function ($id) {
    Flight::json(Flight::userService()->get_by_id($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('POST /users', function () {
    Flight::json(Flight::userService()->add(Flight::jsonBody()), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// PUT replaces the whole record, so every required field must be sent.
Flight::route('PUT /users/@id:[0-9]+', function ($id) {
    Flight::json(Flight::userService()->update($id, Flight::jsonBody()));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// The user from the token is passed in, so an admin cannot delete their own account.
Flight::route('DELETE /users/@id:[0-9]+', function ($id) {
    Flight::userService()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'User deleted.']);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

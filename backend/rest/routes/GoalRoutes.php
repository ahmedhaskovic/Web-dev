<?php

// Goal endpoints. Routes only read the request, call one service method and return JSON.
// Errors are thrown by the service and turned into JSON by ErrorMiddleware.
// Every route passes the user from the token (Flight::get('user')) to the service, which lets a
// member see and change only their own goals (403 otherwise) and lets an admin do everything.

// All goals of one user, closest target date first.
Flight::route('GET /users/@id:[0-9]+/goals', function ($id) {
    Flight::json(Flight::goalService()->get_by_user($id, Flight::get('user')));
});

// An admin gets every goal, a member only their own.
Flight::route('GET /goals', function () {
    Flight::json(Flight::goalService()->get_all(Flight::get('user')));
});

Flight::route('GET /goals/@id:[0-9]+', function ($id) {
    Flight::json(Flight::goalService()->get_by_id($id, Flight::get('user')));
});

Flight::route('POST /goals', function () {
    Flight::json(Flight::goalService()->add(Flight::jsonBody(), Flight::get('user')), 201);
});

// PUT replaces the whole record, so every required field must be sent.
Flight::route('PUT /goals/@id:[0-9]+', function ($id) {
    Flight::json(Flight::goalService()->update($id, Flight::jsonBody(), Flight::get('user')));
});

Flight::route('DELETE /goals/@id:[0-9]+', function ($id) {
    Flight::goalService()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'Goal deleted.']);
});

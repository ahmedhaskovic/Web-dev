<?php

// Workout endpoints. Routes only read the request, call one service method and return JSON.
// Errors are thrown by the service and turned into JSON by ErrorMiddleware.
// Every route passes the user from the token (Flight::get('user')) to the service, which lets a
// member see and change only their own workouts (403 otherwise) and lets an admin do everything.

// All workouts of one user, newest first.
Flight::route('GET /users/@id:[0-9]+/workouts', function ($id) {
    Flight::json(Flight::workoutService()->get_by_user($id, Flight::get('user')));
});

// An admin gets every workout, a member only their own.
Flight::route('GET /workouts', function () {
    Flight::json(Flight::workoutService()->get_all(Flight::get('user')));
});

Flight::route('GET /workouts/@id:[0-9]+', function ($id) {
    Flight::json(Flight::workoutService()->get_by_id($id, Flight::get('user')));
});

Flight::route('POST /workouts', function () {
    Flight::json(Flight::workoutService()->add(Flight::jsonBody(), Flight::get('user')), 201);
});

// PUT replaces the whole record, so every required field must be sent.
Flight::route('PUT /workouts/@id:[0-9]+', function ($id) {
    Flight::json(Flight::workoutService()->update($id, Flight::jsonBody(), Flight::get('user')));
});

Flight::route('DELETE /workouts/@id:[0-9]+', function ($id) {
    Flight::workoutService()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'Workout deleted.']);
});

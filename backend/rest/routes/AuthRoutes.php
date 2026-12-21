<?php

// Account endpoints. POST /auth/register and POST /auth/login are public: a user who is not
// logged in has no token yet. GET and PUT /auth/me need the token, so they add AuthMiddleware
// themselves (this file is required outside the protected group in index.php).

Flight::route('POST /auth/register', function () {
    Flight::json(Flight::authService()->register(Flight::jsonBody()), 201);
});

Flight::route('POST /auth/login', function () {
    Flight::json(Flight::authService()->login(Flight::jsonBody()));
});

// The logged-in user's own profile; the user id comes from the token.
Flight::route('GET /auth/me', function () {
    Flight::json(Flight::authService()->get_profile(Flight::get('user')));
})->addMiddleware(new AuthMiddleware());

// Change own name, password, current weight and city. Answers with the user and a new token.
Flight::route('PUT /auth/me', function () {
    Flight::json(Flight::authService()->update_profile(Flight::get('user'), Flight::jsonBody()));
})->addMiddleware(new AuthMiddleware());

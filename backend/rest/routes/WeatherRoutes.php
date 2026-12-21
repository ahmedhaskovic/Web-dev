<?php

// External API (Open-Meteo): outdoor workout forecast for the user's city.
// Optional query parameter: ?days=1..7 (default 3).
// A member may only ask for their own forecast (403 otherwise); an admin for any user's.
Flight::route('GET /users/@id:[0-9]+/weather', function ($id) {
    Flight::json(Flight::weatherService()->get_forecast_for_user($id, Flight::request()->query['days'], Flight::get('user')));
});

<?php

// Writes one line per request to logs/info.log, for public and protected routes alike:
//   [2026-12-21 10:15:04] INFO GET /workouts 200 user=2 role=member 14ms
// Registered once in index.php with Flight::before('start', ...), not copied into routes.

class RequestLogMiddleware
{
    public function before(): void
    {
        $start = microtime(true);

        // The status code is only known at the very end of the request (also after an error
        // or a halt), so the line is written by a shutdown function.
        register_shutdown_function(function () use ($start) {
            $request = Flight::request();
            $user = Flight::get('user');   // set by AuthMiddleware; null on public routes

            Logger::info(sprintf(
                '%s %s %d user=%s role=%s %dms',
                $request->method,
                $request->url,
                http_response_code(),
                $user['id'] ?? '-',
                $user['role'] ?? '-',
                (int) round((microtime(true) - $start) * 1000)
            ));
        });
    }
}

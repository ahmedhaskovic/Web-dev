<?php

// Error handling: every exception thrown by a middleware, route, service or DAO ends here.
// It always answers with JSON {"error": "..."} and never shows a stack trace, SQL or a file path.
// Registered in index.php with Flight::map('error', ...), Flight::map('notFound', ...) and
// Flight::map('methodNotFound', ...).

class ErrorMiddleware
{
    public function handle(Throwable $error): void
    {
        if ($error instanceof HttpException) {
            $status = $error->get_status();

            // Rejected requests (401, 403) go to error.log. A 400 or 404 from a service is a
            // normal answer to a wrong request, and a 503 is already logged by WeatherService.
            if ($status === 401 || $status === 403) {
                $this->log($status, $error->getMessage());
            }

            // Expected errors are safe to show to the client.
            $this->send($error->getMessage(), $status);
        }

        // Unexpected errors (database errors such as PDOException, bugs): the details go
        // only to error.log; the client gets a general message.
        $this->log(500, sprintf(
            '%s: %s (%s:%d)',
            get_class($error),
            $error->getMessage(),
            basename($error->getFile()),
            $error->getLine()
        ));

        $this->send('Something went wrong on the server. Please try again later.', 500);
    }

    // No route matches the URL. Many 404s in a short time can mean somebody scans the API.
    public function not_found(): void
    {
        $this->log(404, 'Endpoint not found.');
        $this->send('Endpoint not found.', 404);
    }

    // The URL exists, but not with this HTTP method (for example PATCH /workouts/1).
    // Flight only passes the last matching route, so the methods of every route with this URL are collected.
    public function method_not_found($route): void
    {
        $methods = [];
        foreach (Flight::router()->getRoutes() as $candidate) {
            if ($candidate->matchUrl(Flight::request()->url)) {
                $methods = array_merge($methods, $candidate->methods);
            }
        }
        $allowed = implode(', ', array_unique($methods));

        Flight::response()->header('Allow', $allowed);
        $this->send("Method not allowed. Allowed methods: {$allowed}.", 405);
    }

    // One error.log line with the request, the status and who sent it (user=- when there is no token).
    private function log(int $status, string $message): void
    {
        $request = Flight::request();
        $user = Flight::get('user');

        Logger::error(sprintf(
            '%s %s %d user=%s role=%s %s',
            $request->method,
            $request->url,
            $status,
            $user['id'] ?? '-',
            $user['role'] ?? '-',
            $message
        ));
    }

    // Sends {"error": "..."} with the status code and stops the request.
    private function send(string $message, int $status): void
    {
        // Throw away anything already printed so the response is pure JSON.
        while (ob_get_level() > 0) {
            ob_end_clean();
        }

        Flight::jsonHalt(['error' => $message], $status);
    }
}

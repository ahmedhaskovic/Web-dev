<?php

use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Authentication (401): "who are you?"
// Runs before every protected route. It is registered once for the whole protected group in
// index.php, so a route that is added to the group later is protected automatically.

class AuthMiddleware
{
    public function before($params): void
    {
        $token = $this->read_token();
        if ($token === null) {
            throw new UnauthorizedException('Missing authentication token.');
        }

        try {
            // decode() checks the signature with our secret and the expiry time (exp).
            $decoded = JWT::decode($token, new Key(Config::JWT_SECRET(), 'HS256'));
        } catch (ExpiredException $e) {
            throw new UnauthorizedException('Your session has expired. Please log in again.');
        } catch (Exception $e) {
            // A changed token, a token signed with another secret or a malformed token.
            throw new UnauthorizedException('Invalid authentication token.');
        }

        if (!isset($decoded->user->id, $decoded->user->role)) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        // The user comes from the verified token, so routes and services can trust it:
        // Flight::get('user')['id'] and Flight::get('user')['role'].
        Flight::set('user', (array) $decoded->user);
    }

    // Reads the token from the header "Authorization: Bearer <token>".
    private function read_token(): ?string
    {
        // Apache sometimes moves the header to REDIRECT_HTTP_AUTHORIZATION (see backend/.htaccess).
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $matches) !== 1) {
            return null;
        }

        return $matches[1];
    }
}

<?php

// Authorization (403): "may your role call this endpoint?"
// One reusable class: the allowed roles are a constructor parameter, so a route is restricted
// with one line, for example ->addMiddleware(new RoleMiddleware([Roles::ADMIN])).
//
// It must run AFTER AuthMiddleware, because it reads the user that AuthMiddleware stored.
// The protected group in index.php adds AuthMiddleware, and group middleware runs before the
// route's own middleware, so a request without a token always gets 401, never 403.

class RoleMiddleware
{
    private array $allowedRoles;

    public function __construct(array $allowedRoles)
    {
        $this->allowedRoles = $allowedRoles;
    }

    public function before($params): void
    {
        $user = Flight::get('user');

        // Strict comparison: a missing role (null) is never in the list, so the default answer is no.
        if (!in_array($user['role'] ?? null, $this->allowedRoles, true)) {
            // Thrown, not Flight::halt(403): the exception goes through ErrorMiddleware,
            // so the answer is JSON and the 403 is written to error.log.
            throw new ForbiddenException('You do not have permission to do this.');
        }
    }
}

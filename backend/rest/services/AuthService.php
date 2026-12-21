<?php

use Firebase\JWT\JWT;

require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../../utils/Logger.php';
require_once __DIR__ . '/../../utils/Roles.php';

// Accounts: register, log in and the logged-in user's own profile (/auth/me).
// Validation, the unique email and the password hash are reused from UserService.

class AuthService
{
    private UserService $userService;
    private UserDao $userDao;

    public function __construct(?UserService $userService = null, ?UserDao $userDao = null)
    {
        // JWT_SECRET and JWT_EXPIRATION live in config.php.
        BaseDao::loadConfig();
        $this->userDao = $userDao ?? new UserDao();
        $this->userService = $userService ?? new UserService($this->userDao);
    }

    // Creates a member account and logs the new user in right away (same answer as login).
    public function register(array $data): array
    {
        // A client must never choose its own role, so "role": "admin" in the body is overwritten.
        $data['role'] = Roles::MEMBER;

        // UserService validates the fields, checks that the email is unique and hashes the password.
        $user = $this->userService->add($data);

        Logger::info("REGISTER user={$user['id']} role={$user['role']}");

        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    public function login(array $data): array
    {
        $email = is_string($data['email'] ?? null) ? mb_strtolower(trim($data['email'])) : '';
        $password = is_string($data['password'] ?? null) ? $data['password'] : '';

        if ($email === '' || $password === '') {
            throw new ValidationException('Email and password are required.');
        }

        // get_by_email() is the only user query that returns the password hash.
        $user = $this->userDao->get_by_email($email);

        // The same message for an unknown email and a wrong password, so nobody can find out
        // which emails have an account. password_verify() compares with the stored bcrypt hash.
        if ($user === null || !password_verify($password, $user['password'])) {
            Logger::error('LOGIN FAILED email=' . mb_substr($email, 0, 254));
            throw new UnauthorizedException('Invalid email or password.');
        }

        Logger::info("LOGIN user={$user['id']} role={$user['role']}");

        // Read the user again without the hash: the hash never leaves the server.
        $user = $this->userService->get_by_id($user['id']);

        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    // GET /auth/me: the user always comes from the token, never from the URL or the body.
    public function get_profile(array $current_user): array
    {
        return $this->userService->get_by_id($current_user['id']);
    }

    // PUT /auth/me: a user changes their own name, password, current weight and city.
    // Email and role are taken from the database, so they cannot be changed here.
    public function update_profile(array $current_user, array $data): array
    {
        $existing = $this->userService->get_by_id($current_user['id']);

        $changes = [
            'name' => $data['name'] ?? null,
            'password' => $data['password'] ?? null,   // empty: the old password stays
            'current_weight' => $data['current_weight'] ?? null,
            'city' => $data['city'] ?? null,
            'email' => $existing['email'],
            'role' => $existing['role'],
        ];

        $user = $this->userService->update($existing['id'], $changes);

        // A new token, so the name inside it is current.
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    // The token is signed with HS256 and JWT_SECRET. The payload is only encoded, not encrypted
    // (anybody can read it on jwt.io), so it never contains the password or the hash.
    private function create_token(array $user): string
    {
        $payload = [
            'user' => [
                'id' => (int) $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $user['role'],
            ],
            'iat' => time(),                                   // issued at
            'exp' => time() + Config::JWT_EXPIRATION(),        // expires
        ];

        return JWT::encode($payload, Config::JWT_SECRET(), 'HS256');
    }
}

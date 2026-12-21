<?php

// OpenAPI documentation for rest/routes/AuthRoutes.php: one operation per route.
// Register and login are public (security: []); /auth/me needs the token.

use OpenApi\Attributes as OA;

class AuthPaths
{
    #[OA\Post(
        path: '/auth/register',
        operationId: 'register',
        summary: 'Create a member account and log in',
        tags: ['Auth'],
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/RegisterInput')),
        responses: [
            new OA\Response(
                response: 201,
                description: 'The new user (role member) and a token, so the user is logged in right away.',
                content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')
            ),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError'),
        ]
    )]
    public function register(): void
    {
    }

    #[OA\Post(
        path: '/auth/login',
        operationId: 'login',
        summary: 'Log in and receive a JWT',
        tags: ['Auth'],
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/LoginInput')),
        responses: [
            new OA\Response(
                response: 200,
                description: 'The user (without the password) and a token valid for 24 hours.',
                content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')
            ),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(
                response: 401,
                description: 'Unknown email or wrong password (the same message for both).',
                content: new OA\JsonContent(ref: '#/components/schemas/Error', example: ['error' => 'Invalid email or password.'])
            ),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError'),
        ]
    )]
    public function login(): void
    {
    }

    #[OA\Get(
        path: '/auth/me',
        operationId: 'getProfile',
        summary: 'The logged-in user\'s own profile',
        tags: ['Auth'],
        responses: [
            new OA\Response(
                response: 200,
                description: 'The user from the token.',
                content: new OA\JsonContent(ref: '#/components/schemas/User')
            ),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError'),
        ]
    )]
    public function getProfile(): void
    {
    }

    #[OA\Put(
        path: '/auth/me',
        operationId: 'updateProfile',
        summary: 'Change own name, password, current weight and city',
        tags: ['Auth'],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/ProfileInput')),
        responses: [
            new OA\Response(
                response: 200,
                description: 'The updated user and a new token (with the new name).',
                content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')
            ),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError'),
        ]
    )]
    public function updateProfile(): void
    {
    }
}

<?php

// The roles of Trackify. They must match the ENUM of the column users.role.
// Always compare with these constants, never with a typed string: a typo such as 'admn'
// in a string fails silently, a wrong constant name is an error you see at once.

class Roles
{
    const ADMIN = 'admin';
    const MEMBER = 'member';

    public static function all(): array
    {
        return [self::ADMIN, self::MEMBER];
    }
}

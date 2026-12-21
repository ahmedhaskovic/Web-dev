<?php

require_once __DIR__ . '/../../utils/exceptions.php';
require_once __DIR__ . '/../../utils/Validator.php';
require_once __DIR__ . '/../../utils/Roles.php';

// Shared CRUD flow for every entity service.
// Services are the only layer that calls DAOs. They check every rule and throw an
// HttpException subclass when a rule is broken; they never return false or error arrays.
//
//   add:    prepare -> set the owner -> validate -> check the owner -> before_save -> DAO add -> read it back
//   update: load it (404) and check the owner (403) -> prepare -> set the owner -> validate -> ... -> DAO update
//   delete: load it (404) and check the owner (403) -> validate_delete -> DAO delete
//
// $current_user is the user from the token (Flight::get('user')), passed in by the route.
// It is null when a service is called without a logged-in user (for example by test.php);
// then no ownership check is made.

abstract class BaseService
{
    protected BaseDao $dao;

    // Used in messages, for example "Exercise not found."
    protected string $entityName;

    // The only fields a client may send. Anything else (id, timestamps, calculated values) is dropped.
    protected array $fields = [];

    public function __construct(BaseDao $dao)
    {
        $this->dao = $dao;
    }

    public function get_all(): array
    {
        return $this->dao->get_all();
    }

    // Loads one row: 404 when it does not exist, then 403 when it belongs to another member.
    public function get_by_id($id, ?array $current_user = null): array
    {
        $id = $this->validate_id($id);

        $row = $this->dao->get_by_id($id);
        if ($row === null) {
            throw new NotFoundException("{$this->entityName} not found.");
        }

        $this->check_owner($row, $current_user);

        return $row;
    }

    public function add(array $data, ?array $current_user = null): array
    {
        $data = $this->prepare($data);
        $data = $this->set_owner($data, $current_user);
        $this->validate($data);
        $this->check_owner($data, $current_user);
        $data = $this->before_save($data);

        $id = $this->dao->add($data);

        return $this->get_by_id($id);
    }

    // PUT is a full replace: every required field must be sent again.
    public function update($id, array $data, ?array $current_user = null): array
    {
        $existing = $this->get_by_id($id, $current_user);
        $id = (int) $existing['id'];

        $data = $this->prepare($data);
        $data = $this->set_owner($data, $current_user);
        $this->validate($data, $id);
        $this->check_owner($data, $current_user);
        $data = $this->before_save($data);

        // The DAO returns 0 when the values did not change; that is not an error.
        $this->dao->update($id, $data);

        return $this->get_by_id($id);
    }

    public function delete($id, ?array $current_user = null): void
    {
        $existing = $this->get_by_id($id, $current_user);
        $this->validate_delete($existing);

        $this->dao->delete((int) $existing['id']);
    }

    // Ownership (403): "is this object yours?" Admins may access everything; a member only
    // their own rows. It needs the row from the database, so it lives in the service, not in a middleware.
    // Without this check a member could change the id in the URL and read another member's data (IDOR).
    protected function check_owner(array $row, ?array $current_user): void
    {
        if ($current_user === null || $current_user['role'] === Roles::ADMIN) {
            return;
        }

        $ownerId = $this->owner_id($row);
        if ($ownerId === null || $ownerId !== (int) $current_user['id']) {
            throw new ForbiddenException('You can only access your own ' . strtolower($this->entityName) . 's.');
        }
    }

    // The id of the user who owns a row. Services whose table has no user_id override it.
    protected function owner_id(array $row): ?int
    {
        return isset($row['user_id']) ? (int) $row['user_id'] : null;
    }

    // The owner comes from the token, never from the request body (no mass assignment):
    // a member always works on their own rows. An admin may choose a user; without one, the admin is the owner.
    protected function set_owner(array $data, ?array $current_user): array
    {
        if ($current_user === null || !in_array('user_id', $this->fields, true)) {
            return $data;
        }

        if ($current_user['role'] !== Roles::ADMIN || $data['user_id'] === null) {
            $data['user_id'] = (string) $current_user['id'];
        }

        return $data;
    }

    // A member sees only their own rows; an admin sees every row. Filtered in SQL by the DAO.
    protected function is_member(?array $current_user): bool
    {
        return $current_user !== null && $current_user['role'] !== Roles::ADMIN;
    }

    // Checks every rule for a new row ($id is null) or an updated row ($id is its id).
    abstract protected function validate(array $data, ?int $id = null): void;

    // Override to block deleting a row, for example while other rows still use it.
    protected function validate_delete(array $row): void
    {
    }

    // Override to calculate server-owned values (such as a password hash) after validation.
    protected function before_save(array $data): array
    {
        return $data;
    }

    // Turns the request data into a clean array that contains exactly the fields in $fields.
    protected function prepare(array $data): array
    {
        $clean = [];
        foreach ($this->fields as $field) {
            $value = $data[$field] ?? null;

            if (is_array($value) || is_object($value)) {
                throw new ValidationException("{$field} must be a single value.");
            }

            if (is_bool($value)) {
                $value = $value ? '1' : '0';
            } elseif (is_int($value) || is_float($value)) {
                $value = (string) $value;
            } elseif (is_string($value)) {
                $value = trim($value);
                if ($value === '') {
                    $value = null;
                }
            }

            $clean[$field] = $value;
        }

        return $clean;
    }

    // A foreign key in the request must point to an existing row; otherwise 400, not a SQL error.
    protected function require_existing(BaseDao $dao, $id, string $field, string $label): array
    {
        Validator::required($id, $field);
        Validator::integer($id, $field, 1);

        $row = $dao->get_by_id((int) $id);
        if ($row === null) {
            throw new ValidationException("The selected {$label} does not exist.");
        }

        return $row;
    }

    protected function validate_id($id): int
    {
        Validator::required($id, 'id');
        Validator::integer($id, 'id', 1);

        return (int) $id;
    }
}

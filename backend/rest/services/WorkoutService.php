<?php

require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/GoalService.php';
require_once __DIR__ . '/../dao/WorkoutDao.php';
require_once __DIR__ . '/../dao/UserDao.php';

class WorkoutService extends BaseService
{
    protected string $entityName = 'Workout';
    protected array $fields = ['user_id', 'date', 'total_calories', 'notes'];

    private UserDao $userDao;
    private GoalService $goalService;

    public function __construct(?WorkoutDao $dao = null, ?UserDao $userDao = null, ?GoalService $goalService = null)
    {
        parent::__construct($dao ?? new WorkoutDao());
        $this->userDao = $userDao ?? new UserDao();
        $this->goalService = $goalService ?? new GoalService();
    }

    // GET /workouts: an admin gets every workout, a member only their own (same URL, different data).
    public function get_all(?array $current_user = null): array
    {
        if ($this->is_member($current_user)) {
            return $this->dao->get_by_user((int) $current_user['id']);
        }

        return parent::get_all();
    }

    public function get_by_user($userId, ?array $current_user = null): array
    {
        $userId = $this->validate_id($userId);
        if ($this->userDao->get_by_id($userId) === null) {
            throw new NotFoundException('User not found.');
        }
        if ($this->is_member($current_user) && $userId !== (int) $current_user['id']) {
            throw new ForbiddenException('You can only access your own workouts.');
        }

        return $this->dao->get_by_user($userId);
    }

    // After every change, the user's goals are recounted (goals.workouts_completed).
    public function add(array $data, ?array $current_user = null): array
    {
        $workout = parent::add($data, $current_user);
        $this->goalService->recalculate_for_user((int) $workout['user_id']);

        return $workout;
    }

    public function update($id, array $data, ?array $current_user = null): array
    {
        $workout = parent::update($id, $data, $current_user);
        $this->goalService->recalculate_for_user((int) $workout['user_id']);

        return $workout;
    }

    // Deleting a workout also deletes its exercise entries (ON DELETE CASCADE in the schema).
    public function delete($id, ?array $current_user = null): void
    {
        $workout = $this->get_by_id($id, $current_user);
        parent::delete($id, $current_user);
        $this->goalService->recalculate_for_user((int) $workout['user_id']);
    }

    protected function prepare(array $data): array
    {
        $clean = parent::prepare($data);

        // Same default as the database column.
        if ($clean['total_calories'] === null) {
            $clean['total_calories'] = '0';
        }

        return $clean;
    }

    protected function validate(array $data, ?int $id = null): void
    {
        $this->require_existing($this->userDao, $data['user_id'], 'user_id', 'user');
        if ($id !== null && (int) $data['user_id'] !== (int) $this->get_by_id($id)['user_id']) {
            throw new ValidationException('A workout cannot be moved to another user.');
        }

        // A workout is logged after it happens, so its date cannot be in the future.
        Validator::required($data['date'], 'date');
        Validator::date($data['date'], 'date');
        Validator::in_past($data['date'], 'date', true);
        if ($data['date'] < '2000-01-01') {
            throw new ValidationException('date cannot be before 2000-01-01.');
        }

        Validator::integer($data['total_calories'], 'total_calories', 0, 10000);

        Validator::length($data['notes'], 'notes', 1000);
        Validator::no_html($data['notes'], 'notes');
    }
}

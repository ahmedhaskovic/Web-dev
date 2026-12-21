// Goal form view: one form for both actions. Without an id it creates (POST goals),
// with an id it edits (PUT goals/{id}). workouts_completed is calculated by the backend.
const GoalFormPage = {
    id: null,

    init: function (params) {
        GoalFormPage.id = params.id || null;
        $('#goal-form-title').text(GoalFormPage.id ? 'Edit goal' : 'Create a fitness goal');

        if (Auth.isAdmin()) {
            GoalFormPage.loadUsers();
        } else if (GoalFormPage.id) {
            GoalFormPage.loadGoal();
        }

        $('#goal-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            GoalFormPage.save(Utils.formData('#goal-form'));
        });
    },

    // Admins choose the owner of the goal (the backend ignores user_id from members).
    loadUsers: function () {
        RestClient.get('users', function (users) {
            const me = Auth.getUser();
            const options = users.map(user =>
                '<option value="' + user.id + '"' + (Number(user.id) === Number(me.id) ? ' selected' : '') + '>' +
                Utils.escape(user.name) + ' (' + Utils.escape(user.email) + ')</option>'
            );
            $('#goal-form-user').html(options.join(''));

            if (GoalFormPage.id) {
                GoalFormPage.loadGoal();
            }
        });
    },

    loadGoal: function () {
        RestClient.get('goals/' + GoalFormPage.id, function (goal) {
            Utils.fillForm('#goal-form', goal);
        });
    },

    save: function (goal) {
        Utils.clearFormError('#goal-form-error');

        const done = function () {
            toastr.success(GoalFormPage.id ? 'Goal saved.' : 'Goal created.');
            loadPage('goals.html');
        };
        // Validation errors from the backend (400) are shown under the form, and the form stays open.
        const failed = function (message) {
            Utils.formError('#goal-form-error', message);
        };

        if (GoalFormPage.id) {
            RestClient.put('goals/' + GoalFormPage.id, goal, done, failed);
        } else {
            RestClient.post('goals', goal, done, failed);
        }
    }
};

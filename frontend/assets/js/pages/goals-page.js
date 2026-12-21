// Goals view: GET goals (a member gets their own, an admin every goal), DELETE goals/{id}.
// Creating and editing happens in the goal form view (goal-form-page.js).
const GoalsPage = {
    init: function () {
        const user = Auth.getUser();

        // To show progress we need the current weight of each goal's owner: an admin reads
        // every user (GET users is admin-only), a member only their own profile.
        const urls = Auth.isAdmin() ? ['goals', 'users'] : ['goals', 'auth/me'];
        RestClient.getAll(urls, function (results) {
            const users = Auth.isAdmin() ? results[1] : [results[1]];
            GoalsPage.render(results[0], users);
        });

        // The buttons are created later by render(), so the click is caught on the container (delegated event).
        $('#goals-list').off('click')
            .on('click', '.btn-edit', function () {
                loadPage('add-goal.html', { id: $(this).data('id') });
            })
            .on('click', '.btn-delete', function () {
                GoalsPage.remove($(this).data('id'));
            });
    },

    render: function (goals, users) {
        if (goals.length === 0) {
            $('#goals-list').html('<div class="col-12 text-center">' + Utils.emptyState('No goals yet. Add your first goal below.') + '</div>');
            return;
        }

        const usersById = {};
        users.forEach(user => { usersById[user.id] = user; });

        const cards = goals.map(function (goal) {
            const owner = usersById[goal.user_id];
            const percent = GoalsPage.progress(goal, owner ? owner.current_weight : null);
            const isOver = goal.target_date < Utils.today();

            return '<div class="col-md-6 mb-3">' +
                '<div class="dashboard-card h-100"><div class="dashboard-card-body">' +
                '<h5 class="dashboard-card-title">' + Utils.escape(goal.start_weight) + ' kg → ' + Utils.escape(goal.target_weight) + ' kg</h5>' +
                '<p class="dashboard-text-muted admin-only">User: ' + Utils.escape(owner ? owner.name : '#' + goal.user_id) + '</p>' +
                '<p class="dashboard-text-muted">Target date: ' + Utils.escape(Utils.formatDate(goal.target_date)) + (isOver ? ' (finished)' : '') + '</p>' +
                '<p class="dashboard-text-muted mb-2">Workouts logged since the goal was set: ' + Utils.escape(goal.workouts_completed) + '</p>' +
                (percent === null ? Utils.emptyState('Set the current weight in the profile to see progress.') : GoalsPage.progressBar(percent)) +
                '<div class="mt-3">' +
                '<button type="button" class="btn btn-sm btn-outline-light btn-edit me-2" data-id="' + goal.id + '">Edit</button>' +
                '<button type="button" class="btn btn-sm btn-outline-danger btn-delete" data-id="' + goal.id + '">Delete</button>' +
                '</div></div></div></div>';
        });

        $('#goals-list').html(cards.join(''));
    },

    remove: function (id) {
        Utils.confirm('Delete this goal?', function () {
            RestClient.delete('goals/' + id, function () {
                toastr.success('Goal deleted.');
                GoalsPage.init();   // load the list again
            });
        });
    },

    // How far the owner has come from the start weight to the target weight, 0–100 %.
    // null when the current weight is unknown. Works for losing and for gaining weight.
    progress: function (goal, currentWeight) {
        if (currentWeight === null || currentWeight === undefined) {
            return null;
        }

        const start = Number(goal.start_weight);
        const target = Number(goal.target_weight);
        const percent = (start - Number(currentWeight)) / (start - target) * 100;

        return Math.round(Math.min(100, Math.max(0, percent)));
    },

    progressBar: function (percent) {
        return '<div class="dashboard-progress">' +
            '<div class="dashboard-progress-bar" role="progressbar" style="width: ' + percent + '%; color: transparent;" ' +
            'aria-valuenow="' + percent + '" aria-valuemin="0" aria-valuemax="100">' + percent + '%</div></div>' +
            '<p class="dashboard-text-muted mt-1">' + percent + '%</p>';
    }
};

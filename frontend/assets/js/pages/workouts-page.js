// Workout log view.
// Workouts: GET workouts (a member gets their own, an admin every workout), POST, PUT, DELETE workouts.
// Exercises inside a workout (modal): GET workouts/{id}/exercises, POST, PUT, DELETE workout-exercises.
const WorkoutsPage = {
    workouts: [],
    usersById: {},
    editId: null,             // the workout in the form (null: a new workout)
    entries: [],
    entryWorkoutId: null,     // the workout whose exercises are open in the modal
    entryEditId: null,        // the exercise entry in the modal form (null: a new entry)

    init: function () {
        WorkoutsPage.resetForm();

        if (Auth.isAdmin()) {
            WorkoutsPage.loadUsers();   // loads the workouts afterwards, so the user names are known
        } else {
            WorkoutsPage.load();
        }
        WorkoutsPage.loadExercises();

        // .off().on(): init() runs on every visit, and a handler must not be bound twice.
        $('#workout-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            WorkoutsPage.save(Utils.formData('#workout-form'));
        });
        $('#workout-form-cancel').off('click').on('click', WorkoutsPage.resetForm);

        // The list buttons are created later by render(), so the click is caught on the list (delegated event).
        $('#workout-list').off('click')
            .on('click', '.btn-edit', function () { WorkoutsPage.startEdit($(this).data('id')); })
            .on('click', '.btn-delete', function () { WorkoutsPage.remove($(this).data('id')); })
            .on('click', '.btn-exercises', function () { WorkoutsPage.openEntries($(this).data('id')); });

        $('#workout-exercise-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            WorkoutsPage.saveEntry(Utils.formData('#workout-exercise-form'));
        });
        $('#workout-exercise-form-cancel').off('click').on('click', WorkoutsPage.resetEntryForm);
        $('#workout-exercise-list').off('click')
            .on('click', '.btn-edit-entry', function () { WorkoutsPage.startEditEntry($(this).data('id')); })
            .on('click', '.btn-delete-entry', function () { WorkoutsPage.removeEntry($(this).data('id')); });
    },

    // ---------- Workouts ----------

    load: function () {
        RestClient.get('workouts', function (workouts) {
            WorkoutsPage.workouts = workouts;
            WorkoutsPage.render(workouts);
        });
    },

    // Admins only: the user select of the form and the owner names in the list.
    loadUsers: function () {
        RestClient.get('users', function (users) {
            const me = Auth.getUser();
            WorkoutsPage.usersById = {};
            users.forEach(user => { WorkoutsPage.usersById[user.id] = user; });

            $('#workout-form-user').html(users.map(user =>
                '<option value="' + user.id + '"' + (Number(user.id) === Number(me.id) ? ' selected' : '') + '>' +
                Utils.escape(user.name) + ' (' + Utils.escape(user.email) + ')</option>'
            ).join(''));

            WorkoutsPage.load();
        });
    },

    render: function (workouts) {
        if (workouts.length === 0) {
            $('#workout-list').html('<li class="list-group-item list-group-item-trackify">No workouts yet. Log your first one above.</li>');
            return;
        }

        const items = workouts.map(function (workout) {
            const owner = WorkoutsPage.usersById[workout.user_id];

            return '<li class="list-group-item list-group-item-trackify d-flex flex-wrap justify-content-between align-items-center gap-2">' +
                '<div>' +
                '<strong>' + Utils.escape(Utils.formatDate(workout.date)) + '</strong> – ' + Utils.escape(workout.notes || 'No notes') +
                ' (' + Utils.escape(workout.total_calories) + ' kcal)' +
                (owner ? '<span class="admin-only dashboard-text-muted"> · ' + Utils.escape(owner.name) + '</span>' : '') +
                '</div>' +
                '<div>' +
                '<button type="button" class="btn btn-sm btn-outline-info btn-exercises me-1" data-id="' + workout.id + '">Exercises</button>' +
                '<button type="button" class="btn btn-sm btn-outline-light btn-edit me-1" data-id="' + workout.id + '">Edit</button>' +
                '<button type="button" class="btn btn-sm btn-outline-danger btn-delete" data-id="' + workout.id + '">Delete</button>' +
                '</div></li>';
        });

        $('#workout-list').html(items.join(''));
    },

    save: function (workout) {
        Utils.clearFormError('#workout-form-error');

        const done = function () {
            toastr.success(WorkoutsPage.editId ? 'Workout saved.' : 'Workout logged.');
            WorkoutsPage.resetForm();
            WorkoutsPage.load();   // load the list again after every change
        };
        const failed = function (message) {
            Utils.formError('#workout-form-error', message);
        };

        if (WorkoutsPage.editId) {
            RestClient.put('workouts/' + WorkoutsPage.editId, workout, done, failed);
        } else {
            RestClient.post('workouts', workout, done, failed);
        }
    },

    startEdit: function (id) {
        const workout = WorkoutsPage.workouts.find(item => Number(item.id) === Number(id));
        if (!workout) {
            return;
        }

        WorkoutsPage.editId = workout.id;
        Utils.fillForm('#workout-form', workout);
        $('#workout-form-title').text('Edit workout from ' + Utils.formatDate(workout.date));
        $('#workout-form-submit').text('Save changes');
        $('#workout-form-cancel').removeClass('d-none');
        document.getElementById('workout-form').scrollIntoView({ behavior: 'smooth' });
    },

    resetForm: function () {
        WorkoutsPage.editId = null;
        const form = document.getElementById('workout-form');
        if (form) {
            form.reset();
        }
        $('#workout-form-date').val(Utils.today());
        $('#workout-form-user').val(String(Auth.getUser().id));
        $('#workout-form-title').text('Log a Workout');
        $('#workout-form-submit').text('Log Workout');
        $('#workout-form-cancel').addClass('d-none');
        Utils.clearFormError('#workout-form-error');
    },

    remove: function (id) {
        Utils.confirm('Delete this workout and all its exercises?', function () {
            RestClient.delete('workouts/' + id, function () {
                toastr.success('Workout deleted.');
                if (Number(WorkoutsPage.editId) === Number(id)) {
                    WorkoutsPage.resetForm();
                }
                WorkoutsPage.load();
            });
        });
    },

    // ---------- Exercises inside one workout (modal) ----------

    loadExercises: function () {
        RestClient.get('exercises', function (exercises) {
            $('#workout-exercise-form-exercise').html(exercises.map(exercise =>
                '<option value="' + exercise.id + '">' + Utils.escape(exercise.name) + ' (' + Utils.escape(exercise.muscle_group) + ')</option>'
            ).join(''));
        });
    },

    openEntries: function (workoutId) {
        const workout = WorkoutsPage.workouts.find(item => Number(item.id) === Number(workoutId));
        WorkoutsPage.entryWorkoutId = workoutId;
        $('#workout-exercises-title').text('Exercises in the workout from ' + Utils.formatDate(workout ? workout.date : ''));
        WorkoutsPage.resetEntryForm();
        WorkoutsPage.loadEntries();
        Utils.showModal('#workout-exercises-modal');
    },

    loadEntries: function () {
        RestClient.get('workouts/' + WorkoutsPage.entryWorkoutId + '/exercises', function (entries) {
            WorkoutsPage.entries = entries;
            WorkoutsPage.renderEntries(entries);
        });
    },

    renderEntries: function (entries) {
        if (entries.length === 0) {
            $('#workout-exercise-list').html('<li class="list-group-item list-group-item-trackify">No exercises in this workout yet.</li>');
            return;
        }

        $('#workout-exercise-list').html(entries.map(entry =>
            '<li class="list-group-item list-group-item-trackify d-flex flex-wrap justify-content-between align-items-center gap-2">' +
            '<div><strong>' + Utils.escape(entry.exercise_name) + '</strong> (' + Utils.escape(entry.muscle_group) + '): ' +
            Utils.escape(entry.duration) + ' min, ' + Utils.escape(entry.sets) + ' × ' + Utils.escape(entry.reps) +
            (Number(entry.weight) > 0 ? ', ' + Utils.escape(entry.weight) + ' kg' : '') + '</div>' +
            '<div>' +
            '<button type="button" class="btn btn-sm btn-outline-light btn-edit-entry me-1" data-id="' + entry.id + '">Edit</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger btn-delete-entry" data-id="' + entry.id + '">Remove</button>' +
            '</div></li>'
        ).join(''));
    },

    saveEntry: function (entry) {
        Utils.clearFormError('#workout-exercise-form-error');
        entry.workout_id = WorkoutsPage.entryWorkoutId;

        const done = function () {
            toastr.success(WorkoutsPage.entryEditId ? 'Exercise saved.' : 'Exercise added.');
            WorkoutsPage.resetEntryForm();
            WorkoutsPage.loadEntries();
        };
        const failed = function (message) {
            Utils.formError('#workout-exercise-form-error', message);
        };

        if (WorkoutsPage.entryEditId) {
            RestClient.put('workout-exercises/' + WorkoutsPage.entryEditId, entry, done, failed);
        } else {
            RestClient.post('workout-exercises', entry, done, failed);
        }
    },

    startEditEntry: function (id) {
        const entry = WorkoutsPage.entries.find(item => Number(item.id) === Number(id));
        if (!entry) {
            return;
        }

        WorkoutsPage.entryEditId = entry.id;
        Utils.fillForm('#workout-exercise-form', entry);
        $('#workout-exercise-form-title').text('Edit ' + entry.exercise_name);
        $('#workout-exercise-form-submit').text('Save exercise');
        $('#workout-exercise-form-cancel').removeClass('d-none');
    },

    resetEntryForm: function () {
        WorkoutsPage.entryEditId = null;
        const form = document.getElementById('workout-exercise-form');
        if (form) {
            form.reset();
        }
        $('#workout-exercise-form-title').text('Add an exercise');
        $('#workout-exercise-form-submit').text('Add exercise');
        $('#workout-exercise-form-cancel').addClass('d-none');
        Utils.clearFormError('#workout-exercise-form-error');
    },

    // Inside the modal a second dialog would sit on top of the first one, so the
    // browser's own confirm() is used here.
    removeEntry: function (id) {
        if (!window.confirm('Remove this exercise from the workout?')) {
            return;
        }

        RestClient.delete('workout-exercises/' + id, function () {
            toastr.success('Exercise removed.');
            WorkoutsPage.resetEntryForm();
            WorkoutsPage.loadEntries();
        });
    }
};

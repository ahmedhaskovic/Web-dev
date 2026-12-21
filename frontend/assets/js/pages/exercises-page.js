// Exercise library view. Every logged-in user reads it (GET exercises);
// only admins see the Add, Edit and Delete buttons (POST, PUT, DELETE exercises are admin-only in the backend).
const ExercisesPage = {
    exercises: [],
    editId: null,

    init: function () {
        ExercisesPage.load();

        $('#exercise-add').off('click').on('click', function () {
            ExercisesPage.openForm(null);
        });
        $('#exercise-list').off('click')
            .on('click', '.btn-edit', function () { ExercisesPage.openForm($(this).data('id')); })
            .on('click', '.btn-delete', function () { ExercisesPage.remove($(this).data('id')); });
        $('#exercise-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            ExercisesPage.save(Utils.formData('#exercise-form'));
        });
    },

    load: function () {
        RestClient.get('exercises', function (exercises) {
            ExercisesPage.exercises = exercises;
            ExercisesPage.render(exercises);
        });
    },

    render: function (exercises) {
        if (exercises.length === 0) {
            $('#exercise-list').html('<div class="col-12 text-center">' + Utils.emptyState('The exercise library is empty.') + '</div>');
            return;
        }

        $('#exercise-list').html(exercises.map(exercise =>
            '<div class="col-md-6 col-xl-4">' +
            '<article class="dashboard-card h-100"><div class="dashboard-card-body">' +
            '<h2 class="dashboard-card-title">' + Utils.escape(exercise.name) + '</h2>' +
            '<p>' + Utils.escape(exercise.description || 'No description.') + '</p>' +
            '<span class="badge text-bg-secondary">' + Utils.escape(exercise.muscle_group) + '</span>' +
            // Hiding the buttons for members is only convenience; the backend checks the role (403).
            '<div class="admin-only mt-3">' +
            '<button type="button" class="btn btn-sm btn-outline-light btn-edit me-2" data-id="' + exercise.id + '">Edit</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger btn-delete" data-id="' + exercise.id + '">Delete</button>' +
            '</div></div></article></div>'
        ).join(''));
    },

    // id null: an empty form for a new exercise; otherwise the form is filled with that exercise.
    openForm: function (id) {
        ExercisesPage.editId = id;
        document.getElementById('exercise-form').reset();
        Utils.clearFormError('#exercise-form-error');

        const exercise = ExercisesPage.exercises.find(item => Number(item.id) === Number(id));
        if (exercise) {
            Utils.fillForm('#exercise-form', exercise);
        }
        $('#exercise-modal-title').text(exercise ? 'Edit exercise' : 'Add exercise');
        Utils.showModal('#exercise-modal');
    },

    save: function (exercise) {
        Utils.clearFormError('#exercise-form-error');

        const done = function () {
            Utils.hideModal('#exercise-modal');
            toastr.success(ExercisesPage.editId ? 'Exercise saved.' : 'Exercise added.');
            ExercisesPage.load();
        };
        // A broken rule (400, for example a duplicate name) keeps the modal open with the backend's message.
        const failed = function (message) {
            Utils.formError('#exercise-form-error', message);
        };

        if (ExercisesPage.editId) {
            RestClient.put('exercises/' + ExercisesPage.editId, exercise, done, failed);
        } else {
            RestClient.post('exercises', exercise, done, failed);
        }
    },

    remove: function (id) {
        Utils.confirm('Delete this exercise from the library?', function () {
            RestClient.delete('exercises/' + id, function () {
                toastr.success('Exercise deleted.');
                ExercisesPage.load();
            });
        });
    }
};

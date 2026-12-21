// Users view (admin panel): GET, POST, PUT, DELETE users. All these routes are admin-only in the
// backend (RoleMiddleware); app.js also keeps members away from this view.
const UsersPage = {
    users: [],
    editId: null,

    init: function () {
        UsersPage.load();

        $('#user-add').off('click').on('click', function () {
            UsersPage.openForm(null);
        });
        $('#user-list').off('click')
            .on('click', '.btn-edit', function () { UsersPage.openForm($(this).data('id')); })
            .on('click', '.btn-delete', function () { UsersPage.remove($(this).data('id')); });
        $('#user-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            UsersPage.save(Utils.formData('#user-form'));
        });
    },

    load: function () {
        RestClient.get('users', function (users) {
            UsersPage.users = users;
            UsersPage.render(users);
        });
    },

    render: function (users) {
        const me = Auth.getUser();

        $('#user-list').html(users.map(user =>
            '<tr>' +
            '<td>' + Utils.escape(user.name) + '</td>' +
            '<td>' + Utils.escape(user.email) + '</td>' +
            '<td>' + (user.role === Constants.ADMIN_ROLE ? '<span class="badge bg-danger">Admin</span>' : '<span class="badge bg-secondary">Member</span>') + '</td>' +
            '<td>' + Utils.escape(user.current_weight ? user.current_weight + ' kg' : '–') + '</td>' +
            '<td>' + Utils.escape(user.city || '–') + '</td>' +
            '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-sm btn-outline-light btn-edit me-1" data-id="' + user.id + '">Edit</button>' +
            // An admin cannot delete their own account (the backend refuses it too).
            (Number(user.id) === Number(me.id) ? '' :
                '<button type="button" class="btn btn-sm btn-outline-danger btn-delete" data-id="' + user.id + '">Delete</button>') +
            '</td></tr>'
        ).join(''));
    },

    openForm: function (id) {
        UsersPage.editId = id;
        document.getElementById('user-form').reset();
        Utils.clearFormError('#user-form-error');

        const user = UsersPage.users.find(item => Number(item.id) === Number(id));
        if (user) {
            Utils.fillForm('#user-form', user);
        }

        // A new user needs a password; when editing, an empty password keeps the old one.
        $('#user-form-password').prop('required', !user);
        $('#user-form-password-label').text(user ? 'New password (leave empty to keep the current one)' : 'Password');
        $('#user-modal-title').text(user ? 'Edit user' : 'Add user');
        Utils.showModal('#user-modal');
    },

    save: function (user) {
        Utils.clearFormError('#user-form-error');

        const done = function () {
            Utils.hideModal('#user-modal');
            toastr.success(UsersPage.editId ? 'User saved.' : 'User added.');
            UsersPage.load();
        };
        const failed = function (message) {
            Utils.formError('#user-form-error', message);
        };

        if (UsersPage.editId) {
            RestClient.put('users/' + UsersPage.editId, user, done, failed);
        } else {
            RestClient.post('users', user, done, failed);
        }
    },

    remove: function (id) {
        Utils.confirm('Delete this user? Users who still have workouts or goals cannot be deleted.', function () {
            RestClient.delete('users/' + id, function () {
                toastr.success('User deleted.');
                UsersPage.load();
            });
        });
    }
};

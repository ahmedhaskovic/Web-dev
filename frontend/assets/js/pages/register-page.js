// Register view: POST auth/register. The answer is the same as for login (user + token),
// so the new member is logged in right away. The backend always gives the role "member".
const RegisterPage = {
    init: function () {
        $('#register-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            RegisterPage.register(Utils.formData('#register-form'));
        });
    },

    register: function (account) {
        Utils.clearFormError('#register-error');

        RestClient.post('auth/register', account, function (response) {
            Auth.saveToken(response.token);
            toastr.success('Your account has been created.');
            loadPage('dashboard.html');
        }, function (message) {
            // For example "A user with this email already exists." from the backend.
            Utils.formError('#register-error', message);
        });
    }
};

// Login view: POST auth/login, keep the token, open the dashboard.
const LoginPage = {
    init: function () {
        // .off() first, so a second visit does not bind the handler twice.
        $('#login-form').off('submit').on('submit', function (event) {
            event.preventDefault();   // no page reload, otherwise the password would land in the URL
            LoginPage.login(Utils.formData('#login-form'));
        });
    },

    login: function (credentials) {
        Utils.clearFormError('#login-error');

        RestClient.post('auth/login', credentials, function (response) {
            Auth.saveToken(response.token);
            toastr.success('Welcome back, ' + response.user.name + '!');
            loadPage('dashboard.html');
        }, function (message) {
            // "Invalid email or password." comes from the backend.
            Utils.formError('#login-error', message);
        });
    }
};

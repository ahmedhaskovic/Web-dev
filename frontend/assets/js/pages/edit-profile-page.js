// Edit profile view: PUT auth/me. The backend takes the user from the token, so nobody can
// change another account here, and it ignores any email or role in the body.
const EditProfilePage = {
    init: function () {
        RestClient.get('auth/me', function (me) {
            Utils.fillForm('#edit-profile-form', {
                name: me.name,
                email: me.email,
                current_weight: me.current_weight,
                city: me.city
            });
        });

        $('#edit-profile-form').off('submit').on('submit', function (event) {
            event.preventDefault();
            EditProfilePage.save(Utils.formData('#edit-profile-form'));
        });
    },

    save: function (profile) {
        Utils.clearFormError('#edit-profile-error');

        RestClient.put('auth/me', profile, function (response) {
            // The answer has a new token with the new name inside; the navbar reads it.
            Auth.saveToken(response.token);
            toastr.success('Your profile has been saved.');
            loadPage('profile.html');
        }, function (message) {
            Utils.formError('#edit-profile-error', message);
        });
    }
};

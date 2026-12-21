// Profile view: the logged-in user's own account (GET auth/me) and their number of workouts.
const ProfilePage = {
    init: function () {
        const user = Auth.getUser();

        RestClient.getAll(['auth/me', 'users/' + user.id + '/workouts'], function (results) {
            ProfilePage.render(results[0], results[1]);
        });
    },

    // .text() puts values in as plain text, so no HTML from the API can run here.
    render: function (me, workouts) {
        $('#profile-name').text(me.name);
        $('#profile-email').text(me.email);
        $('#profile-role').text(me.role === Constants.ADMIN_ROLE ? 'Admin' : 'Member');
        $('#profile-city').text(me.city || 'Not set');
        $('#profile-created').text(Utils.formatDate(me.created_at));
        $('#profile-weight').text(me.current_weight ? me.current_weight + ' kg' : 'Not set');
        $('#profile-workouts').text(workouts.length);
    }
};

// Dashboard view: a personal overview built from the logged-in user's own data.
// GET auth/me, GET users/{id}/workouts, GET users/{id}/goals, GET users/{id}/weather
// and, for admins only, GET users, GET workouts and GET goals for the admin overview.
const DashboardPage = {
    chart: null,

    init: function () {
        const user = Auth.getUser();
        $('#dashboard-name').text(user.name);

        // The data is used only inside the callback: it arrives later than the next line runs.
        RestClient.getAll(['auth/me', 'users/' + user.id + '/workouts', 'users/' + user.id + '/goals'], function (results) {
            const me = results[0];
            const workouts = results[1];
            const goals = results[2];

            DashboardPage.renderStats(workouts);
            DashboardPage.renderChart(workouts);
            DashboardPage.renderGoal(goals, me);
        });

        DashboardPage.loadWeather(user.id);

        if (Auth.isAdmin()) {
            DashboardPage.loadAdminOverview();
        }
    },

    renderStats: function (workouts) {
        const today = Utils.today();
        const thisMonth = today.substring(0, 7);   // "2026-12"
        const weekStart = DashboardPage.daysAgo(6);

        const monthWorkouts = workouts.filter(workout => workout.date.startsWith(thisMonth));
        const weekWorkouts = workouts.filter(workout => workout.date >= weekStart && workout.date <= today);
        const todayWorkouts = workouts.filter(workout => workout.date === today);
        const activeDays = new Set(monthWorkouts.map(workout => workout.date)).size;

        $('#stat-workouts-month').text(monthWorkouts.length);
        $('#stat-calories-week').text(DashboardPage.sumCalories(weekWorkouts) + ' kcal');
        $('#stat-active-days').text(activeDays);
        $('#stat-today-workouts').text(todayWorkouts.length);
        $('#stat-today-calories').text(DashboardPage.sumCalories(todayWorkouts) + ' kcal');
    },

    // Bar chart: calories burned on each of the last 7 days.
    renderChart: function (workouts) {
        const canvas = document.getElementById('weeklyProgressChart');
        if (!canvas || typeof Chart === 'undefined') {
            return;
        }

        const labels = [];
        const calories = [];
        for (let offset = 6; offset >= 0; offset--) {
            const day = DashboardPage.daysAgo(offset);
            labels.push(new Date(day + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' }));
            calories.push(DashboardPage.sumCalories(workouts.filter(workout => workout.date === day)));
        }

        if (DashboardPage.chart) {
            DashboardPage.chart.destroy();
        }

        DashboardPage.chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Calories Burned',
                    data: calories,
                    backgroundColor: 'rgba(89, 201, 165, 0.5)',
                    borderColor: 'rgba(89, 201, 165, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    },

    // The goal with the closest target date that is not over yet.
    renderGoal: function (goals, me) {
        const today = Utils.today();
        const goal = goals.find(item => item.target_date >= today);

        if (!goal) {
            $('#goal-progress').html(
                Utils.emptyState('You have no active goal yet.') +
                '<a href="#add-goal" data-page="add-goal.html" class="btn btn-custom-primary btn-sm mt-2">Set a goal</a>'
            );
            return;
        }

        const percent = GoalsPage.progress(goal, me.current_weight);
        let html = '<p class="mb-1">Target <strong>' + Utils.escape(goal.target_weight) + ' kg</strong> by ' +
            Utils.escape(Utils.formatDate(goal.target_date)) + ' (start: ' + Utils.escape(goal.start_weight) + ' kg)</p>';

        if (percent === null) {
            html += Utils.emptyState('Add your current weight in your profile to see your progress.');
        } else {
            html += GoalsPage.progressBar(percent) +
                '<p class="dashboard-text-muted mt-2">You are ' + percent + '% of the way to your goal.</p>';
        }
        html += '<p class="dashboard-text-muted">' + Utils.escape(goal.workouts_completed) + ' workout(s) logged since you set it.</p>';

        $('#goal-progress').html(html);
    },

    // External API feature. Its own error callback shows the backend's message in the card
    // (no city set: 400, Open-Meteo down: 503) and the rest of the dashboard keeps working.
    loadWeather: function (userId) {
        RestClient.get('users/' + userId + '/weather?days=3', DashboardPage.renderWeather, function (message) {
            $('#weather-location').text('');
            $('#weather-forecast').html(
                '<div class="alert alert-secondary mb-0" role="status">' + Utils.escape(message) +
                ' <a href="#edit-profile" data-page="edit-profile.html" class="alert-link">Update your profile</a></div>'
            );
        });
    },

    renderWeather: function (forecast) {
        $('#weather-location').text(
            forecast.location.name + ', ' + forecast.location.country + ' · data from ' + forecast.source
        );

        const cards = forecast.days.map(function (day) {
            const badge = day.outdoor_ok
                ? '<span class="badge bg-success">Good for outdoors</span>'
                : '<span class="badge bg-warning text-dark">Better indoors</span>';

            return '<div class="col-md-4 mb-2">' +
                '<div class="weather-day">' +
                '<p class="fw-bold mb-1">' + Utils.escape(Utils.formatDate(day.date)) + ' – ' + Utils.escape(day.description) + '</p>' +
                '<p class="mb-1">' + Utils.escape(day.temperature_min) + ' to ' + Utils.escape(day.temperature_max) + ' °C · rain ' +
                Utils.escape(day.precipitation_probability) + '% · wind ' + Utils.escape(day.wind_speed_max) + ' km/h</p>' +
                badge +
                '<p class="dashboard-text-muted mt-2">' + Utils.escape(day.advice) + '</p>' +
                '</div></div>';
        });

        $('#weather-forecast').html('<div class="row">' + cards.join('') + '</div>');
    },

    loadAdminOverview: function () {
        RestClient.getAll(['users', 'workouts', 'goals'], function (results) {
            $('#admin-users-count').text(results[0].length);
            $('#admin-workouts-count').text(results[1].length);
            $('#admin-goals-count').text(results[2].length);
        });
    },

    sumCalories: function (workouts) {
        return workouts.reduce((sum, workout) => sum + Number(workout.total_calories), 0);
    },

    // The date "offset" days before today, as YYYY-MM-DD.
    daysAgo: function (offset) {
        const date = new Date();
        date.setDate(date.getDate() - offset);
        return Utils.isoDate(date);
    }
};

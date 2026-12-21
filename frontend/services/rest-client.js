// The ONLY place in the frontend that talks to the backend ($.ajax).
// Pages only say what they want, for example RestClient.post('workouts', workout, done, failed).
// The base URL, the JSON conversion, the token header and the error handling are written once here.
const RestClient = {
    request: function (method, url, data, onSuccess, onError) {
        $.ajax({
            url: Constants.API_BASE_URL + url,
            type: method,
            contentType: 'application/json',               // the body is JSON ...
            dataType: 'json',                              // ... and so is the answer
            data: data ? JSON.stringify(data) : undefined, // without stringify jQuery would send name=...&email=...
            beforeSend: function (xhr) {
                // The JWT goes with every request: "Authorization: Bearer <token>".
                const token = Auth.getToken();
                if (token) {
                    xhr.setRequestHeader('Authorization', 'Bearer ' + token);
                }
            },
            success: function (response) {
                if (onSuccess) {
                    onSuccess(response);
                }
            },
            error: function (xhr) {
                RestClient.handleError(xhr, url, onError);
            }
        });
    },

    get: function (url, onSuccess, onError) {
        RestClient.request('GET', url, null, onSuccess, onError);
    },

    post: function (url, data, onSuccess, onError) {
        RestClient.request('POST', url, data, onSuccess, onError);
    },

    put: function (url, data, onSuccess, onError) {
        RestClient.request('PUT', url, data, onSuccess, onError);
    },

    delete: function (url, onSuccess, onError) {
        RestClient.request('DELETE', url, null, onSuccess, onError);
    },

    // Sends several GET requests and calls onSuccess once with all answers, in the same order.
    getAll: function (urls, onSuccess, onError) {
        const results = [];
        let received = 0;
        let failed = false;

        urls.forEach(function (url, index) {
            RestClient.get(url, function (data) {
                results[index] = data;
                received++;
                if (received === urls.length && !failed) {
                    onSuccess(results);
                }
            }, function (message) {
                if (!failed) {
                    failed = true;
                    onError ? onError(message) : toastr.error(message);
                }
            });
        });
    },

    // One reaction per status code, for every request of the application.
    handleError: function (xhr, url, onError) {
        const message = (xhr.responseJSON && xhr.responseJSON.error) || 'Something went wrong. Please try again.';

        // 401 means "who are you?": no token, a broken token or an expired one. The token is useless,
        // so it is removed and the login page opens. On the login form itself 401 only means a wrong password.
        if (xhr.status === 401 && url !== 'auth/login') {
            Auth.clear();
            toastr.warning('Your session has expired. Please log in again.');
            loadPage('login.html');
            return;
        }

        // 403 means "you are logged in, but not allowed". The backend is the guard; hiding a button is only convenience.
        if (xhr.status === 403) {
            toastr.error('You do not have permission to do this.');
            return;
        }

        // Status 0: no answer at all (backend stopped, wrong URL or another origin).
        if (xhr.status === 0) {
            toastr.error('Cannot reach the server. Is the backend running?');
            return;
        }

        // Everything else (400, 404, 503, 500): the backend's own message.
        if (onError) {
            onError(message);
        } else {
            toastr.error(message);
        }
    }
};

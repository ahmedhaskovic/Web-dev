// Keeps the JWT in localStorage and reads the logged-in user from it.
// Reading is not verifying: anybody can change the payload in DevTools, but then the signature
// no longer matches and the backend answers 401. The frontend uses the role only to decide what to show.
const Auth = {
    saveToken: function (token) {
        localStorage.setItem(Constants.TOKEN_KEY, token);
    },

    getToken: function () {
        return localStorage.getItem(Constants.TOKEN_KEY);
    },

    clear: function () {
        localStorage.removeItem(Constants.TOKEN_KEY);
    },

    // The payload is the middle part of header.payload.signature, Base64Url-encoded JSON.
    getUser: function () {
        const token = Auth.getToken();
        if (!token) {
            return null;
        }

        try {
            const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            // TextDecoder keeps non-ASCII letters in names (č, ć, š) correct.
            const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), c => c.charCodeAt(0))));

            // An expired token counts as logged out.
            if (payload.exp * 1000 < Date.now()) {
                Auth.clear();
                return null;
            }

            return payload.user;
        } catch (error) {
            // A broken token is useless: remove it.
            Auth.clear();
            return null;
        }
    },

    isLoggedIn: function () {
        return Auth.getUser() !== null;
    },

    hasRole: function (role) {
        const user = Auth.getUser();
        return user !== null && user.role === role;
    },

    isAdmin: function () {
        return Auth.hasRole(Constants.ADMIN_ROLE);
    },

    logout: function () {
        Auth.clear();
    }
};

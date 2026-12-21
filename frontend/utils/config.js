// Settings shared by every script of the frontend.
const Constants = {
    // The backend folder lives next to the frontend folder, so the API URL is computed from the
    // address of the page: http://localhost/trackify/frontend/ -> http://localhost/trackify/backend/
    // It works on XAMPP and after deployment without editing. Never write http://localhost/... in a page script.
    API_BASE_URL: window.location.origin + window.location.pathname.replace(/frontend\/.*$/, 'backend/'),
    ADMIN_ROLE: 'admin',
    MEMBER_ROLE: 'member',
    TOKEN_KEY: 'trackify_token'
};

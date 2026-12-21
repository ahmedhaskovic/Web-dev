// The SPA router: loads one view (an HTML fragment from views/) into #app without reloading the page,
// then calls the init() of that view's page script, which loads its data from the API.

// view file -> page object (assets/js/pages/*-page.js) and the browser tab title
const PAGES = {
    'login.html': { page: LoginPage, title: 'Login' },
    'register.html': { page: RegisterPage, title: 'Register' },
    'dashboard.html': { page: DashboardPage, title: 'Dashboard' },
    'profile.html': { page: ProfilePage, title: 'Profile' },
    'edit-profile.html': { page: EditProfilePage, title: 'Edit Profile' },
    'goals.html': { page: GoalsPage, title: 'Goals' },
    'add-goal.html': { page: GoalFormPage, title: 'Goal' },
    'workout-log.html': { page: WorkoutsPage, title: 'Workout Log' },
    'exercises.html': { page: ExercisesPage, title: 'Exercise Library' },
    'users.html': { page: UsersPage, title: 'Users' }
};

// Views a guest (not logged in) may open, and views only an admin may open.
const PUBLIC_PAGES = ['login.html', 'register.html'];
const ADMIN_PAGES = ['users.html'];

toastr.options = { positionClass: 'toast-top-right', timeOut: 3000 };

// params: optional values for the page, for example {id: 4} to edit goal 4.
async function loadPage(page, params) {
    const app = document.getElementById('app');

    // Guard: a guest is sent to the login page, a member is kept out of admin views.
    // This is convenience only: the backend answers 401/403 to every request anyway.
    if (!PUBLIC_PAGES.includes(page) && !Auth.isLoggedIn()) {
        page = 'login.html';
    }
    if (ADMIN_PAGES.includes(page) && !Auth.isAdmin()) {
        toastr.error('You do not have permission to do this.');
        page = 'dashboard.html';
    }

    closeOpenModals();
    updateRoleClass();

    try {
        const response = await fetch(`views/${encodeURIComponent(page)}`);
        if (!response.ok) {
            throw new Error(`Could not load ${page} (${response.status}).`);
        }

        app.innerHTML = await response.text();
        document.title = `Trackify - ${PAGES[page].title}`;

        if (!PUBLIC_PAGES.includes(page)) {
            await loadNavbar();
            setActiveLink(page);
        }

        // The page script loads its data from the API.
        PAGES[page].page.init(params || {});
    } catch (error) {
        console.error('Error loading page:', error);
        app.innerHTML = '<div class="alert alert-danger m-4" role="alert">This page could not be loaded. Please try again.</div>';
    }
}

async function loadNavbar() {
    const response = await fetch('views/nav.html');
    if (!response.ok) {
        throw new Error(`Could not load navigation (${response.status}).`);
    }

    document.getElementById('app').insertAdjacentHTML('afterbegin', await response.text());

    // The name and role come from the token.
    const user = Auth.getUser();
    $('#nav-user').text(user.name + ' (' + user.role + ')');
}

function setActiveLink(page) {
    document.querySelectorAll('.navbar-custom [data-page]').forEach(link => {
        link.classList.toggle('active', link.dataset.page === page);
    });
}

// Puts role-admin or role-member on <body>. CSS hides .admin-only elements for members.
function updateRoleClass() {
    const user = Auth.getUser();
    document.body.classList.toggle('role-admin', user !== null && user.role === Constants.ADMIN_ROLE);
    document.body.classList.toggle('role-member', user !== null && user.role === Constants.MEMBER_ROLE);
}

// A modal that is open when the view changes would leave its dark backdrop behind.
function closeOpenModals() {
    document.querySelectorAll('.modal.show').forEach(modal => bootstrap.Modal.getOrCreateInstance(modal).hide());
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.remove());
    document.body.classList.remove('modal-open');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('padding-right');
}

// Every element with data-page opens that view (navigation without a page reload).
document.addEventListener('click', event => {
    const logoutLink = event.target.closest('[data-logout]');
    if (logoutLink) {
        event.preventDefault();
        Auth.logout();
        toastr.info('You have been logged out.');
        loadPage('login.html');
        return;
    }

    const pageLink = event.target.closest('[data-page]');
    if (pageLink) {
        event.preventDefault();
        loadPage(pageLink.dataset.page);
    }
});

// Start: a logged-in user (valid token in localStorage) goes straight to the dashboard.
loadPage(Auth.isLoggedIn() ? 'dashboard.html' : 'login.html');

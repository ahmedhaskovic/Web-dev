// Small helpers shared by the page scripts.
const Utils = {
    // EVERY value from the API goes through escape() before it is put into HTML. Otherwise a
    // name such as <img src=x onerror=alert(1)> would run as code in the browser (XSS).
    escape: function (value) {
        if (value === null || value === undefined) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    // Reads every input of a form that has a name attribute into an object: {name: value}.
    formData: function (formSelector) {
        const data = {};
        $(formSelector).serializeArray().forEach(function (field) {
            data[field.name] = field.value;
        });
        return data;
    },

    // Puts the values of an object into the inputs with the same name.
    fillForm: function (formSelector, data) {
        const form = $(formSelector);
        Object.keys(data).forEach(function (key) {
            form.find('[name="' + key + '"]').val(data[key] === null ? '' : data[key]);
        });
    },

    // 2026-12-21 -> 21.12.2026
    formatDate: function (isoDate) {
        if (!isoDate) {
            return '';
        }
        const parts = String(isoDate).substring(0, 10).split('-');
        return parts[2] + '.' + parts[1] + '.' + parts[0];
    },

    // Today in the format the API uses (YYYY-MM-DD), in local time.
    today: function () {
        return Utils.isoDate(new Date());
    },

    isoDate: function (date) {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return date.getFullYear() + '-' + month + '-' + day;
    },

    emptyState: function (text) {
        return '<p class="dashboard-text-muted mb-0">' + Utils.escape(text) + '</p>';
    },

    showModal: function (selector) {
        bootstrap.Modal.getOrCreateInstance(document.querySelector(selector)).show();
    },

    hideModal: function (selector) {
        const element = document.querySelector(selector);
        if (element) {
            bootstrap.Modal.getOrCreateInstance(element).hide();
        }
    },

    // One shared confirmation dialog (in index.html) for every delete button.
    confirm: function (message, onYes) {
        $('#confirm-modal-text').text(message);
        $('#confirm-modal-yes').off('click').on('click', function () {
            Utils.hideModal('#confirm-modal');
            onYes();
        });
        Utils.showModal('#confirm-modal');
    },

    // Shows the backend's message under a form (and keeps the form open).
    formError: function (selector, message) {
        $(selector).text(message).removeClass('d-none');
    },

    clearFormError: function (selector) {
        $(selector).text('').addClass('d-none');
    }
};

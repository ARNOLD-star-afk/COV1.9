// CSRF token utility for Django
function getCsrfToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrftoken') {
            return value;
        }
    }
    // Fallback: try to get from meta tag
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') : '';
}

// Add CSRF token to fetch requests
function csrfFetch(url, options = {}) {
    const token = getCsrfToken();
    const headers = {
        'X-CSRFToken': token,
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    return fetch(url, {
        ...options,
        headers
    });
}

// Make it globally available
window.csrfFetch = csrfFetch;
window.getCsrfToken = getCsrfToken;
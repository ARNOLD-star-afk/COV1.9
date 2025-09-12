// Load static background preference on all pages
document.addEventListener('DOMContentLoaded', function() {
    const staticBg = localStorage.getItem('staticBackground') === 'true';
    if (staticBg) {
        document.documentElement.classList.add('static-bg');
    }
});
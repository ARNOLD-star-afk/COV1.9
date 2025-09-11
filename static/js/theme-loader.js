// Theme loader - runs on all pages
document.addEventListener('DOMContentLoaded', function() {
    loadThemePreferences();
});

function loadThemePreferences() {
    // Load theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const body = document.body;
    
    body.classList.remove('light-theme');
    
    if (savedTheme === 'light') {
        body.classList.add('light-theme');
    }
    // Dark theme is default (no class needed)
    
    // Load static background preference
    const staticBg = localStorage.getItem('staticBackground') === 'true';
    if (staticBg) {
        body.classList.add('static-bg');
        // Stop animations
        const waves = document.querySelectorAll('.bg-wave');
        waves.forEach(wave => {
            wave.style.animationPlayState = 'paused';
        });
    } else {
        body.classList.remove('static-bg');
        // Resume animations
        const waves = document.querySelectorAll('.bg-wave');
        waves.forEach(wave => {
            wave.style.animationPlayState = 'running';
        });
    }
}
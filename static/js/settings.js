// Settings Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeSettingsPage();
});

function initializeSettingsPage() {
    // Navigation functionality
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.settings-section');

    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionId = this.dataset.section;
            
            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Show corresponding section
            sections.forEach(section => section.classList.remove('active'));
            document.getElementById(sectionId).classList.add('active');
        });
    });

    // Theme selection
    const themeInputs = document.querySelectorAll('input[name="theme"]');
    themeInputs.forEach(input => {
        input.addEventListener('change', function() {
            applyTheme(this.value);
        });
    });

    // Toggle switches
    const toggles = document.querySelectorAll('.toggle-item input');
    toggles.forEach(toggle => {
        toggle.addEventListener('change', function() {
            const title = this.closest('.toggle-item').querySelector('.toggle-title').textContent;
            
            if (title === 'Static Background') {
                toggleStaticBackground(this.checked);
            }
            
            console.log(`Toggle ${title}: ${this.checked}`);
        });
    });
    
    // Load saved preferences
    loadSavedPreferences();

    // Integration buttons
    const integrationBtns = document.querySelectorAll('.integration-card .btn');
    integrationBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const card = this.closest('.integration-card');
            const integrationName = card.querySelector('h3').textContent;
            const isConnected = card.querySelector('.integration-status').classList.contains('connected');
            
            if (isConnected) {
                disconnectIntegration(integrationName, card);
            } else {
                connectIntegration(integrationName, card);
            }
        });
    });

    // Form validation
    setupFormValidation();
}

function applyTheme(theme) {
    const body = document.body;
    
    // Remove existing theme classes
    body.classList.remove('light-theme');
    
    // Apply new theme
    if (theme === 'light') {
        body.classList.add('light-theme');
    }
    // Dark theme is default (no class needed)
    
    // Save to localStorage
    localStorage.setItem('theme', theme);
    
    showNotification(`Theme changed to ${theme}`, 'success');
}

function connectIntegration(name, card) {
    const btn = card.querySelector('.btn');
    const status = card.querySelector('.integration-status');
    
    // Show loading state
    btn.textContent = 'Connecting...';
    btn.disabled = true;
    
    // Simulate API call
    setTimeout(() => {
        // Update UI to connected state
        status.textContent = 'Connected';
        status.classList.remove('disconnected');
        status.classList.add('connected');
        
        btn.textContent = 'Disconnect';
        btn.disabled = false;
        
        showNotification(`${name} connected successfully!`, 'success');
    }, 1500);
}

function disconnectIntegration(name, card) {
    const btn = card.querySelector('.btn');
    const status = card.querySelector('.integration-status');
    
    // Show confirmation
    if (!confirm(`Are you sure you want to disconnect ${name}?`)) {
        return;
    }
    
    // Show loading state
    btn.textContent = 'Disconnecting...';
    btn.disabled = true;
    
    // Simulate API call
    setTimeout(() => {
        // Update UI to disconnected state
        status.textContent = 'Not Connected';
        status.classList.remove('connected');
        status.classList.add('disconnected');
        
        btn.textContent = 'Connect';
        btn.disabled = false;
        
        showNotification(`${name} disconnected`, 'info');
    }, 1000);
}

function setupFormValidation() {
    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('blur', function() {
            validateEmail(this.value);
        });
    }
    
    const nameInputs = document.querySelectorAll('#firstName, #lastName');
    nameInputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateName(this.value, this.id);
        });
    });
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const input = document.getElementById('email');
    
    if (email && !emailRegex.test(email)) {
        input.style.borderColor = '#ef4444';
        showNotification('Please enter a valid email address', 'error');
        return false;
    } else {
        input.style.borderColor = '';
        return true;
    }
}

function validateName(name, fieldId) {
    const input = document.getElementById(fieldId);
    
    if (name && name.length < 2) {
        input.style.borderColor = '#ef4444';
        showNotification('Name must be at least 2 characters long', 'error');
        return false;
    } else {
        input.style.borderColor = '';
        return true;
    }
}

function saveSettings() {
    // Collect all form data
    const formData = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        defaultView: document.getElementById('defaultView').value,
        timezone: document.getElementById('timezone').value,
        theme: document.querySelector('input[name="theme"]:checked').value,
        notifications: {},
        integrations: {}
    };
    
    // Validate required fields
    if (!validateEmail(formData.email) || 
        !validateName(formData.firstName, 'firstName') || 
        !validateName(formData.lastName, 'lastName')) {
        showNotification('Please fix the errors before saving', 'error');
        return;
    }
    
    // Collect toggle states
    const toggles = document.querySelectorAll('.toggle-item input');
    toggles.forEach(toggle => {
        const title = toggle.closest('.toggle-item').querySelector('.toggle-title').textContent;
        formData.notifications[title] = toggle.checked;
    });
    
    // Show loading state
    const saveBtn = event.target;
    const originalText = saveBtn.textContent;
    saveBtn.textContent = 'Saving...';
    saveBtn.disabled = true;
    
    // Simulate API call
    setTimeout(() => {
        console.log('Saving settings:', formData);
        
        // Reset button
        saveBtn.textContent = originalText;
        saveBtn.disabled = false;
        
        showNotification('Settings saved successfully!', 'success');
    }, 1500);
}

function exportData() {
    // Simulate data export
    showNotification('Preparing your data export...', 'info');
    
    setTimeout(() => {
        // In a real app, this would trigger a download
        showNotification('Data export ready for download', 'success');
    }, 2000);
}

function deleteAccount() {
    const confirmation = prompt('Type "DELETE" to confirm account deletion:');
    
    if (confirmation === 'DELETE') {
        showNotification('Account deletion initiated. You will receive a confirmation email.', 'warning');
    } else if (confirmation !== null) {
        showNotification('Account deletion cancelled - confirmation text did not match', 'error');
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Style the notification
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 20px',
        borderRadius: '8px',
        color: 'white',
        fontWeight: '500',
        zIndex: '10000',
        transform: 'translateX(100%)',
        transition: 'transform 0.3s ease',
        maxWidth: '350px',
        wordWrap: 'break-word'
    });

    // Set background color based on type
    const colors = {
        success: '#22c55e',
        error: '#ef4444',
        info: '#3b82f6',
        warning: '#f59e0b'
    };
    notification.style.background = colors[type] || colors.info;

    // Add to page
    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);

    // Remove after delay
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + S to save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveSettings();
    }
});

function toggleStaticBackground(isStatic) {
    const body = document.body;
    
    if (isStatic) {
        body.classList.add('static-bg');
        // Stop any running animations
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
    
    localStorage.setItem('staticBackground', isStatic);
}

function loadSavedPreferences() {
    // Load theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const themeInput = document.querySelector(`input[name="theme"][value="${savedTheme}"]`);
    if (themeInput) {
        themeInput.checked = true;
        applyTheme(savedTheme);
    }
    
    // Load static background preference
    const staticBg = localStorage.getItem('staticBackground') === 'true';
    const staticBgToggle = document.getElementById('staticBgToggle');
    if (staticBgToggle) {
        staticBgToggle.checked = staticBg;
        toggleStaticBackground(staticBg);
    }
}

// Auto-save functionality (optional)
let autoSaveTimeout;
function scheduleAutoSave() {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(() => {
        console.log('Auto-saving settings...');
    }, 5000);
}

document.addEventListener('input', function(e) {
    if (e.target.matches('.input, .select, .textarea')) {
        scheduleAutoSave();
    }
});
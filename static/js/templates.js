// Templates Gallery JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeTemplatesPage();
});

function initializeTemplatesPage() {
    // Filter tab functionality
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const category = this.dataset.category;
            filterTemplates(category);
            
            // Update active tab
            tabBtns.forEach(tab => tab.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // Add hover effects to template cards
    addHoverEffects();
}

function filterTemplates(category) {
    const templateCards = document.querySelectorAll('.template-card');
    
    templateCards.forEach(card => {
        if (category === 'all' || card.dataset.category === category) {
            card.classList.remove('hidden');
            // Animate in
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, 100);
        } else {
            card.classList.add('hidden');
        }
    });
}

function useTemplate(templateId) {
    // Show loading state
    const button = event.target;
    const originalText = button.textContent;
    button.textContent = 'Creating...';
    button.disabled = true;

    // Simulate template creation
    setTimeout(() => {
        // In a real app, this would create a new board from the template
        console.log('Creating board from template:', templateId);
        
        // Show success notification
        showNotification('Board created successfully!', 'success');
        
        // Reset button
        button.textContent = originalText;
        button.disabled = false;
        
        // Redirect to the new board (simulated)
        setTimeout(() => {
            // In a real app: window.location.href = `/boards/${newBoardId}`;
            showNotification('Redirecting to your new board...', 'info');
        }, 1000);
    }, 1500);
}

function addHoverEffects() {
    const templateCards = document.querySelectorAll('.template-card');
    
    templateCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            // Add subtle animation to preview tasks
            const previewTasks = this.querySelectorAll('.preview-task');
            previewTasks.forEach((task, index) => {
                setTimeout(() => {
                    task.style.transform = 'scale(1.05)';
                    task.style.transition = 'transform 0.2s ease';
                }, index * 50);
            });
        });
        
        card.addEventListener('mouseleave', function() {
            // Reset preview tasks
            const previewTasks = this.querySelectorAll('.preview-task');
            previewTasks.forEach(task => {
                task.style.transform = 'scale(1)';
            });
        });
    });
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
        maxWidth: '300px',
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
    }, 3000);
}

// Template data for different categories
const templateData = {
    'daily-focus': {
        name: 'Daily Focus',
        description: 'Simple daily task management',
        columns: ['Today', 'Tomorrow'],
        tasks: [
            { title: 'Review emails', priority: 'high', column: 'Today' },
            { title: 'Gym workout', priority: 'medium', column: 'Today' },
            { title: 'Grocery shopping', priority: 'low', column: 'Tomorrow' }
        ]
    },
    'agile-sprint': {
        name: 'Agile Sprint',
        description: 'Complete agile workflow',
        columns: ['Backlog', 'In Progress', 'Review', 'Done'],
        tasks: [
            { title: 'User stories', column: 'Backlog' },
            { title: 'API development', column: 'In Progress' },
            { title: 'Code review', column: 'Review' }
        ]
    },
    'content-pipeline': {
        name: 'Content Pipeline',
        description: 'Content creation workflow',
        columns: ['Ideas', 'In Progress', 'Review', 'Published'],
        tasks: [
            { title: 'Blog post topics', column: 'Ideas' },
            { title: 'Writing draft', column: 'In Progress' },
            { title: 'Editor feedback', column: 'Review' }
        ]
    }
};

// Search functionality (if needed)
function searchTemplates(query) {
    const templateCards = document.querySelectorAll('.template-card');
    const searchTerm = query.toLowerCase();
    
    templateCards.forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        const description = card.querySelector('p').textContent.toLowerCase();
        
        if (title.includes(searchTerm) || description.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}
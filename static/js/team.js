// Team Collaboration JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeTeamPage();
});

function initializeTeamPage() {
    // Invite button handler
    const inviteBtn = document.getElementById('inviteBtn');
    if (inviteBtn) {
        inviteBtn.addEventListener('click', openInviteModal);
    }

    // Modal close handlers
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModal();
        }
    });

    // Escape key to close modal
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
}

function openInviteModal() {
    const modal = document.getElementById('inviteModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Focus on email input
        const emailInput = document.getElementById('inviteEmail');
        if (emailInput) {
            setTimeout(() => emailInput.focus(), 100);
        }
    }
}

function closeModal() {
    const modal = document.getElementById('inviteModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset form
        const form = document.getElementById('inviteForm');
        if (form) {
            form.reset();
        }
    }
}

function sendInvite() {
    const email = document.getElementById('inviteEmail').value;
    const message = document.getElementById('inviteMessage').value;
    const shareBoards = document.getElementById('inviteBoards').checked;

    if (!email) {
        alert('Please enter an email address');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Please enter a valid email address');
        return;
    }

    // Show loading state
    const sendBtn = event.target;
    const originalText = sendBtn.textContent;
    sendBtn.textContent = 'Sending...';
    sendBtn.disabled = true;

    // Simulate API call
    setTimeout(() => {
        // In a real app, this would be an actual API call
        console.log('Sending invite to:', email);
        console.log('Message:', message);
        console.log('Share boards:', shareBoards);

        // Show success message
        showNotification('Invitation sent successfully!', 'success');
        
        // Reset button
        sendBtn.textContent = originalText;
        sendBtn.disabled = false;
        
        // Close modal
        closeModal();
    }, 1500);
}

function manageAccess(boardId) {
    // In a real app, this would open an access management modal
    console.log('Managing access for board:', boardId);
    showNotification('Access management coming soon!', 'info');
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
        transition: 'transform 0.3s ease'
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

// Add hover effects for member and board cards
document.addEventListener('mouseover', function(e) {
    if (e.target.closest('.member-card') || e.target.closest('.board-card')) {
        const card = e.target.closest('.member-card') || e.target.closest('.board-card');
        card.style.transform = 'translateY(-4px)';
    }
});

document.addEventListener('mouseout', function(e) {
    if (e.target.closest('.member-card') || e.target.closest('.board-card')) {
        const card = e.target.closest('.member-card') || e.target.closest('.board-card');
        card.style.transform = 'translateY(-2px)';
    }
});

// Search functionality (if search input exists)
function filterMembers(searchTerm) {
    const memberCards = document.querySelectorAll('.member-card');
    const term = searchTerm.toLowerCase();

    memberCards.forEach(card => {
        const name = card.querySelector('h3').textContent.toLowerCase();
        const email = card.querySelector('p').textContent.toLowerCase();
        
        if (name.includes(term) || email.includes(term)) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}
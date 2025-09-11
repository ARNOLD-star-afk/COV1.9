// Help & Documentation JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeHelpPage();
});

function initializeHelpPage() {
    // Navigation functionality
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.help-section');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const sectionId = this.getAttribute('href').substring(1);
            
            // Update active nav link
            navLinks.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Show corresponding section
            sections.forEach(section => section.classList.remove('active'));
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.add('active');
                
                // Smooth scroll to top of content
                targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // Search functionality
    const searchInput = document.getElementById('helpSearch');
    const searchBtn = document.querySelector('.search-btn');
    
    if (searchInput && searchBtn) {
        searchBtn.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
        
        // Real-time search as user types
        searchInput.addEventListener('input', debounce(performSearch, 300));
    }

    // Support form handling
    const supportForm = document.getElementById('supportForm');
    if (supportForm) {
        supportForm.addEventListener('submit', handleSupportForm);
    }

    // FAQ accordion functionality
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const summary = item.querySelector('summary');
        summary.addEventListener('click', function() {
            // Close other open FAQ items (optional - for accordion behavior)
            // faqItems.forEach(otherItem => {
            //     if (otherItem !== item && otherItem.hasAttribute('open')) {
            //         otherItem.removeAttribute('open');
            //     }
            // });
        });
    });

    // Video placeholder click handler
    const videoPlaceholder = document.querySelector('.video-placeholder');
    if (videoPlaceholder) {
        videoPlaceholder.addEventListener('click', function() {
            // In a real app, this would open a video modal or redirect to video
            showNotification('Video tutorial coming soon!', 'info');
        });
    }

    // Contact card interactions
    const contactCards = document.querySelectorAll('.contact-card');
    contactCards.forEach(card => {
        const button = card.querySelector('.btn');
        if (button && button.textContent === 'Start Chat') {
            button.addEventListener('click', function() {
                // In a real app, this would open a chat widget
                showNotification('Live chat will be available soon!', 'info');
            });
        }
    });

    // Keyboard shortcuts
    setupKeyboardShortcuts();
}

function performSearch() {
    const searchInput = document.getElementById('helpSearch');
    const query = searchInput.value.toLowerCase().trim();
    
    if (!query) {
        // Reset search - show all content
        resetSearch();
        return;
    }

    // Search through all help sections
    const sections = document.querySelectorAll('.help-section');
    const navLinks = document.querySelectorAll('.nav-link');
    let foundResults = false;

    sections.forEach((section, index) => {
        const content = section.textContent.toLowerCase();
        const navLink = navLinks[index];
        
        if (content.includes(query)) {
            section.style.display = 'block';
            if (navLink) navLink.style.opacity = '1';
            foundResults = true;
        } else {
            section.style.display = 'none';
            if (navLink) navLink.style.opacity = '0.5';
        }
    });

    // Show search results message
    if (!foundResults) {
        showNotification(`No results found for "${query}"`, 'info');
    } else {
        // Highlight search terms (basic implementation)
        highlightSearchTerms(query);
    }
}

function resetSearch() {
    const sections = document.querySelectorAll('.help-section');
    const navLinks = document.querySelectorAll('.nav-link');
    
    // Reset visibility
    sections.forEach(section => {
        section.style.display = 'none';
    });
    
    navLinks.forEach(link => {
        link.style.opacity = '1';
    });
    
    // Show active section
    const activeSection = document.querySelector('.help-section.active');
    if (activeSection) {
        activeSection.style.display = 'block';
    }
    
    // Remove highlights
    removeHighlights();
}

function highlightSearchTerms(query) {
    // Simple highlighting implementation
    const sections = document.querySelectorAll('.help-section');
    
    sections.forEach(section => {
        if (section.style.display !== 'none') {
            const walker = document.createTreeWalker(
                section,
                NodeFilter.SHOW_TEXT,
                null,
                false
            );
            
            const textNodes = [];
            let node;
            
            while (node = walker.nextNode()) {
                textNodes.push(node);
            }
            
            textNodes.forEach(textNode => {
                const text = textNode.textContent;
                const regex = new RegExp(`(${query})`, 'gi');
                
                if (regex.test(text)) {
                    const highlightedText = text.replace(regex, '<mark>$1</mark>');
                    const wrapper = document.createElement('span');
                    wrapper.innerHTML = highlightedText;
                    textNode.parentNode.replaceChild(wrapper, textNode);
                }
            });
        }
    });
}

function removeHighlights() {
    const highlights = document.querySelectorAll('mark');
    highlights.forEach(mark => {
        const parent = mark.parentNode;
        parent.replaceChild(document.createTextNode(mark.textContent), mark);
        parent.normalize();
    });
}

function handleSupportForm(e) {
    e.preventDefault();
    
    const formData = {
        subject: document.getElementById('supportSubject').value,
        priority: document.getElementById('supportPriority').value,
        message: document.getElementById('supportMessage').value
    };
    
    // Validate form
    if (!formData.subject || !formData.message) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Sending...';
    submitBtn.disabled = true;
    
    // Simulate form submission
    setTimeout(() => {
        console.log('Support form submitted:', formData);
        
        // Reset form
        e.target.reset();
        
        // Reset button
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        
        showNotification('Your message has been sent! We\'ll get back to you soon.', 'success');
    }, 1500);
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Only handle shortcuts when not typing in inputs
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        
        // Escape to clear search
        if (e.key === 'Escape') {
            const searchInput = document.getElementById('helpSearch');
            if (searchInput && searchInput.value) {
                searchInput.value = '';
                resetSearch();
            }
        }
        
        // Ctrl/Cmd + K to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('helpSearch');
            if (searchInput) {
                searchInput.focus();
            }
        }
        
        // Number keys to navigate sections
        if (e.key >= '1' && e.key <= '9') {
            const navLinks = document.querySelectorAll('.nav-link');
            const index = parseInt(e.key) - 1;
            if (navLinks[index]) {
                navLinks[index].click();
            }
        }
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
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

// Smooth scrolling for anchor links
document.addEventListener('click', function(e) {
    if (e.target.matches('a[href^="#"]')) {
        e.preventDefault();
        const targetId = e.target.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);
        
        if (targetElement) {
            targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    }
});

// Track help page analytics (in a real app)
function trackHelpPageView(section) {
    // In a real app, you would send analytics data
    console.log('Help page view:', section);
}

// Auto-expand FAQ items based on search
function expandRelevantFAQs(query) {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const content = item.textContent.toLowerCase();
        if (content.includes(query.toLowerCase())) {
            item.setAttribute('open', '');
        }
    });
}
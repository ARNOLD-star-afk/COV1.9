// Contact Widget JavaScript

document.addEventListener('DOMContentLoaded', function() {
    const contactBtn = document.getElementById('contactBtn');
    const contactMenu = document.getElementById('contactMenu');
    
    if (contactBtn && contactMenu) {
        contactBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            contactMenu.classList.toggle('active');
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', function() {
            contactMenu.classList.remove('active');
        });
        
        // Prevent menu from closing when clicking inside it
        contactMenu.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }
});
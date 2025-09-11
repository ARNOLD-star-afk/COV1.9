// Analytics Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    generateHeatmap();
});

function initializeCharts() {
    // Weekly Progress Chart
    const weeklyCtx = document.getElementById('weeklyChart');
    if (weeklyCtx) {
        new Chart(weeklyCtx, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Tasks Completed',
                    data: [12, 8, 15, 10, 14, 6, 4],
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 2,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: '#9ca3af'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#9ca3af'
                        }
                    }
                }
            }
        });
    }

    // Priority Distribution Chart
    const priorityCtx = document.getElementById('priorityChart');
    if (priorityCtx) {
        new Chart(priorityCtx, {
            type: 'doughnut',
            data: {
                labels: ['High', 'Medium', 'Low', 'Urgent'],
                datasets: [{
                    data: [25, 45, 20, 10],
                    backgroundColor: [
                        '#ef4444',
                        '#f59e0b',
                        '#22c55e',
                        '#8b5cf6'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#9ca3af',
                            usePointStyle: true,
                            padding: 20
                        }
                    }
                }
            }
        });
    }
}

function generateHeatmap() {
    const heatmapContainer = document.getElementById('activityHeatmap');
    if (!heatmapContainer) return;

    // Generate 365 days of activity data
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 364);
    
    for (let i = 0; i < 365; i++) {
        const cell = document.createElement('div');
        cell.className = 'heatmap-cell';
        
        // Random activity level (0-4)
        const level = Math.floor(Math.random() * 5);
        if (level > 0) {
            cell.setAttribute('data-level', level);
        }
        
        // Add tooltip
        const cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + i);
        cell.title = `${cellDate.toDateString()}: ${level} tasks`;
        
        heatmapContainer.appendChild(cell);
    }
}

// Add hover effects and interactions
document.addEventListener('mouseover', function(e) {
    if (e.target.classList.contains('heatmap-cell')) {
        e.target.style.transform = 'scale(1.2)';
    }
});

document.addEventListener('mouseout', function(e) {
    if (e.target.classList.contains('heatmap-cell')) {
        e.target.style.transform = 'scale(1)';
    }
});
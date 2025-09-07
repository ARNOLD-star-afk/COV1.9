"""
Core models for the To-Do application.

This module defines the database structure for:
- Projects/Boards: Top-level containers for tasks
- Tasks: Individual items with hierarchy support
- User preferences and settings
"""

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import uuid


class Board(models.Model):
    """
    A board/project container for organizing tasks.
    Each user can have multiple boards for different projects.
    """
    BOARD_TYPES = [
        ('kanban', 'Kanban Board'),
        ('mindmap', 'Mind Map'),
        ('tree', 'Tidy Tree'),
        ('table', 'Table View'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200, help_text="Board name/title")
    description = models.TextField(blank=True, help_text="Optional board description")
    board_type = models.CharField(max_length=20, choices=BOARD_TYPES, default='kanban')
    
    # Ownership and sharing
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_boards')
    shared_with = models.ManyToManyField(User, blank=True, related_name='shared_boards')
    
    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    is_archived = models.BooleanField(default=False)
    
    # Display settings (JSON field for flexibility)
    settings = models.JSONField(default=dict, help_text="Board-specific display settings")
    
    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['owner', '-updated_at']),
            models.Index(fields=['board_type']),
        ]
    
    def __str__(self):
        return f"{self.title} ({self.get_board_type_display()})"
    
    def get_task_count(self):
        """Return total number of tasks in this board."""
        return self.tasks.filter(is_deleted=False).count()


class Task(models.Model):
    """
    Individual task/item within a board.
    Supports hierarchical structure (parent-child relationships).
    """
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    STATUS_CHOICES = [
        ('todo', 'To Do'),
        ('in_progress', 'In Progress'),
        ('review', 'Review'),
        ('done', 'Done'),
        ('blocked', 'Blocked'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    board = models.ForeignKey(Board, on_delete=models.CASCADE, related_name='tasks')
    
    # Task content
    title = models.CharField(max_length=500, help_text="Task title/description")
    notes = models.TextField(blank=True, help_text="Additional notes or details")
    
    # Hierarchy support
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='children')
    order = models.PositiveIntegerField(default=0, help_text="Display order within parent/board")
    
    # Task properties
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='todo')
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    is_done = models.BooleanField(default=False)
    is_collapsed = models.BooleanField(default=False, help_text="For tree view - is this node collapsed?")
    
    # Assignment and timing
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='assigned_tasks')
    due_date = models.DateTimeField(null=True, blank=True)
    estimated_hours = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    
    # Position for visual layouts (mind map, etc.)
    x_position = models.FloatField(default=0, help_text="X coordinate for visual layouts")
    y_position = models.FloatField(default=0, help_text="Y coordinate for visual layouts")
    
    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False, help_text="Soft delete flag")
    
    # Flexible data storage
    metadata = models.JSONField(default=dict, help_text="Additional task-specific data")
    
    class Meta:
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['board', 'is_deleted', 'order']),
            models.Index(fields=['parent', 'order']),
            models.Index(fields=['status', 'priority']),
            models.Index(fields=['due_date']),
        ]
    
    def __str__(self):
        return f"{self.title[:50]}{'...' if len(self.title) > 50 else ''}"
    
    def save(self, *args, **kwargs):
        """Override save to handle completion timestamps."""
        if self.is_done and not self.completed_at:
            self.completed_at = timezone.now()
        elif not self.is_done:
            self.completed_at = None
        super().save(*args, **kwargs)
    
    def get_depth(self):
        """Calculate nesting depth for hierarchical display."""
        depth = 0
        parent = self.parent
        while parent:
            depth += 1
            parent = parent.parent
        return depth
    
    def get_children_count(self):
        """Return number of direct children."""
        return self.children.filter(is_deleted=False).count()


class UserProfile(models.Model):
    """
    Extended user profile for app-specific settings and preferences.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    # Display preferences
    default_board_type = models.CharField(max_length=20, choices=Board.BOARD_TYPES, default='kanban')
    theme_preference = models.CharField(max_length=10, choices=[('dark', 'Dark'), ('light', 'Light')], default='dark')
    
    # Notification settings
    email_notifications = models.BooleanField(default=True)
    daily_digest = models.BooleanField(default=True)
    deadline_reminders = models.BooleanField(default=True)
    
    # App settings
    keyboard_shortcuts = models.BooleanField(default=True)
    auto_save = models.BooleanField(default=True)
    
    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.user.username}'s Profile"


# Signal to create profile automatically
from django.db.models.signals import post_save
from django.dispatch import receiver

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Automatically create UserProfile when User is created."""
    if created:
        UserProfile.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Save UserProfile when User is saved."""
    if hasattr(instance, 'profile'):
        instance.profile.save()
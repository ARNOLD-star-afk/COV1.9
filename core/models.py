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
    Professional board/project container with enhanced functionality.
    """
    BOARD_TYPES = [
        ('kanban', 'Kanban Board'),
        ('mindmap', 'Mind Map'),
        ('tree', 'Tidy Tree'),
        ('list', 'List View'),
        ('calendar', 'Calendar View'),
        ('dashboard', 'Dashboard View'),
        ('focus', 'Focus View'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200, db_index=True)
    description = models.TextField(blank=True)
    board_type = models.CharField(max_length=20, choices=BOARD_TYPES, default='list')
    
    # Enhanced ownership
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='owned_boards')
    shared_with = models.ManyToManyField(User, blank=True, related_name='shared_boards')
    
    # Professional metadata
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)
    is_archived = models.BooleanField(default=False, db_index=True)
    is_template = models.BooleanField(default=False)
    
    # Enhanced settings
    settings = models.JSONField(default=dict)
    
    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['owner', '-updated_at']),
            models.Index(fields=['board_type']),
            models.Index(fields=['is_archived', 'is_template']),
        ]
    
    def __str__(self):
        return f"{self.title} ({self.get_board_type_display()})"
    
    @property
    def task_stats(self):
        """Return comprehensive task statistics."""
        tasks = self.tasks.filter(is_deleted=False)
        total = tasks.count()
        completed = tasks.filter(is_done=True).count()
        return {
            'total': total,
            'completed': completed,
            'pending': total - completed,
            'completion_rate': (completed / total * 100) if total > 0 else 0
        }


class Task(models.Model):
    """
    Professional task model with enhanced tracking.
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
    
    # Enhanced task content
    title = models.CharField(max_length=500, db_index=True)
    notes = models.TextField(blank=True)
    tags = models.CharField(max_length=200, blank=True)
    
    # Hierarchy and organization
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='children')
    order = models.PositiveIntegerField(default=0, db_index=True)
    
    # Enhanced task properties
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='todo', db_index=True)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium', db_index=True)
    is_done = models.BooleanField(default=False, db_index=True)
    is_collapsed = models.BooleanField(default=False)
    
    # Professional assignment and timing
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='assigned_tasks')
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='created_tasks')
    due_date = models.DateTimeField(null=True, blank=True, db_index=True)
    estimated_hours = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    
    # Visual positioning
    x_position = models.FloatField(default=0)
    y_position = models.FloatField(default=0)
    
    # Enhanced metadata
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    
    # Flexible storage
    metadata = models.JSONField(default=dict)
    
    class Meta:
        ordering = ['-priority', 'due_date', 'order', 'created_at']
        indexes = [
            models.Index(fields=['board', 'is_deleted', 'status']),
            models.Index(fields=['assigned_to', 'is_done']),
            models.Index(fields=['due_date', 'priority']),
            models.Index(fields=['parent', 'order']),
        ]
    
    def __str__(self):
        return f"{self.title[:50]}{'...' if len(self.title) > 50 else ''}"
    
    def save(self, *args, **kwargs):
        """Enhanced save with automatic status updates."""
        if self.is_done and not self.completed_at:
            self.completed_at = timezone.now()
            if self.status != 'done':
                self.status = 'done'
        elif not self.is_done and self.completed_at:
            self.completed_at = None
            if self.status == 'done':
                self.status = 'todo'
        super().save(*args, **kwargs)
    
    @property
    def is_overdue(self):
        """Check if task is overdue."""
        return self.due_date and self.due_date < timezone.now() and not self.is_done
    
    @property
    def tag_list(self):
        """Return tags as a list."""
        return [tag.strip() for tag in self.tags.split(',') if tag.strip()] if self.tags else []


class UserProfile(models.Model):
    """
    Professional user profile with enhanced preferences.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    # Enhanced display preferences
    default_board_type = models.CharField(max_length=20, choices=Board.BOARD_TYPES, default='list')
    theme_preference = models.CharField(max_length=10, choices=[('dark', 'Dark'), ('light', 'Light')], default='dark')
    user_timezone = models.CharField(max_length=50, default='UTC')
    
    # Professional notification settings
    email_notifications = models.BooleanField(default=True)
    daily_digest = models.BooleanField(default=True)
    deadline_reminders = models.BooleanField(default=True)
    weekly_summary = models.BooleanField(default=True)
    
    # Enhanced app settings
    keyboard_shortcuts = models.BooleanField(default=True)
    auto_save = models.BooleanField(default=True)
    show_completed_tasks = models.BooleanField(default=False)
    default_task_priority = models.CharField(max_length=10, choices=Task.PRIORITY_CHOICES, default='medium')
    
    # Professional metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    last_active = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['last_active']),
        ]
    
    def __str__(self):
        return f"{self.user.username}'s Profile"


# Enhanced signals for professional functionality
from django.db.models.signals import post_save
from django.dispatch import receiver

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Create UserProfile and welcome board for new users."""
    if created:
        UserProfile.objects.create(user=instance)
        # Create welcome board
        Board.objects.create(
            title="Welcome to TaskFlow",
            description="Your first board to get started",
            owner=instance,
            board_type='list'
        )

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Ensure UserProfile exists."""
    if hasattr(instance, 'profile'):
        instance.profile.save()
    else:
        UserProfile.objects.get_or_create(user=instance)
"""
Django admin configuration for the To-Do application.

Provides admin interface for managing boards, tasks, and user profiles.
Includes custom filters, search, and display options for better usability.
"""

from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils.safestring import mark_safe
from .models import Board, Task, UserProfile


@admin.register(Board)
class BoardAdmin(admin.ModelAdmin):
    """Admin interface for Board model."""
    
    list_display = ['title', 'board_type', 'owner', 'task_count', 'created_at', 'is_archived']
    list_filter = ['board_type', 'is_archived', 'created_at']
    search_fields = ['title', 'description', 'owner__username', 'owner__email']
    readonly_fields = ['id', 'created_at', 'updated_at', 'task_count_display']
    
    fieldsets = [
        ('Basic Information', {
            'fields': ['title', 'description', 'board_type']
        }),
        ('Ownership', {
            'fields': ['owner', 'shared_with']
        }),
        ('Settings', {
            'fields': ['settings', 'is_archived'],
            'classes': ['collapse']
        }),
        ('Metadata', {
            'fields': ['id', 'created_at', 'updated_at', 'task_count_display'],
            'classes': ['collapse']
        })
    ]
    
    filter_horizontal = ['shared_with']
    
    def task_count(self, obj):
        """Display task count in list view."""
        count = obj.get_task_count()
        if count > 0:
            url = reverse('admin:core_task_changelist') + f'?board__id__exact={obj.id}'
            return format_html('<a href="{}">{} tasks</a>', url, count)
        return '0 tasks'
    task_count.short_description = 'Tasks'
    
    def task_count_display(self, obj):
        """Display task count in detail view."""
        return obj.get_task_count()
    task_count_display.short_description = 'Total Tasks'


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    """Admin interface for Task model."""
    
    list_display = ['title_truncated', 'board', 'status', 'priority', 'assigned_to', 'due_date', 'is_done']
    list_filter = ['status', 'priority', 'is_done', 'board__board_type', 'created_at', 'due_date']
    search_fields = ['title', 'notes', 'board__title']
    readonly_fields = ['id', 'created_at', 'updated_at', 'completed_at', 'depth_display']
    
    fieldsets = [
        ('Task Content', {
            'fields': ['title', 'notes', 'board']
        }),
        ('Hierarchy', {
            'fields': ['parent', 'order', 'depth_display', 'is_collapsed']
        }),
        ('Properties', {
            'fields': ['status', 'priority', 'is_done', 'assigned_to', 'due_date', 'estimated_hours']
        }),
        ('Visual Layout', {
            'fields': ['x_position', 'y_position'],
            'classes': ['collapse']
        }),
        ('Metadata', {
            'fields': ['id', 'created_at', 'updated_at', 'completed_at', 'is_deleted', 'metadata'],
            'classes': ['collapse']
        })
    ]
    
    # Custom actions
    actions = ['mark_done', 'mark_todo', 'archive_tasks']
    
    def title_truncated(self, obj):
        """Display truncated title in list view."""
        return obj.title[:60] + '...' if len(obj.title) > 60 else obj.title
    title_truncated.short_description = 'Title'
    
    def depth_display(self, obj):
        """Display nesting depth."""
        depth = obj.get_depth()
        return f"Level {depth}" if depth > 0 else "Root level"
    depth_display.short_description = 'Nesting Depth'
    
    def mark_done(self, request, queryset):
        """Mark selected tasks as done."""
        updated = queryset.update(is_done=True, status='done')
        self.message_user(request, f'{updated} tasks marked as done.')
    mark_done.short_description = 'Mark selected tasks as done'
    
    def mark_todo(self, request, queryset):
        """Mark selected tasks as todo."""
        updated = queryset.update(is_done=False, status='todo')
        self.message_user(request, f'{updated} tasks marked as todo.')
    mark_todo.short_description = 'Mark selected tasks as todo'
    
    def archive_tasks(self, request, queryset):
        """Soft delete selected tasks."""
        updated = queryset.update(is_deleted=True)
        self.message_user(request, f'{updated} tasks archived.')
    archive_tasks.short_description = 'Archive selected tasks'


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """Admin interface for UserProfile model."""
    
    list_display = ['user', 'default_board_type', 'theme_preference', 'email_notifications', 'created_at']
    list_filter = ['default_board_type', 'theme_preference', 'email_notifications', 'daily_digest']
    search_fields = ['user__username', 'user__email', 'user__first_name', 'user__last_name']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = [
        ('User', {
            'fields': ['user']
        }),
        ('Display Preferences', {
            'fields': ['default_board_type', 'theme_preference']
        }),
        ('Notifications', {
            'fields': ['email_notifications', 'daily_digest', 'deadline_reminders']
        }),
        ('App Settings', {
            'fields': ['keyboard_shortcuts', 'auto_save']
        }),
        ('Metadata', {
            'fields': ['created_at', 'updated_at'],
            'classes': ['collapse']
        })
    ]


# Customize admin site headers
admin.site.site_header = 'To-Do Administration'
admin.site.site_title = 'To-Do Admin'
admin.site.index_title = 'Welcome to To-Do Administration'
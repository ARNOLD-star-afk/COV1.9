"""Utility functions for the To-Do application.

Contains helper functions for:
- Data processing and formatting
- Common calculations
- Email notifications
- Export/import functionality
"""

from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string
from .models import Task, Board, User


def calculate_task_stats(user: User) -> Dict[str, Any]:
    """
    Calculate comprehensive task statistics for a user.
    
    Args:
        user: User object to calculate stats for
    
    Returns:
        Dictionary containing various task statistics
    """
    tasks_qs = Task.objects.filter(
        board__owner=user,
        is_deleted=False
    )
    
    total_tasks = tasks_qs.count()
    completed_tasks = tasks_qs.filter(is_done=True).count()
    overdue_tasks = tasks_qs.filter(
        due_date__lt=timezone.now(),
        is_done=False
    ).count()
    
    # Tasks due in next 7 days
    next_week = timezone.now() + timedelta(days=7)
    upcoming_tasks = tasks_qs.filter(
        due_date__gte=timezone.now(),
        due_date__lte=next_week,
        is_done=False
    ).count()
    
    # Completion rate
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    # Priority breakdown
    priority_stats = {}
    for priority, _ in Task.PRIORITY_CHOICES:
        priority_stats[priority] = tasks_qs.filter(
            priority=priority,
            is_done=False
        ).count()
    
    return {
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'pending_tasks': total_tasks - completed_tasks,
        'overdue_tasks': overdue_tasks,
        'upcoming_tasks': upcoming_tasks,
        'completion_rate': round(completion_rate, 1),
        'priority_breakdown': priority_stats,
    }


def get_user_activity_summary(user: User, days: int = 30) -> Dict[str, Any]:
    """
    Get user activity summary for the specified number of days.
    
    Args:
        user: User object
        days: Number of days to look back (default: 30)
    
    Returns:
        Dictionary with activity metrics
    """
    start_date = timezone.now() - timedelta(days=days)
    
    # Tasks created in period
    tasks_created = Task.objects.filter(
        board__owner=user,
        created_at__gte=start_date,
        is_deleted=False
    ).count()
    
    # Tasks completed in period
    tasks_completed = Task.objects.filter(
        board__owner=user,
        completed_at__gte=start_date,
        is_done=True,
        is_deleted=False
    ).count()
    
    # Boards created in period
    boards_created = Board.objects.filter(
        owner=user,
        created_at__gte=start_date,
        is_archived=False
    ).count()
    
    return {
        'period_days': days,
        'tasks_created': tasks_created,
        'tasks_completed': tasks_completed,
        'boards_created': boards_created,
        'avg_tasks_per_day': round(tasks_created / days, 1),
        'avg_completions_per_day': round(tasks_completed / days, 1),
    }


def send_daily_digest_email(user: User) -> bool:
    """
    Send daily digest email to user with task summary.
    
    Args:
        user: User to send digest to
    
    Returns:
        True if email sent successfully, False otherwise
    """
    if not user.profile.daily_digest or not user.profile.email_notifications:
        return False
    
    # Get today's tasks and stats
    today = timezone.now().date()
    tomorrow = today + timedelta(days=1)
    
    # Tasks due today
    due_today = Task.objects.filter(
        board__owner=user,
        due_date__date=today,
        is_done=False,
        is_deleted=False
    ).order_by('priority', 'created_at')
    
    # Tasks due tomorrow
    due_tomorrow = Task.objects.filter(
        board__owner=user,
        due_date__date=tomorrow,
        is_done=False,
        is_deleted=False
    ).order_by('priority', 'created_at')
    
    # Overdue tasks
    overdue = Task.objects.filter(
        board__owner=user,
        due_date__date__lt=today,
        is_done=False,
        is_deleted=False
    ).order_by('due_date')
    
    # Recently completed tasks (last 24 hours)
    yesterday = timezone.now() - timedelta(days=1)
    completed_recently = Task.objects.filter(
        board__owner=user,
        completed_at__gte=yesterday,
        is_done=True,
        is_deleted=False
    ).order_by('-completed_at')
    
    context = {
        'user': user,
        'due_today': due_today,
        'due_tomorrow': due_tomorrow,
        'overdue': overdue,
        'completed_recently': completed_recently,
        'stats': calculate_task_stats(user),
        'date': today,
    }
    
    try:
        # Render email content
        subject = f"Daily Digest - {today.strftime('%B %d, %Y')}"
        html_content = render_to_string('emails/daily_digest.html', context)
        text_content = render_to_string('emails/daily_digest.txt', context)
        
        # Send email
        send_mail(
            subject=subject,
            message=text_content,
            html_message=html_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
        return True
        
    except Exception as e:
        # Log error in production
        print(f"Failed to send daily digest to {user.email}: {e}")
        return False


def export_board_data(board: Board, format: str = 'json') -> Dict[str, Any]:
    """
    Export board data in specified format.
    
    Args:
        board: Board object to export
        format: Export format ('json', 'csv', etc.)
    
    Returns:
        Dictionary containing export data
    """
    tasks = Task.objects.filter(
        board=board,
        is_deleted=False
    ).select_related('parent', 'assigned_to').order_by('order', 'created_at')
    
    # Build hierarchical structure
    def task_to_dict(task: Task) -> Dict[str, Any]:
        return {
            'id': str(task.id),
            'title': task.title,
            'notes': task.notes,
            'status': task.status,
            'priority': task.priority,
            'is_done': task.is_done,
            'parent_id': str(task.parent.id) if task.parent else None,
            'assigned_to': task.assigned_to.username if task.assigned_to else None,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'estimated_hours': float(task.estimated_hours) if task.estimated_hours else None,
            'x_position': float(task.x_position),
            'y_position': float(task.y_position),
            'created_at': task.created_at.isoformat(),
            'updated_at': task.updated_at.isoformat(),
            'completed_at': task.completed_at.isoformat() if task.completed_at else None,
            'metadata': task.metadata,
        }
    
    export_data = {
        'board': {
            'id': str(board.id),
            'title': board.title,
            'description': board.description,
            'board_type': board.board_type,
            'created_at': board.created_at.isoformat(),
            'updated_at': board.updated_at.isoformat(),
            'settings': board.settings,
        },
        'tasks': [task_to_dict(task) for task in tasks],
        'export_date': timezone.now().isoformat(),
        'format_version': '1.0',
    }
    
    return export_data


def import_board_data(user: User, data: Dict[str, Any]) -> Optional[Board]:
    """
    Import board data from exported format.
    
    Args:
        user: User who will own the imported board
        data: Dictionary containing board and task data
    
    Returns:
        Created Board object or None if import failed
    """
    try:
        # Create board
        board_data = data.get('board', {})
        board = Board.objects.create(
            title=f"{board_data.get('title', 'Imported Board')} (Copy)",
            description=board_data.get('description', ''),
            board_type=board_data.get('board_type', 'kanban'),
            owner=user,
            settings=board_data.get('settings', {}),
        )
        
        # Create tasks
        tasks_data = data.get('tasks', [])
        task_id_mapping = {}  # Old ID -> New Task object
        
        # First pass: create all tasks without parent relationships
        for task_data in tasks_data:
            task = Task.objects.create(
                board=board,
                title=task_data.get('title', 'Untitled Task'),
                notes=task_data.get('notes', ''),
                status=task_data.get('status', 'todo'),
                priority=task_data.get('priority', 'medium'),
                is_done=task_data.get('is_done', False),
                due_date=task_data.get('due_date'),
                estimated_hours=task_data.get('estimated_hours'),
                x_position=task_data.get('x_position', 0),
                y_position=task_data.get('y_position', 0),
                metadata=task_data.get('metadata', {}),
            )
            task_id_mapping[task_data.get('id')] = task
        
        # Second pass: set parent relationships
        for task_data in tasks_data:
            parent_id = task_data.get('parent_id')
            if parent_id and parent_id in task_id_mapping:
                task = task_id_mapping[task_data.get('id')]
                task.parent = task_id_mapping[parent_id]
                task.save(update_fields=['parent'])
        
        return board
        
    except Exception as e:
        print(f"Failed to import board data: {e}")
        return None


def clean_old_data(days_old: int = 90) -> Dict[str, int]:
    """
    Clean up old deleted tasks and archived boards.
    
    Args:
        days_old: Number of days after which to permanently delete data
    
    Returns:
        Dictionary with cleanup statistics
    """
    cutoff_date = timezone.now() - timedelta(days=days_old)
    
    # Permanently delete old soft-deleted tasks
    old_tasks = Task.objects.filter(
        is_deleted=True,
        updated_at__lt=cutoff_date
    )
    tasks_deleted = old_tasks.count()
    old_tasks.delete()
    
    # Permanently delete old archived boards (and their tasks)
    old_boards = Board.objects.filter(
        is_archived=True,
        updated_at__lt=cutoff_date
    )
    boards_deleted = old_boards.count()
    old_boards.delete()
    
    return {
        'tasks_deleted': tasks_deleted,
        'boards_deleted': boards_deleted,
        'cutoff_date': cutoff_date.isoformat(),
    }
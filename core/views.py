"""Views for the To-Do application.

This module contains all view functions for:
- Public pages (landing, demo)
- Authentication (register, login/logout)
- Authenticated workspace (home, boards, different view types)
- API endpoints for dynamic functionality
- Error handlers
"""

import json
from typing import Any, Dict, List
from decimal import Decimal

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.core.paginator import Paginator
from django.db import transaction
from django.http import (
    HttpRequest, HttpResponse, JsonResponse, HttpResponseBadRequest,
    HttpResponseNotFound, Http404
)
from django.shortcuts import render, redirect, get_object_or_404
from django.views.decorators.http import require_http_methods, require_GET, require_POST
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone

from .forms import RegisterForm
from .models import Board, Task, UserProfile
from django.db.models import Count, Q, Avg
from datetime import datetime, timedelta


def landing(request: HttpRequest) -> HttpResponse:
    """
    Public landing page for guests.
    
    Shows marketing content and features overview.
    Authenticated users are redirected to their workspace.
    """
    if request.user.is_authenticated:
        return redirect('home')
    return render(request, 'guest/landing.html')


def guest_demo(request: HttpRequest) -> HttpResponse:
    """
    Public interactive demo (no authentication required).
    
    Provides sample data for visitors to try the interface.
    Uses localStorage for persistence during demo session.
    """
    # Sample data for demo - represents typical task structure
    seed = [
        {"id": 1, "text": "Review pull requests", "col": "today", "priority": "High", "done": False},
        {"id": 2, "text": "Refactor auth service", "col": "upcoming", "priority": "Low", "done": False},
        {"id": 3, "text": "Prepare demo slides", "col": "upcoming", "priority": "Medium", "done": False},
        {"id": 4, "text": "Fix logout 405", "col": "done", "priority": "Done", "done": True},
    ]
    return render(request, 'guest/demo.html', {"seed": seed})


def demo(request: HttpRequest) -> HttpResponse:
    """Backward-compatible alias for legacy routes that referenced 'demo'."""
    return guest_demo(request)


@login_required
def home(request: HttpRequest) -> HttpResponse:
    """
    Authenticated application home page.
    
    Shows user dashboard with recent boards, quick actions,
    and overview of productivity features.
    """
    # Get user's recent boards for quick access
    recent_boards = Board.objects.filter(
        owner=request.user,
        is_archived=False
    ).order_by('-updated_at')[:5]
    
    # Get some stats for dashboard
    total_boards = Board.objects.filter(owner=request.user, is_archived=False).count()
    total_tasks = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False
    ).count()
    completed_tasks = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False,
        is_done=True
    ).count()
    
    context = {
        'recent_boards': recent_boards,
        'total_boards': total_boards,
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
    }
    return render(request, 'workspace/home.html', context)


@login_required
def analytics(request: HttpRequest) -> HttpResponse:
    """
    Analytics dashboard with productivity metrics and insights.
    """
    # Calculate date ranges
    today = timezone.now().date()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    # Basic metrics
    total_tasks = Task.objects.filter(board__owner=request.user, is_deleted=False).count()
    completed_tasks = Task.objects.filter(
        board__owner=request.user, 
        is_deleted=False, 
        is_done=True
    ).count()
    
    # Weekly metrics
    tasks_this_week = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False,
        created_at__gte=week_ago
    ).count()
    
    # Completion rate
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    # Calculate trends (simplified)
    completion_trend = 5.2  # Mock data - in real app, calculate vs previous period
    
    # Daily average
    avg_daily_tasks = tasks_this_week / 7 if tasks_this_week > 0 else 0
    
    # Current streak (mock data)
    current_streak = 5
    
    # Peak productivity day
    peak_day = "Tuesday"
    peak_tasks = 8
    
    # Overdue tasks
    overdue_tasks = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False,
        is_done=False,
        due_date__lt=timezone.now()
    ).count()
    
    # High priority pending
    high_priority_pending = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False,
        is_done=False,
        priority='high'
    ).count()
    
    context = {
        'total_tasks': total_tasks,
        'completion_rate': round(completion_rate, 1),
        'completion_trend': completion_trend,
        'tasks_this_week': tasks_this_week,
        'avg_daily_tasks': round(avg_daily_tasks, 1),
        'current_streak': current_streak,
        'peak_day': peak_day,
        'peak_tasks': peak_tasks,
        'overdue_tasks': overdue_tasks,
        'high_priority_pending': high_priority_pending,
    }
    return render(request, 'workspace/analytics.html', context)


@login_required
def team(request: HttpRequest) -> HttpResponse:
    """
    Team collaboration page with member management and shared boards.
    """
    # Get team members (users who share boards with current user)
    shared_boards = Board.objects.filter(
        Q(shared_with=request.user) | Q(owner=request.user)
    ).distinct()
    
    team_members = set()
    for board in shared_boards:
        team_members.add(board.owner)
        team_members.update(board.shared_with.all())
    
    # Remove current user from team members
    team_members.discard(request.user)
    
    # Active collaborations
    active_collaborations = shared_boards.filter(is_archived=False).count()
    
    # Recent activities (mock data)
    recent_activities = [
        {
            'user': request.user,
            'action': 'completed task',
            'target': 'Review pull request',
            'timestamp': timezone.now() - timedelta(hours=2)
        },
        # Add more mock activities as needed
    ]
    
    context = {
        'team_members': list(team_members),
        'shared_boards': shared_boards[:10],  # Limit to 10 for display
        'active_collaborations': active_collaborations,
        'recent_activities': recent_activities,
    }
    return render(request, 'workspace/team.html', context)


@login_required
def templates_gallery(request: HttpRequest) -> HttpResponse:
    """
    Templates gallery with pre-built project templates.
    """
    # In a real app, templates would be stored in database
    # For now, we'll pass template data to the frontend
    return render(request, 'workspace/templates.html')


@login_required
def settings_page(request: HttpRequest) -> HttpResponse:
    """
    Settings page with user preferences and integrations.
    """
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    
    context = {
        'profile': profile,
        'user': request.user,
    }
    return render(request, 'workspace/settings.html', context)


@login_required
def help_page(request: HttpRequest) -> HttpResponse:
    """
    Help and documentation page.
    """
    return render(request, 'workspace/help.html')


@login_required
def profile(request: HttpRequest) -> HttpResponse:
    """
    User profile page with settings and statistics.
    
    Shows user information, preferences, and productivity stats.
    Allows updating profile settings and preferences.
    """
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    
    if request.method == 'POST':
        # Update profile settings
        profile.default_board_type = request.POST.get('default_board_type', profile.default_board_type)
        profile.theme_preference = request.POST.get('theme_preference', profile.theme_preference)
        profile.email_notifications = request.POST.get('email_notifications') == 'on'
        profile.daily_digest = request.POST.get('daily_digest') == 'on'
        profile.deadline_reminders = request.POST.get('deadline_reminders') == 'on'
        profile.keyboard_shortcuts = request.POST.get('keyboard_shortcuts') == 'on'
        profile.auto_save = request.POST.get('auto_save') == 'on'
        profile.save()
        
        messages.success(request, 'Profile settings updated successfully!')
        return redirect('profile')
    
    # Calculate user statistics
    total_boards = Board.objects.filter(owner=request.user, is_archived=False).count()
    archived_boards = Board.objects.filter(owner=request.user, is_archived=True).count()
    
    total_tasks = Task.objects.filter(board__owner=request.user, is_deleted=False).count()
    completed_tasks = Task.objects.filter(board__owner=request.user, is_deleted=False, is_done=True).count()
    pending_tasks = total_tasks - completed_tasks
    
    # Tasks by priority
    urgent_tasks = Task.objects.filter(board__owner=request.user, is_deleted=False, priority='urgent', is_done=False).count()
    high_tasks = Task.objects.filter(board__owner=request.user, is_deleted=False, priority='high', is_done=False).count()
    
    # Recent activity
    recent_tasks = Task.objects.filter(
        board__owner=request.user,
        is_deleted=False
    ).order_by('-updated_at')[:5]
    
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    context = {
        'profile': profile,
        'total_boards': total_boards,
        'archived_boards': archived_boards,
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'pending_tasks': pending_tasks,
        'urgent_tasks': urgent_tasks,
        'high_tasks': high_tasks,
        'recent_tasks': recent_tasks,
        'completion_rate': round(completion_rate, 1),
        'board_types': Board.BOARD_TYPES,
    }
    return render(request, 'workspace/profile.html', context)


@login_required
def boards(request: HttpRequest) -> HttpResponse:
    """
    Boards grid - project chooser and creator interface.
    
    Shows all user's boards with filtering and search options.
    Supports creating new boards and managing existing ones.
    """
    # Get filter parameters
    board_type = request.GET.get('type', '')
    search_query = request.GET.get('q', '')
    show_archived = request.GET.get('archived') == '1'
    
    # Build queryset with filters
    boards_qs = Board.objects.filter(owner=request.user)
    
    if not show_archived:
        boards_qs = boards_qs.filter(is_archived=False)
    
    if board_type:
        boards_qs = boards_qs.filter(board_type=board_type)
    
    if search_query:
        # Sanitize search query to prevent injection
        search_query = search_query.strip()[:100]  # Limit length
        boards_qs = boards_qs.filter(
            title__icontains=search_query
        )
    
    # Order by most recently updated
    boards_qs = boards_qs.order_by('-updated_at')
    
    # Pagination
    paginator = Paginator(boards_qs, 12)  # 12 boards per page
    page_number = request.GET.get('page')
    boards = paginator.get_page(page_number)
    
    # Convert boards to JSON for JavaScript
    boards_json = []
    for board in boards:
        boards_json.append({
            'id': str(board.id),
            'name': board.title,
            'desc': board.description,
            'type': board.board_type,
            'tasks': board.task_stats['total'],
            'created': board.created_at.strftime('%Y-%m-%d'),
        })
    
    context = {
        'boards': boards,
        'boards_json': json.dumps(boards_json),
        'board_types': Board.BOARD_TYPES,
        'current_type': board_type,
        'search_query': search_query,
        'show_archived': show_archived,
    }
    return render(request, 'workspace/boards.html', context)


@login_required
def tidy_tree(request: HttpRequest) -> HttpResponse:
    """
    Tidy Tree view - hierarchical task organization.
    
    Displays tasks in a tree structure with drag-to-indent functionality.
    Supports collapsing/expanding nodes and reordering.
    """
    board_id = request.GET.get('board')
    board = None
    
    # Try to get board by ID if provided and valid UUID
    if board_id:
        try:
            # Validate UUID format
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, TypeError, Board.DoesNotExist):
            # Invalid UUID or board not found, fall back to default
            board = None
    
    # If no valid board found, get user's most recent or create new one
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='tree',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            # Create a default board if none exists
            board = Board.objects.create(
                title="My First Board",
                board_type='tree',
                owner=request.user
            )
    
    # Get tasks for this board in hierarchical order
    tasks = Task.objects.filter(
        board=board,
        is_deleted=False
    ).select_related('parent').order_by('order')
    
    # Convert to hierarchical structure for frontend
    def build_tree_data(tasks_qs) -> List[Dict]:
        """Convert flat task list to nested tree structure."""
        tasks_dict = {task.id: {
            'id': str(task.id),
            'title': task.title,
            'done': task.is_done,
            'collapsed': task.is_collapsed,
            'priority': task.priority,
            'children': []
        } for task in tasks_qs}
        
        root_tasks = []
        for task in tasks_qs:
            task_data = tasks_dict[task.id]
            if task.parent_id and task.parent_id in tasks_dict:
                tasks_dict[task.parent_id]['children'].append(task_data)
            else:
                root_tasks.append(task_data)
        
        return root_tasks
    
    tree_data = build_tree_data(tasks)
    
    # Demo mode fallback
    if request.GET.get("demo") == "1" and not tree_data:
        tree_data = [{
            "id": "demo-root",
            "title": "Project Alpha",
            "done": False,
            "collapsed": False,
            "children": [
                {"id": "demo-1", "title": "Planning", "done": False, "collapsed": False, "children": [
                    {"id": "demo-1-1", "title": "Stakeholder map", "done": False, "collapsed": False, "children": []},
                    {"id": "demo-1-2", "title": "Risks & mitigations", "done": False, "collapsed": False, "children": []}
                ]},
                {"id": "demo-2", "title": "Delivery", "done": False, "collapsed": False, "children": [
                    {"id": "demo-2-1", "title": "API layer", "done": False, "collapsed": False, "children": []},
                    {"id": "demo-2-2", "title": "UI polish", "done": False, "collapsed": False, "children": []}
                ]}
            ]
        }]
    
    context = {
        'board': board,
        'tree_data': json.dumps(tree_data),
        'is_demo': request.GET.get("demo") == "1"
    }
    return render(request, 'workspace/tidy_tree.html', context)


@login_required
def list_view(request: HttpRequest) -> HttpResponse:
    """
    List view - clean, prioritized task list with filtering and sorting.
    
    Displays tasks in a simple list format with priority indicators,
    due dates, and completion status. Supports filtering and sorting.
    """
    board_id = request.GET.get('board')
    board = None
    
    if board_id:
        try:
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, Board.DoesNotExist):
            board = None
    
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='list',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            board = Board.objects.create(
                title="My Task List",
                board_type='list',
                owner=request.user
            )
    
    # Get tasks with filtering options
    tasks = Task.objects.filter(
        board=board,
        is_deleted=False
    ).select_related('parent').order_by('-priority', 'due_date', 'created_at')
    
    context = {
        'board': board,
        'tasks': tasks,
        'priority_choices': Task.PRIORITY_CHOICES,
        'status_choices': Task.STATUS_CHOICES,
        'now': timezone.now(),
    }
    return render(request, 'workspace/list_view.html', context)


@login_required
def calendar_view(request: HttpRequest) -> HttpResponse:
    """
    Calendar view - timeline-based task organization.
    
    Displays tasks on a calendar interface with due dates,
    deadlines, and scheduling capabilities.
    """
    board_id = request.GET.get('board')
    board = None
    
    if board_id:
        try:
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, Board.DoesNotExist):
            board = None
    
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='calendar',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            board = Board.objects.create(
                title="My Calendar",
                board_type='calendar',
                owner=request.user
            )
    
    # Get tasks with due dates for calendar display
    tasks_with_dates = Task.objects.filter(
        board=board,
        is_deleted=False,
        due_date__isnull=False
    ).order_by('due_date')
    
    # Get tasks without dates
    tasks_no_dates = Task.objects.filter(
        board=board,
        is_deleted=False,
        due_date__isnull=True
    ).order_by('-priority', 'created_at')
    
    context = {
        'board': board,
        'tasks_with_dates': tasks_with_dates,
        'tasks_no_dates': tasks_no_dates,
    }
    return render(request, 'workspace/calendar_view.html', context)


@login_required
def dashboard_view(request: HttpRequest) -> HttpResponse:
    """
    Dashboard view - analytics and overview with visual charts.
    
    Provides comprehensive analytics, progress tracking,
    and productivity insights with visual representations.
    """
    board_id = request.GET.get('board')
    board = None
    
    if board_id:
        try:
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, Board.DoesNotExist):
            board = None
    
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='dashboard',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            board = Board.objects.create(
                title="Project Dashboard",
                board_type='dashboard',
                owner=request.user
            )
    
    # Calculate metrics
    total_tasks = Task.objects.filter(board=board, is_deleted=False).count()
    completed_tasks = Task.objects.filter(board=board, is_deleted=False, is_done=True).count()
    pending_tasks = total_tasks - completed_tasks
    
    # Priority breakdown
    priority_stats = {}
    for priority, label in Task.PRIORITY_CHOICES:
        priority_stats[priority] = Task.objects.filter(
            board=board, is_deleted=False, priority=priority, is_done=False
        ).count()
    
    # Status breakdown
    status_stats = {}
    for status, label in Task.STATUS_CHOICES:
        status_stats[status] = Task.objects.filter(
            board=board, is_deleted=False, status=status
        ).count()
    
    # Recent activity
    recent_tasks = Task.objects.filter(
        board=board, is_deleted=False
    ).order_by('-updated_at')[:10]
    
    # Overdue tasks
    overdue_tasks = Task.objects.filter(
        board=board,
        is_deleted=False,
        is_done=False,
        due_date__lt=timezone.now()
    ).count()
    
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    context = {
        'board': board,
        'total_tasks': total_tasks,
        'completed_tasks': completed_tasks,
        'pending_tasks': pending_tasks,
        'completion_rate': round(completion_rate, 1),
        'priority_stats': priority_stats,
        'status_stats': status_stats,
        'recent_tasks': recent_tasks,
        'overdue_tasks': overdue_tasks,
    }
    return render(request, 'workspace/dashboard_view.html', context)


@login_required
def focus_view(request: HttpRequest) -> HttpResponse:
    """
    Focus view - distraction-free single-task focus mode.
    
    Presents one task at a time with timer functionality
    and minimal distractions for deep work sessions.
    """
    board_id = request.GET.get('board')
    board = None
    
    if board_id:
        try:
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, Board.DoesNotExist):
            board = None
    
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='focus',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            board = Board.objects.create(
                title="Focus Session",
                board_type='focus',
                owner=request.user
            )
    
    # Get next task to focus on (highest priority, not done)
    current_task = Task.objects.filter(
        board=board,
        is_deleted=False,
        is_done=False
    ).order_by('-priority', 'due_date', 'created_at').first()
    
    # Get upcoming tasks
    upcoming_tasks = Task.objects.filter(
        board=board,
        is_deleted=False,
        is_done=False
    ).exclude(id=current_task.id if current_task else None).order_by('-priority', 'due_date')[:5]
    
    context = {
        'board': board,
        'current_task': current_task,
        'upcoming_tasks': upcoming_tasks,
    }
    return render(request, 'workspace/focus_view.html', context)


@login_required
def mind_map(request: HttpRequest) -> HttpResponse:
    """
    Mind map view - force-directed graph visualization.
    
    Displays tasks as nodes in a force-directed graph layout.
    Supports dragging nodes and creating connections between tasks.
    """
    board_id = request.GET.get("board", "").strip()
    board = None
    
    # Try to get board by ID if provided and valid UUID
    if board_id:
        try:
            # Validate UUID format
            import uuid
            uuid.UUID(board_id)
            board = Board.objects.get(id=board_id, owner=request.user)
        except (ValueError, Board.DoesNotExist):
            # Invalid UUID or board not found, fall back to default
            board = None
    
    # If no valid board found, get user's most recent or create new one
    if not board:
        board = Board.objects.filter(
            owner=request.user,
            board_type='mindmap',
            is_archived=False
        ).order_by('-updated_at').first()
        
        if not board:
            board = Board.objects.create(
                title="Mind Map Board",
                board_type='mindmap',
                owner=request.user
            )
    
    context = {
        "board": board,
        "board_id": str(board.id)
    }
    return render(request, "workspace/mindmap.html", context)


@login_required
@require_GET
def api_board_tree(request: HttpRequest, board_id: str) -> JsonResponse:
    """
    API endpoint: Get tasks for mind map visualization.
    
    Returns flat list of nodes with positions:
    [{id, title, parent_id, x, y, status, priority}, ...]
    """
    try:
        # Validate UUID format first
        import uuid
        uuid.UUID(board_id)
        board = Board.objects.get(id=board_id, owner=request.user)
    except (ValueError, Board.DoesNotExist):
        return HttpResponseNotFound("Board not found or invalid ID")
    
    # Get all tasks for this board
    tasks = Task.objects.filter(
        board=board,
        is_deleted=False
    ).select_related('parent')
    
    # Convert to format expected by mind map frontend
    nodes = []
    for task in tasks:
        nodes.append({
            "id": str(task.id),
            "title": task.title,
            "parent_id": str(task.parent.id) if task.parent else None,
            "x": float(task.x_position),
            "y": float(task.y_position),
            "status": task.status,
            "priority": task.priority,
            "is_done": task.is_done
        })
    
    # If no tasks exist, provide sample data for new boards
    if not nodes:
        nodes = [
            {"id": "sample-1", "title": "Root topic", "parent_id": None, "x": 0, "y": 0, "status": "todo", "priority": "medium", "is_done": False},
            {"id": "sample-2", "title": "Idea A", "parent_id": "sample-1", "x": 220, "y": -20, "status": "todo", "priority": "high", "is_done": False},
            {"id": "sample-3", "title": "Idea B", "parent_id": "sample-1", "x": -220, "y": 40, "status": "todo", "priority": "medium", "is_done": False},
        ]
    
    return JsonResponse(nodes, safe=False)


@login_required
@require_POST
def api_save_node_pos(request: HttpRequest) -> JsonResponse:
    """
    API endpoint: Save node position after dragging.
    
    Expects JSON: {id, x, y}
    Updates task coordinates in database.
    """
    try:
        payload = json.loads(request.body.decode('utf-8'))
        node_id = payload.get("id")
        x = float(payload.get("x", 0))
        y = float(payload.get("y", 0))
    except (json.JSONDecodeError, ValueError, TypeError):
        return HttpResponseBadRequest("Invalid JSON or coordinates")
    
    if not node_id:
        return HttpResponseBadRequest("Missing node ID")
    
    # Skip sample/demo nodes
    if str(node_id).startswith('sample-') or str(node_id).startswith('demo-'):
        return JsonResponse({"ok": True, "id": node_id, "x": x, "y": y, "demo": True})
    
    try:
        # Update task position
        task = Task.objects.get(
            id=node_id,
            board__owner=request.user  # Security: ensure user owns the task
        )
        task.x_position = x
        task.y_position = y
        task.save(update_fields=['x_position', 'y_position', 'updated_at'])
        
        return JsonResponse({
            "ok": True,
            "id": str(task.id),
            "x": float(task.x_position),
            "y": float(task.y_position)
        })
        
    except Task.DoesNotExist:
        return HttpResponseNotFound("Task not found")
    except Exception as e:
        return HttpResponseBadRequest(f"Error updating position: {str(e)}")


@require_http_methods(["GET", "POST"])
def register(request: HttpRequest) -> HttpResponse:
    """
    User registration view.
    
    Handles account creation with email validation.
    Redirects to login page after successful registration.
    """
    if request.user.is_authenticated:
        return redirect('home')

    form = RegisterForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        messages.success(
            request, 
            f"Welcome {user.username}! Your account has been created. You can now log in."
        )
        return redirect('login')

    return render(request, 'registration/register.html', {'form': form})


# ============================================================================
# API Endpoints for Board Management
# ============================================================================

@login_required
@require_GET
def api_list_boards(request: HttpRequest) -> JsonResponse:
    """
    API endpoint: List user's boards.
    """
    boards = Board.objects.filter(owner=request.user, is_archived=False).order_by('-updated_at')
    
    boards_data = []
    for board in boards:
        boards_data.append({
            'id': str(board.id),
            'name': board.title,
            'desc': board.description,
            'type': board.board_type,
            'tasks': board.task_stats['total'],
            'created': board.created_at.strftime('%Y-%m-%d'),
            'updated': board.updated_at.isoformat()
        })
    
    return JsonResponse(boards_data, safe=False)


@login_required
@require_POST
def api_create_board(request: HttpRequest) -> JsonResponse:
    """
    API endpoint: Create a new board.
    """
    try:
        payload = json.loads(request.body.decode('utf-8'))
        title = payload.get('title', '').strip()
        description = payload.get('description', '').strip()
        board_type = payload.get('board_type', 'list')
        
        if not title:
            return HttpResponseBadRequest("Title is required")
        
        board = Board.objects.create(
            title=title,
            description=description,
            board_type=board_type,
            owner=request.user
        )
        
        return JsonResponse({
            'id': str(board.id),
            'name': board.title,
            'desc': board.description,
            'type': board.board_type,
            'tasks': 0,
            'created': board.created_at.strftime('%Y-%m-%d'),
            'updated': board.updated_at.isoformat()
        })
        
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON")
    except Exception as e:
        return HttpResponseBadRequest(f"Error creating board: {str(e)}")


@login_required
@require_POST
def api_update_board(request: HttpRequest, board_id: str) -> JsonResponse:
    """
    API endpoint: Update an existing board.
    """
    try:
        board = get_object_or_404(Board, id=board_id, owner=request.user)
        payload = json.loads(request.body.decode('utf-8'))
        
        if 'title' in payload:
            board.title = payload['title'].strip()
        if 'description' in payload:
            board.description = payload['description'].strip()
        if 'board_type' in payload:
            board.board_type = payload['board_type']
        
        board.save()
        
        return JsonResponse({
            'id': str(board.id),
            'name': board.title,
            'desc': board.description,
            'type': board.board_type,
            'tasks': board.task_stats['total'],
            'created': board.created_at.strftime('%Y-%m-%d'),
            'updated': board.updated_at.isoformat()
        })
        
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON")
    except Exception as e:
        return HttpResponseBadRequest(f"Error updating board: {str(e)}")


@login_required
@require_POST
def api_delete_board(request: HttpRequest, board_id: str) -> JsonResponse:
    """
    API endpoint: Delete a board.
    """
    try:
        board = get_object_or_404(Board, id=board_id, owner=request.user)
        board.is_archived = True
        board.save()
        
        return JsonResponse({'ok': True, 'id': str(board.id)})
        
    except Exception as e:
        return HttpResponseBadRequest(f"Error deleting board: {str(e)}")


# ============================================================================
# API Endpoints for Task Management
# ============================================================================

@login_required
@require_POST
def api_create_task(request: HttpRequest) -> JsonResponse:
    """
    API endpoint: Create a new task.
    
    Expects JSON: {board_id, title, parent_id?, priority?, status?}
    """
    try:
        payload = json.loads(request.body.decode('utf-8'))
        board_id = payload.get('board_id')
        title = payload.get('title', '').strip()
        parent_id = payload.get('parent_id')
        
        if not board_id or not title:
            return HttpResponseBadRequest("Missing board_id or title")
        
        # Verify board ownership
        try:
            import uuid
            uuid.UUID(board_id)
            board = get_object_or_404(Board, id=board_id, owner=request.user)
        except ValueError:
            return HttpResponseBadRequest("Invalid board ID format")
        
        # Create task
        task_data = {
            'board': board,
            'title': title,
            'priority': payload.get('priority', 'medium'),
            'status': payload.get('status', 'todo'),
        }
        
        if parent_id:
            parent_task = get_object_or_404(Task, id=parent_id, board=board)
            task_data['parent'] = parent_task
        
        task = Task.objects.create(**task_data)
        
        return JsonResponse({
            'ok': True,
            'task': {
                'id': str(task.id),
                'title': task.title,
                'status': task.status,
                'priority': task.priority,
                'is_done': task.is_done,
                'parent_id': str(task.parent.id) if task.parent else None
            }
        })
        
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON")
    except Exception as e:
        return HttpResponseBadRequest(f"Error creating task: {str(e)}")


@login_required
@require_POST
def api_update_task(request: HttpRequest, task_id: str) -> JsonResponse:
    """
    API endpoint: Update an existing task.
    
    Expects JSON with fields to update: {title?, status?, priority?, is_done?}
    """
    try:
        task = get_object_or_404(
            Task,
            id=task_id,
            board__owner=request.user,
            is_deleted=False
        )
        
        payload = json.loads(request.body.decode('utf-8'))
        
        # Update allowed fields
        if 'title' in payload:
            task.title = payload['title'].strip()
        if 'status' in payload:
            task.status = payload['status']
        if 'priority' in payload:
            task.priority = payload['priority']
        if 'is_done' in payload:
            task.is_done = bool(payload['is_done'])
        if 'notes' in payload:
            task.notes = payload['notes']
        
        task.save()
        
        return JsonResponse({
            'ok': True,
            'task': {
                'id': str(task.id),
                'title': task.title,
                'status': task.status,
                'priority': task.priority,
                'is_done': task.is_done,
                'notes': task.notes
            }
        })
        
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON")
    except Exception as e:
        return HttpResponseBadRequest(f"Error updating task: {str(e)}")


@login_required
@require_POST
def api_delete_task(request: HttpRequest, task_id: str) -> JsonResponse:
    """
    API endpoint: Soft delete a task.
    
    Marks task as deleted instead of removing from database.
    """
    try:
        task = get_object_or_404(
            Task,
            id=task_id,
            board__owner=request.user,
            is_deleted=False
        )
        
        task.is_deleted = True
        task.save(update_fields=['is_deleted', 'updated_at'])
        
        return JsonResponse({'ok': True, 'id': str(task.id)})
        
    except Exception as e:
        return HttpResponseBadRequest(f"Error deleting task: {str(e)}")


# ============================================================================
# Error Handlers
# ============================================================================

def error_404(request: HttpRequest, exception) -> HttpResponse:
    """404 Not Found handler."""
    ctx: Dict[str, Any] = {
        "code": 404,
        "title": "Page not found",
        "message": "The page you’re looking for doesn’t exist or has been moved."
    }
    return render(request, "errors/error.html", ctx, status=404)


def error_500(request: HttpRequest) -> HttpResponse:
    """500 Internal Server Error handler."""
    ctx = {
        "code": 500,
        "title": "Something went wrong",
        "message": "An unexpected error occurred on the server. Please try again later."
    }
    return render(request, "errors/error.html", ctx, status=500)


def error_403(request: HttpRequest, exception) -> HttpResponse:
    """403 Forbidden handler."""
    ctx = {
        "code": 403,
        "title": "Access denied",
        "message": "You don’t have permission to view this page."
    }
    return render(request, "errors/error.html", ctx, status=403)


def error_400(request: HttpRequest, exception) -> HttpResponse:
    """400 Bad Request handler."""
    ctx = {
        "code": 400,
        "title": "Bad request",
        "message": "The request could not be understood by the server."
    }
    return render(request, "errors/error.html", ctx, status=400)

"""URL configuration for the core application.

Defines all URL patterns for:
- Public pages (landing, demo)
- Authentication (login, register, password reset)
- Authenticated workspace (home, boards, views)
- API endpoints for dynamic functionality
"""

from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    # ========================================================================
    # Public Pages (No Authentication Required)
    # ========================================================================
    path('', views.landing, name='landing'),
    path('demo/', views.guest_demo, name='guest_demo'),
    
    # ========================================================================
    # Authentication URLs
    # ========================================================================
    path('register/', views.register, name='register'),
    path('login/', auth_views.LoginView.as_view(
        template_name='registration/login.html'
    ), name='login'),
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),
    
    # Password Reset Flow
    path('password-reset/', auth_views.PasswordResetView.as_view(
        template_name='registration/password_reset_form.html'
    ), name='password_reset'),
    path('password-reset/done/', auth_views.PasswordResetDoneView.as_view(
        template_name='registration/password_reset_done.html'
    ), name='password_reset_done'),
    path('reset/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(
        template_name='registration/password_reset_confirm.html'
    ), name='password_reset_confirm'),
    path('reset/done/', auth_views.PasswordResetCompleteView.as_view(
        template_name='registration/password_reset_complete.html'
    ), name='password_reset_complete'),
    
    # Password Change (for authenticated users)
    path('password-change/', auth_views.PasswordChangeView.as_view(
        template_name='registration/password_change_form.html'
    ), name='password_change'),
    path('password-change/done/', auth_views.PasswordChangeDoneView.as_view(
        template_name='registration/password_change_done.html'
    ), name='password_change_done'),
    
    # ========================================================================
    # Authenticated Workspace
    # ========================================================================
    path('home/', views.home, name='home'),
    path('profile/', views.profile, name='profile'),
    path('boards/', views.boards, name='boards'),
    
    # Different View Types
    path('boards/tidy/', views.tidy_tree, name='tidy_tree'),
    path('boards/mind/', views.mind_map, name='mind_map'),
    path('boards/list/', views.list_view, name='list_view'),
    path('boards/calendar/', views.calendar_view, name='calendar_view'),
    path('boards/dashboard/', views.dashboard_view, name='dashboard_view'),
    path('boards/focus/', views.focus_view, name='focus_view'),
    
    # New Pages
    path('analytics/', views.analytics, name='analytics'),
    path('team/', views.team, name='team'),
    path('templates/', views.templates_gallery, name='templates'),
    path('settings/', views.settings_page, name='settings'),
    path('help/', views.help_page, name='help'),
    
    # ========================================================================
    # API Endpoints
    # ========================================================================
    
    # Mind Map API
    path('api/boards/<str:board_id>/tree/', views.api_board_tree, name='api_board_tree'),
    path('api/save-node-pos/', views.api_save_node_pos, name='api_save_node_pos'),
    
    # Board Management API
    path('api/boards/', views.api_list_boards, name='api_list_boards'),
    path('api/boards/create/', views.api_create_board, name='api_create_board'),
    path('api/boards/<str:board_id>/update/', views.api_update_board, name='api_update_board'),
    path('api/boards/<str:board_id>/delete/', views.api_delete_board, name='api_delete_board'),
    
    # Task Management API
    path('api/tasks/create/', views.api_create_task, name='api_create_task'),
    path('api/tasks/<str:task_id>/update/', views.api_update_task, name='api_update_task'),
    path('api/tasks/<str:task_id>/delete/', views.api_delete_task, name='api_delete_task'),
]

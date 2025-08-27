from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    # Guest pages
    path('', views.landing, name='landing'),
    path('demo/', views.guest_demo, name='guest_demo'),

    # App (authenticated)
    path('home/', views.home, name='home'),
    path('boards/', views.boards, name='boards'),

    # NEW: standalone Tidy Tree playground (no DB yet)
    # reason: allow building/validating the UX before persistence
    path('boards/tidy/', views.tidy_tree, name='tidy_tree'),

    # Auth
    path('login/',  auth_views.LoginView.as_view(template_name='registration/login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),
    path('register/', views.register, name='register'),

    path('password-reset/',
         auth_views.PasswordResetView.as_view(template_name='registration/password_reset_form.html'),
         name='password_reset'),
    path('password-reset/done/',
         auth_views.PasswordResetDoneView.as_view(template_name='registration/password_reset_done.html'),
         name='password_reset_done'),
    path('reset/<uidb64>/<token>/',
         auth_views.PasswordResetConfirmView.as_view(template_name='registration/password_reset_confirm.html'),
         name='password_reset_confirm'),
    path('reset/done/',
         auth_views.PasswordResetCompleteView.as_view(template_name='registration/password_reset_complete.html'),
         name='password_reset_complete'),

    path('password-change/',
         auth_views.PasswordChangeView.as_view(template_name='registration/password_change_form.html'),
         name='password_change'),
    path('password-change/done/',
         auth_views.PasswordChangeDoneView.as_view(template_name='registration/password_change_done.html'),
         name='password_change_done'),
]

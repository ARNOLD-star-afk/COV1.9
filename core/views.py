from typing import Any, Dict
from django.contrib import messages
from django.http import HttpRequest, HttpResponse
from django.shortcuts import render, redirect
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required

from .forms import RegisterForm


def landing(request: HttpRequest) -> HttpResponse:
    """
    Public landing page for guests.
    If the user is already authenticated, redirect to the authenticated home.
    """
    if request.user.is_authenticated:
        return redirect('home')
    # Template path: templates/guest/landing.html
    return render(request, 'guest/landing.html')


def guest_demo(request: HttpRequest) -> HttpResponse:
    """
    Public interactive demo (no authentication required).
    Uses client-side localStorage; server sends optional seed data.
    """
    seed = [
        {"id": 1, "text": "Review pull requests", "col": "today", "priority": "High", "done": False},
        {"id": 2, "text": "Refactor auth service", "col": "upcoming", "priority": "Low", "done": False},
        {"id": 3, "text": "Prepare demo slides", "col": "upcoming", "priority": "Medium", "done": False},
        {"id": 4, "text": "Fix logout 405", "col": "done", "priority": "Done", "done": True},
    ]
    # Template path: templates/guest/demo.html
    return render(request, 'guest/demo.html', {"seed": seed})


def demo(request: HttpRequest) -> HttpResponse:
    """
    Backward-compatible alias for legacy routes that referenced 'demo'.
    """
    return guest_demo(request)


@login_required
def home(request: HttpRequest) -> HttpResponse:
    """
    Authenticated application home (after successful sign-in).
    """
    return render(request, 'workspace/home.html')


@login_required
def boards(request: HttpRequest) -> HttpResponse:
    """
    Authenticated page with the boards grid (project chooser/creator).
    For now, data is client-side; later we'll wire this to the DB/API.
    """
    return render(request, 'workspace/boards.html')


@require_http_methods(["GET", "POST"])
def register(request: HttpRequest) -> HttpResponse:
    """
    User sign-up view. Does not auto-login on success; redirects to login page.
    """
    if request.user.is_authenticated:
        return redirect('home')

    form = RegisterForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Account created. You can now log in.")
        return redirect('login')

    return render(request, 'registration/register.html', {'form': form})


# ---------------- Error handlers ----------------

def error_404(request: HttpRequest, exception) -> HttpResponse:
    """
    404 Not Found handler.
    """
    ctx: Dict[str, Any] = {
        "code": 404,
        "title": "Page not found",
        "message": "The page you’re looking for doesn’t exist or has been moved."
    }
    return render(request, "errors/error.html", ctx, status=404)


def error_500(request: HttpRequest) -> HttpResponse:
    """
    500 Internal Server Error handler.
    """
    ctx = {
        "code": 500,
        "title": "Something went wrong",
        "message": "An unexpected error occurred on the server. Please try again later."
    }
    return render(request, "errors/error.html", ctx, status=500)


def error_403(request: HttpRequest, exception) -> HttpResponse:
    """
    403 Forbidden handler.
    """
    ctx = {
        "code": 403,
        "title": "Access denied",
        "message": "You don’t have permission to view this page."
    }
    return render(request, "errors/error.html", ctx, status=403)


def error_400(request: HttpRequest, exception) -> HttpResponse:
    """
    400 Bad Request handler.
    """
    ctx = {
        "code": 400,
        "title": "Bad request",
        "message": "The request could not be understood by the server."
    }
    return render(request, "errors/error.html", ctx, status=400)

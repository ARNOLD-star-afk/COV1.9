# views.py
import json
from typing import Any, Dict

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.http import (
    HttpRequest, HttpResponse, JsonResponse, HttpResponseBadRequest
)
from django.shortcuts import render, redirect
from django.views.decorators.http import require_http_methods, require_GET, require_POST
from django.views.decorators.csrf import csrf_exempt

from .forms import RegisterForm


def landing(request: HttpRequest) -> HttpResponse:
    """
    Public landing page for guests.
    Reason: keep unauthenticated users on marketing page; redirect signed-in to app.
    """
    if request.user.is_authenticated:
        return redirect('home')
    return render(request, 'guest/landing.html')


def guest_demo(request: HttpRequest) -> HttpResponse:
    """
    Public interactive demo (no authentication).
    Reason: showcase UI quickly; client uses localStorage, server only seeds data.
    """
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
    """Authenticated application home (after successful sign-in)."""
    return render(request, 'workspace/home.html')


@login_required
def boards(request: HttpRequest) -> HttpResponse:
    """
    Boards grid (project chooser/creator).
    Reason: currently client-side only; DB wiring will be added later.
    """
    return render(request, 'workspace/boards.html')


@login_required
def tidy_tree(request: HttpRequest) -> HttpResponse:
    """
    Tidy Tree view (hierarchical to-do) — **new v2**.
    - Server optionally provides a small JSON seed for first render.
    - Client handles all interactions + persistence via localStorage.
    - Later we can switch to a REST endpoint without touching the UI.
    """
    seed = None
    if request.GET.get("demo") == "1":
        seed = {
            "id": "root-1",
            "title": "Project Alpha",
            "done": False,
            "collapsed": False,
            "children": [
                {"id": "a1", "title": "Planning", "done": False, "collapsed": False, "children": [
                    {"id": "a1-1", "title": "Stakeholder map", "done": False, "collapsed": False, "children": []},
                    {"id": "a1-2", "title": "Risks & mitigations", "done": False, "collapsed": False, "children": []}
                ]},
                {"id": "a2", "title": "Delivery", "done": False, "collapsed": False, "children": [
                    {"id": "a2-1", "title": "API layer", "done": False, "collapsed": False, "children": []},
                    {"id": "a2-2", "title": "UI polish", "done": False, "collapsed": False, "children": []}
                ]}
            ]
        }

    ctx = {"seed_json": json.dumps(seed) if seed else ""}
    return render(request, 'workspace/tidy_tree.html', ctx)


# ---------- NEW: Mind map page + lightweight API ----------

@login_required
def mind_map(request: HttpRequest) -> HttpResponse:
    """
    Mind map (force-directed) view.
    board_id может быть любым строковым идентификатором (uuid, timestamp и т.п.).
    """
    board_raw = request.GET.get("board", "").strip()
    board_id = board_raw or "1"  # строка, не приводим к int
    ctx = {"board_id": board_id}
    return render(request, "workspace/mindmap.html", ctx)


@login_required
@require_GET
def api_board_tree(request: HttpRequest, board_id: str) -> JsonResponse:
    """
    Возвращает плоский список узлов для mind map:
    [{id, title, parent_id, x, y}, ...]
    Сейчас — мок. Позже подключишься к БД.
    """
    # board_id доступен как строка; при необходимости можно использовать его для выбора данных.
    sample = [
        {"id": 1, "title": "Root topic", "parent_id": None, "x": 0,   "y": 0},
        {"id": 2, "title": "Idea A",    "parent_id": 1,    "x": 220, "y": -20},
        {"id": 3, "title": "Idea B",    "parent_id": 1,    "x": -220,"y":  40},
        {"id": 4, "title": "Sub-idea",  "parent_id": 2,    "x": 360, "y": -40},
    ]
    return JsonResponse(sample, safe=False)


@login_required
@csrf_exempt   # упростим первый шаг; если хочешь CSRF — снимай и добавь заголовок X-CSRFToken в fetch
@require_POST
def api_save_node_pos(request: HttpRequest) -> JsonResponse:
    """
    Сохраняет координаты узла после перетаскивания.
    Expect JSON: {id, x, y}
    """
    try:
        payload = json.loads(request.body.decode('utf-8'))
        node_id = payload.get("id")
        x = float(payload.get("x"))
        y = float(payload.get("y"))
    except Exception:
        return HttpResponseBadRequest("Invalid JSON")

    # TODO: когда подключишься к БД:
    # Task.objects.filter(pk=node_id).update(x=x, y=y)

    return JsonResponse({"ok": True, "id": node_id, "x": x, "y": y})


@require_http_methods(["GET", "POST"])
def register(request: HttpRequest) -> HttpResponse:
    """
    User sign-up view. Reason: create account; do not auto-login; redirect to login.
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

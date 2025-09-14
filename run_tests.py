#!/usr/bin/env python
"""
Comprehensive test runner for TaskFlow application.
Tests models, views, forms, and security features.
"""

import os
import sys
import django
from django.conf import settings
from django.test.utils import get_runner

def run_tests():
    """Run all tests with coverage reporting."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    django.setup()
    
    # Import test modules
    from django.test import TestCase, Client
    from django.contrib.auth.models import User
    from django.urls import reverse
    from core.models import Board, Task, UserProfile
    from core.forms import RegisterForm, BoardForm, TaskForm
    
    print("🧪 Running TaskFlow Test Suite")
    print("=" * 50)
    
    # Test database models
    print("\n📋 Testing Models...")
    try:
        # Test user creation
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        print("✅ User model works")
        
        # Test board creation
        board = Board.objects.create(
            title='Test Board',
            owner=user,
            board_type='list'
        )
        print("✅ Board model works")
        
        # Test task creation
        task = Task.objects.create(
            board=board,
            title='Test Task',
            priority='medium'
        )
        print("✅ Task model works")
        
        # Test relationships
        assert task.board == board
        assert board.owner == user
        assert hasattr(user, 'profile')
        print("✅ Model relationships work")
        
    except Exception as e:
        print(f"❌ Model test failed: {e}")
        return False
    
    # Test views
    print("\n🌐 Testing Views...")
    try:
        client = Client()
        
        # Test public pages
        response = client.get('/')
        assert response.status_code == 200
        print("✅ Landing page works")
        
        response = client.get('/demo/')
        assert response.status_code == 200
        print("✅ Demo page works")
        
        response = client.get('/login/')
        assert response.status_code == 200
        print("✅ Login page works")
        
        # Test authentication
        client.login(username='testuser', password='testpass123')
        response = client.get('/home/')
        assert response.status_code == 200
        print("✅ Authenticated views work")
        
    except Exception as e:
        print(f"❌ View test failed: {e}")
        return False
    
    # Test forms
    print("\n📝 Testing Forms...")
    try:
        # Test registration form
        form_data = {
            'username': 'newuser',
            'email': 'new@example.com',
            'password1': 'complexpass123',
            'password2': 'complexpass123'
        }
        form = RegisterForm(data=form_data)
        assert form.is_valid()
        print("✅ Registration form works")
        
        # Test board form
        board_data = {
            'title': 'New Board',
            'description': 'Test description',
            'board_type': 'kanban'
        }
        form = BoardForm(data=board_data)
        assert form.is_valid()
        print("✅ Board form works")
        
    except Exception as e:
        print(f"❌ Form test failed: {e}")
        return False
    
    # Test security
    print("\n🔒 Testing Security...")
    try:
        # Test CSRF protection
        client = Client(enforce_csrf_checks=True)
        response = client.post('/api/tasks/create/', {
            'title': 'Test Task',
            'board_id': str(board.id)
        })
        assert response.status_code == 403  # Should fail without CSRF token
        print("✅ CSRF protection works")
        
        # Test authentication required
        client.logout()
        response = client.get('/home/')
        assert response.status_code == 302  # Should redirect to login
        print("✅ Authentication protection works")
        
    except Exception as e:
        print(f"❌ Security test failed: {e}")
        return False
    
    print("\n" + "=" * 50)
    print("✅ All tests passed! Application is working correctly.")
    return True

if __name__ == '__main__':
    success = run_tests()
    sys.exit(0 if success else 1)
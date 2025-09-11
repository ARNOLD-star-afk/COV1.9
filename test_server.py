#!/usr/bin/env python
"""
Simple test script to verify the Django server is working correctly.
Run this to check if your changes are being served properly.
"""

import os
import sys
import django
from django.conf import settings
from django.test.utils import get_runner

if __name__ == "__main__":
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    django.setup()
    
    # Test basic imports
    try:
        from core.models import Board, Task, UserProfile
        from core.views import home, profile, boards
        print("✅ All models and views imported successfully")
    except ImportError as e:
        print(f"❌ Import error: {e}")
        sys.exit(1)
    
    # Test URL configuration
    try:
        from django.urls import reverse
        urls_to_test = ['landing', 'login', 'register', 'home', 'profile', 'boards']
        for url_name in urls_to_test:
            try:
                reverse(url_name)
                print(f"✅ URL '{url_name}' configured correctly")
            except Exception as e:
                print(f"❌ URL '{url_name}' error: {e}")
    except Exception as e:
        print(f"❌ URL configuration error: {e}")
    
    # Test static files
    import os
    static_files = [
        'static/css/theme.css',
        'static/js/csrf.js',
        'templates/base.html'
    ]
    
    for file_path in static_files:
        if os.path.exists(file_path):
            print(f"✅ File '{file_path}' exists")
        else:
            print(f"❌ File '{file_path}' missing")
    
    print("\n🚀 Server should be ready! Run: python manage.py runserver")
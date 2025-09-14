#!/usr/bin/env python
"""
Startup script with comprehensive error checking and setup validation.
Run this before starting the server to ensure everything is configured correctly.
"""

import os
import sys
import subprocess
from pathlib import Path

def check_python_version():
    """Check if Python version is compatible."""
    if sys.version_info < (3, 8):
        print("❌ Python 3.8+ is required")
        return False
    print(f"✅ Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")
    return True

def check_virtual_environment():
    """Check if running in virtual environment."""
    if hasattr(sys, 'real_prefix') or (hasattr(sys, 'base_prefix') and sys.base_prefix != sys.prefix):
        print("✅ Virtual environment detected")
        return True
    print("⚠️  Not running in virtual environment (recommended)")
    return True

def check_dependencies():
    """Check if all required packages are installed."""
    try:
        import django
        print(f"✅ Django {django.get_version()}")
        
        # Check other critical imports
        from django.core.management import execute_from_command_line
        from core.models import Board, Task, UserProfile
        print("✅ All dependencies installed")
        return True
    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("Run: pip install -r requirements.txt")
        return False

def check_database():
    """Check database connectivity and migrations."""
    try:
        os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
        import django
        django.setup()
        
        from django.db import connection
        from django.core.management import call_command
        from django.db.migrations.executor import MigrationExecutor
        
        # Test database connection
        connection.ensure_connection()
        print("✅ Database connection successful")
        
        # Check for pending migrations
        executor = MigrationExecutor(connection)
        plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
        
        if plan:
            print(f"⚠️  {len(plan)} pending migrations found")
            response = input("Apply migrations now? (y/N): ")
            if response.lower() == 'y':
                call_command('migrate', verbosity=0)
                print("✅ Migrations applied")
            else:
                print("⚠️  Remember to run: python manage.py migrate")
        else:
            print("✅ No pending migrations")
        
        return True
    except Exception as e:
        print(f"❌ Database error: {e}")
        return False

def check_static_files():
    """Check if static files are properly configured."""
    static_dirs = [
        Path('static'),
        Path('templates'),
        Path('static/css/theme.css'),
        Path('static/js'),
    ]
    
    missing_files = []
    for path in static_dirs:
        if not path.exists():
            missing_files.append(str(path))
    
    if missing_files:
        print(f"❌ Missing static files: {', '.join(missing_files)}")
        return False
    
    print("✅ Static files found")
    return True

def check_environment():
    """Check environment configuration."""
    env_file = Path('.env')
    if env_file.exists():
        print("✅ .env file found")
    else:
        print("⚠️  .env file not found (using defaults)")
    
    # Check critical settings
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    import django
    django.setup()
    from django.conf import settings
    
    if settings.DEBUG:
        print("⚠️  DEBUG=True (development mode)")
    else:
        print("✅ DEBUG=False (production mode)")
    
    if 'django-insecure' in settings.SECRET_KEY:
        print("⚠️  Using default SECRET_KEY (change for production)")
    else:
        print("✅ Custom SECRET_KEY configured")
    
    return True

def create_superuser():
    """Prompt to create superuser if none exists."""
    try:
        from django.contrib.auth.models import User
        if not User.objects.filter(is_superuser=True).exists():
            print("⚠️  No superuser found")
            response = input("Create superuser now? (y/N): ")
            if response.lower() == 'y':
                from django.core.management import call_command
                call_command('createsuperuser')
                print("✅ Superuser created")
        else:
            print("✅ Superuser exists")
        return True
    except Exception as e:
        print(f"❌ Superuser check failed: {e}")
        return False

def main():
    """Run all checks and setup tasks."""
    print("🚀 TaskFlow Startup Check")
    print("=" * 40)
    
    checks = [
        ("Python Version", check_python_version),
        ("Virtual Environment", check_virtual_environment),
        ("Dependencies", check_dependencies),
        ("Database", check_database),
        ("Static Files", check_static_files),
        ("Environment", check_environment),
        ("Superuser", create_superuser),
    ]
    
    failed_checks = []
    
    for name, check_func in checks:
        print(f"\n📋 Checking {name}...")
        try:
            if not check_func():
                failed_checks.append(name)
        except Exception as e:
            print(f"❌ {name} check failed: {e}")
            failed_checks.append(name)
    
    print("\n" + "=" * 40)
    
    if failed_checks:
        print(f"❌ {len(failed_checks)} checks failed: {', '.join(failed_checks)}")
        print("Please fix the issues above before starting the server.")
        return False
    else:
        print("✅ All checks passed! Ready to start server.")
        print("\nRun: python manage.py runserver")
        return True

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
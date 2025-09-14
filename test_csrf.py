#!/usr/bin/env python
"""
Simple script to test CSRF functionality
"""
import os
import django
from django.conf import settings

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import Client
from django.urls import reverse

def test_csrf():
    client = Client()
    
    # Get login page
    response = client.get(reverse('login'))
    print(f"Login page status: {response.status_code}")
    
    # Check if CSRF token is in the response
    if 'csrfmiddlewaretoken' in response.content.decode():
        print("✅ CSRF token found in login page")
    else:
        print("❌ CSRF token NOT found in login page")
    
    # Test form submission with CSRF
    csrf_token = client.cookies['csrftoken'].value if 'csrftoken' in client.cookies else None
    print(f"CSRF token from cookies: {csrf_token}")

if __name__ == '__main__':
    test_csrf()
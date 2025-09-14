"""
Management command to clear all sessions (fixes CSRF issues)
"""

from django.core.management.base import BaseCommand
from django.contrib.sessions.models import Session


class Command(BaseCommand):
    help = 'Clear all sessions to fix CSRF issues'

    def handle(self, *args, **options):
        count = Session.objects.count()
        Session.objects.all().delete()
        self.stdout.write(
            self.style.SUCCESS(f'Cleared {count} sessions')
        )
"""
Management command to ensure all users have proper profiles.
"""

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from core.models import UserProfile


class Command(BaseCommand):
    help = 'Ensure all users have UserProfile objects'

    def handle(self, *args, **options):
        users_without_profiles = User.objects.filter(profile__isnull=True)
        created_count = 0
        
        for user in users_without_profiles:
            UserProfile.objects.create(user=user)
            created_count += 1
            self.stdout.write(f'Created profile for user: {user.username}')
        
        if created_count == 0:
            self.stdout.write(
                self.style.SUCCESS('All users already have profiles')
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(f'Created {created_count} user profiles')
            )
"""
Management command to send daily digest emails to users.

Usage:
    python manage.py send_daily_digest
    python manage.py send_daily_digest --dry-run
    python manage.py send_daily_digest --user-id 123
"""

from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import User
from django.utils import timezone
from core.utils import send_daily_digest_email


class Command(BaseCommand):
    help = 'Send daily digest emails to users who have opted in'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be sent without actually sending emails',
        )
        parser.add_argument(
            '--user-id',
            type=int,
            help='Send digest to specific user ID only',
        )

    def handle(self, *args, **options):
        """Execute the command."""
        dry_run = options['dry_run']
        user_id = options['user_id']
        
        # Get users who should receive daily digest
        users_qs = User.objects.filter(
            profile__daily_digest=True,
            profile__email_notifications=True,
            is_active=True
        ).select_related('profile')
        
        if user_id:
            users_qs = users_qs.filter(id=user_id)
            if not users_qs.exists():
                raise CommandError(f'User with ID {user_id} not found or not eligible for digest')
        
        total_users = users_qs.count()
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(f'DRY RUN: Would send daily digest to {total_users} users')
            )
            for user in users_qs:
                self.stdout.write(f'  - {user.username} ({user.email})')
            return
        
        if total_users == 0:
            self.stdout.write(
                self.style.WARNING('No users found who are eligible for daily digest')
            )
            return
        
        self.stdout.write(f'Sending daily digest to {total_users} users...')
        
        sent_count = 0
        failed_count = 0
        
        for user in users_qs:
            try:
                if send_daily_digest_email(user):
                    sent_count += 1
                    self.stdout.write(f'✓ Sent to {user.username}')
                else:
                    failed_count += 1
                    self.stdout.write(
                        self.style.WARNING(f'✗ Skipped {user.username} (no digest needed)')
                    )
            except Exception as e:
                failed_count += 1
                self.stdout.write(
                    self.style.ERROR(f'✗ Failed to send to {user.username}: {e}')
                )
        
        # Summary
        self.stdout.write(
            self.style.SUCCESS(
                f'\nDaily digest summary:\n'
                f'  Sent: {sent_count}\n'
                f'  Failed/Skipped: {failed_count}\n'
                f'  Total: {total_users}'
            )
        )
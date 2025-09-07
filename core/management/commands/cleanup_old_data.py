"""
Management command to clean up old deleted tasks and archived boards.

Usage:
    python manage.py cleanup_old_data
    python manage.py cleanup_old_data --days 60
    python manage.py cleanup_old_data --dry-run
"""

from django.core.management.base import BaseCommand
from core.utils import clean_old_data


class Command(BaseCommand):
    help = 'Clean up old deleted tasks and archived boards'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=90,
            help='Number of days after which to permanently delete data (default: 90)',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be deleted without actually deleting',
        )

    def handle(self, *args, **options):
        """Execute the command."""
        days_old = options['days']
        dry_run = options['dry_run']
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would clean up data older than {days_old} days'
                )
            )
            # TODO: Add dry-run logic to show what would be deleted
            return
        
        self.stdout.write(f'Cleaning up data older than {days_old} days...')
        
        try:
            stats = clean_old_data(days_old)
            
            self.stdout.write(
                self.style.SUCCESS(
                    f'Cleanup completed:\n'
                    f'  Tasks permanently deleted: {stats["tasks_deleted"]}\n'
                    f'  Boards permanently deleted: {stats["boards_deleted"]}\n'
                    f'  Cutoff date: {stats["cutoff_date"]}'
                )
            )
            
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Cleanup failed: {e}')
            )
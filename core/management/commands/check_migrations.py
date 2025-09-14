"""
Management command to check for pending migrations.
"""

from django.core.management.base import BaseCommand
from django.core.management import call_command
from django.db import connection
from django.db.migrations.executor import MigrationExecutor


class Command(BaseCommand):
    help = 'Check for pending migrations and optionally apply them'

    def add_arguments(self, parser):
        parser.add_argument(
            '--apply',
            action='store_true',
            help='Apply pending migrations automatically',
        )

    def handle(self, *args, **options):
        executor = MigrationExecutor(connection)
        plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
        
        if plan:
            self.stdout.write(
                self.style.WARNING(f'Found {len(plan)} pending migrations:')
            )
            for migration, backwards in plan:
                self.stdout.write(f'  - {migration}')
            
            if options['apply']:
                self.stdout.write('Applying migrations...')
                call_command('migrate', verbosity=1)
                self.stdout.write(
                    self.style.SUCCESS('All migrations applied successfully!')
                )
            else:
                self.stdout.write(
                    self.style.WARNING(
                        'Run "python manage.py migrate" to apply these migrations.'
                    )
                )
        else:
            self.stdout.write(
                self.style.SUCCESS('No pending migrations found.')
            )
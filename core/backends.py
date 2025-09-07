"""Custom authentication backends for the To-Do application.

Provides flexible authentication options:
- Login with username OR email
- Case-insensitive email matching
- Proper security checks
"""

from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model
from django.db.models import Q

UserModel = get_user_model()


class EmailOrUsernameModelBackend(ModelBackend):
    """
    Custom authentication backend that allows users to login with either:
    - Their username + password
    - Their email address + password
    
    Email matching is case-insensitive for better user experience.
    """
    
    def authenticate(self, request, username=None, password=None, **kwargs):
        """
        Authenticate user with username or email.
        
        Args:
            request: HTTP request object
            username: Username or email address
            password: User's password
            **kwargs: Additional keyword arguments
        
        Returns:
            User object if authentication successful, None otherwise
        """
        if username is None:
            username = kwargs.get(UserModel.USERNAME_FIELD)
        
        if not username or not password:
            return None
        
        # Try to find user by username or email (case-insensitive)
        try:
            user = UserModel.objects.get(
                Q(username__iexact=username) | Q(email__iexact=username)
            )
        except UserModel.DoesNotExist:
            # Run the default password hasher once to reduce the timing
            # difference between an existing and a non-existing user
            UserModel().set_password(password)
            return None
        except UserModel.MultipleObjectsReturned:
            # This shouldn't happen with proper unique constraints,
            # but handle it gracefully
            return None
        
        # Verify password and check if user can authenticate
        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        
        return None
    
    def get_user(self, user_id):
        """
        Get user by ID (required by Django auth backend interface).
        """
        try:
            user = UserModel.objects.get(pk=user_id)
        except UserModel.DoesNotExist:
            return None
        
        return user if self.user_can_authenticate(user) else None
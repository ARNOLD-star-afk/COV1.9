"""Forms for the To-Do application.

Contains form definitions for:
- User registration with email validation
- Task creation and editing
- Board management
- User preferences
"""

from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from .models import Board, Task, UserProfile


class RegisterForm(UserCreationForm):
    """
    Extended user registration form with email field.
    
    Includes email validation and custom styling.
    """
    email = forms.EmailField(
        required=True,
        help_text="Required. We'll use this for password resets and notifications."
    )

    class Meta:
        model = User
        fields = ("username", "email", "password1", "password2")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        
        # Apply consistent styling to all fields
        common_attrs = {'class': 'input'}
        
        self.fields['username'].widget.attrs.update({
            **common_attrs,
            'placeholder': 'Choose a username',
            'autocomplete': 'username'
        })
        self.fields['email'].widget.attrs.update({
            **common_attrs,
            'placeholder': 'you@example.com',
            'autocomplete': 'email'
        })
        self.fields['password1'].widget.attrs.update({
            **common_attrs,
            'placeholder': 'Create a strong password',
            'autocomplete': 'new-password'
        })
        self.fields['password2'].widget.attrs.update({
            **common_attrs,
            'placeholder': 'Confirm your password',
            'autocomplete': 'new-password'
        })
        
        # Customize help texts
        self.fields['username'].help_text = "Letters, digits and @/./+/-/_ only."
        self.fields['password1'].help_text = "At least 8 characters with a mix of letters and numbers."

    def clean_email(self):
        """Enhanced email validation."""
        email = self.cleaned_data['email'].lower().strip()
        
        # Check uniqueness
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError(
                "This email is already registered. Try logging in instead."
            )
        
        # Block disposable email domains
        disposable_domains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com']
        domain = email.split('@')[1].lower()
        if domain in disposable_domains:
            raise forms.ValidationError("Please use a permanent email address.")
        
        return email
    
    def clean_username(self):
        """Enhanced username validation."""
        username = self.cleaned_data['username'].strip()
        
        # Check for reserved usernames
        reserved = ['admin', 'api', 'www', 'mail', 'support', 'help', 'root', 'system']
        if username.lower() in reserved:
            raise forms.ValidationError("This username is reserved.")
        
        # Check minimum length
        if len(username) < 3:
            raise forms.ValidationError("Username must be at least 3 characters long.")
        
        # Check for potentially dangerous characters
        import re
        if not re.match(r'^[a-zA-Z0-9@.+_-]+$', username):
            raise forms.ValidationError("Username contains invalid characters.")
        
        return username
    
    def save(self, commit=True):
        """Enhanced user creation with email normalization."""
        user = super().save(commit=False)
        user.email = self.cleaned_data['email'].lower().strip()
        if commit:
            user.save()
        return user


class BoardForm(forms.ModelForm):
    """
    Form for creating and editing boards.
    """
    class Meta:
        model = Board
        fields = ['title', 'description', 'board_type']
        widgets = {
            'title': forms.TextInput(attrs={
                'class': 'input',
                'placeholder': 'My Project Board',
                'maxlength': 200
            }),
            'description': forms.Textarea(attrs={
                'class': 'textarea',
                'placeholder': 'Optional description of this board...',
                'rows': 3
            }),
            'board_type': forms.Select(attrs={'class': 'select'})
        }
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['description'].required = False
        self.fields['title'].help_text = "Give your board a descriptive name"
        self.fields['board_type'].help_text = "Choose the layout that works best for your workflow"


class TaskForm(forms.ModelForm):
    """
    Form for creating and editing tasks.
    """
    class Meta:
        model = Task
        fields = ['title', 'notes', 'priority', 'status', 'due_date', 'estimated_hours']
        widgets = {
            'title': forms.TextInput(attrs={
                'class': 'input',
                'placeholder': 'What needs to be done?',
                'maxlength': 500
            }),
            'notes': forms.Textarea(attrs={
                'class': 'textarea',
                'placeholder': 'Additional details, links, or context...',
                'rows': 4
            }),
            'priority': forms.Select(attrs={'class': 'select'}),
            'status': forms.Select(attrs={'class': 'select'}),
            'due_date': forms.DateTimeInput(attrs={
                'class': 'input',
                'type': 'datetime-local'
            }),
            'estimated_hours': forms.NumberInput(attrs={
                'class': 'input',
                'placeholder': '2.5',
                'step': '0.25',
                'min': '0'
            })
        }
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Make most fields optional
        for field_name in ['notes', 'due_date', 'estimated_hours']:
            self.fields[field_name].required = False
        
        self.fields['title'].help_text = "Be specific about what needs to be accomplished"
        self.fields['estimated_hours'].help_text = "How long do you think this will take?"


class UserProfileForm(forms.ModelForm):
    """
    Form for editing user preferences and settings.
    """
    class Meta:
        model = UserProfile
        fields = [
            'default_board_type', 'theme_preference',
            'email_notifications', 'daily_digest', 'deadline_reminders',
            'keyboard_shortcuts', 'auto_save'
        ]
        widgets = {
            'default_board_type': forms.Select(attrs={'class': 'select'}),
            'theme_preference': forms.Select(attrs={'class': 'select'}),
        }
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        
        # Group fields with helpful labels
        self.fields['default_board_type'].help_text = "New boards will use this layout by default"
        self.fields['theme_preference'].help_text = "Choose your preferred color scheme"
        self.fields['email_notifications'].help_text = "Receive email updates about your tasks"
        self.fields['daily_digest'].help_text = "Daily summary of your tasks and progress"
        self.fields['deadline_reminders'].help_text = "Get notified before tasks are due"
        self.fields['keyboard_shortcuts'].help_text = "Enable keyboard shortcuts for faster navigation"
        self.fields['auto_save'].help_text = "Automatically save changes as you work"
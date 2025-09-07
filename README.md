# To-Do Application

A modern, feature-rich task management web application built with Django. Supports multiple view types including Kanban boards, mind maps, hierarchical trees, and more.

## Features

### 🎯 Multiple View Types
- **Kanban Boards**: Classic column-based task organization
- **Mind Maps**: Force-directed graph visualization for brainstorming
- **Tidy Trees**: Hierarchical task structure with drag-to-indent
- **Table View**: Spreadsheet-like interface with sorting and filtering

### 🔐 Authentication & Security
- User registration with email validation
- Login with username OR email address
- Password reset functionality
- Secure session management
- CSRF protection

### 📊 Task Management
- Hierarchical task organization (parent-child relationships)
- Priority levels (Low, Medium, High, Urgent)
- Status tracking (To Do, In Progress, Review, Done, Blocked)
- Due dates and time estimates
- Rich text notes and metadata
- Soft delete with recovery options

### 🎨 User Experience
- Dark-first responsive design
- Keyboard shortcuts for power users
- Real-time updates and auto-save
- Drag-and-drop interactions
- Mobile-friendly PWA-ready interface

### 📧 Notifications
- Daily digest emails
- Deadline reminders
- Progress summaries
- Customizable notification preferences

## Quick Start

### Prerequisites
- Python 3.8+
- pip (Python package manager)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd COV1.6broken
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment setup**
   ```bash
   # Copy environment template
   copy .env.example .env
   
   # Edit .env file with your settings
   # At minimum, change SECRET_KEY for production
   ```

5. **Database setup**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py createsuperuser
   ```

6. **Collect static files (production)**
   ```bash
   python manage.py collectstatic
   ```

7. **Run development server**
   ```bash
   python manage.py runserver
   ```

8. **Access the application**
   - Open http://127.0.0.1:8000 in your browser
   - Admin interface: http://127.0.0.1:8000/admin

## Project Structure

```
COV1.6broken/
├── config/                 # Django project configuration
│   ├── settings.py         # Main settings file
│   ├── urls.py            # Root URL configuration
│   ├── wsgi.py            # WSGI configuration
│   └── asgi.py            # ASGI configuration
├── core/                   # Main application
│   ├── models.py          # Database models
│   ├── views.py           # View functions
│   ├── forms.py           # Form definitions
│   ├── urls.py            # URL patterns
│   ├── admin.py           # Admin interface
│   ├── backends.py        # Authentication backends
│   ├── utils.py           # Utility functions
│   └── management/        # Custom management commands
├── templates/             # HTML templates
│   ├── base.html          # Base template
│   ├── workspace/         # Authenticated user templates
│   ├── guest/             # Public templates
│   ├── registration/      # Auth templates
│   └── errors/            # Error pages
├── static/                # Static assets (CSS, JS, images)
│   ├── css/               # Stylesheets
│   └── js/                # JavaScript files
├── staticfiles/           # Collected static files (production)
├── logs/                  # Application logs
├── requirements.txt       # Python dependencies
├── .env.example          # Environment variables template
└── manage.py             # Django management script
```

## Configuration

### Environment Variables

Key environment variables (see `.env.example` for full list):

- `SECRET_KEY`: Django secret key (required for production)
- `DEBUG`: Enable/disable debug mode
- `DATABASE_URL`: Database connection string (optional, defaults to SQLite)
- `EMAIL_HOST`: SMTP server for email notifications
- `ALLOWED_HOSTS`: Comma-separated list of allowed hostnames

### Database

**Development**: Uses SQLite by default (no setup required)

**Production**: Supports PostgreSQL via `DATABASE_URL`:
```bash
DATABASE_URL=postgres://user:password@localhost:5432/todo_db
```

### Email Configuration

For email notifications in production:
```bash
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
```

## Management Commands

### Send Daily Digest Emails
```bash
# Send to all eligible users
python manage.py send_daily_digest

# Dry run (show what would be sent)
python manage.py send_daily_digest --dry-run

# Send to specific user
python manage.py send_daily_digest --user-id 123
```

### Clean Up Old Data
```bash
# Clean data older than 90 days (default)
python manage.py cleanup_old_data

# Custom retention period
python manage.py cleanup_old_data --days 60

# Dry run
python manage.py cleanup_old_data --dry-run
```

## API Endpoints

### Task Management
- `POST /api/tasks/create/` - Create new task
- `POST /api/tasks/{id}/update/` - Update existing task
- `POST /api/tasks/{id}/delete/` - Soft delete task

### Mind Map
- `GET /api/boards/{id}/tree/` - Get board tasks as nodes
- `POST /api/save-node-pos/` - Update node position

## Development

### Running Tests
```bash
python manage.py test
```

### Code Style
The project follows Django best practices:
- Comprehensive docstrings
- Type hints where appropriate
- Proper error handling
- Security considerations
- Performance optimizations

### Database Migrations
```bash
# Create migrations after model changes
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Show migration status
python manage.py showmigrations
```

## Deployment

### Production Checklist
1. Set `DEBUG=False` in environment
2. Configure proper `SECRET_KEY`
3. Set up production database (PostgreSQL recommended)
4. Configure email backend for notifications
5. Set up HTTPS and security headers
6. Run `collectstatic` for static files
7. Set up proper logging
8. Configure backup strategy

### Docker Deployment
```dockerfile
# Example Dockerfile structure
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
RUN python manage.py collectstatic --noinput
CMD ["gunicorn", "config.wsgi:application"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Update documentation
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues and questions:
- Check the documentation
- Review existing GitHub issues
- Create a new issue with detailed information

## Changelog

### Version 1.6
- Fixed corrupted requirements.txt
- Added comprehensive database models
- Implemented proper API endpoints
- Enhanced security and authentication
- Added management commands
- Improved documentation and code organization
- Added environment-based configuration
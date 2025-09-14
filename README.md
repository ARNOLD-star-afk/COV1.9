# TaskFlow - Professional Task Management Platform

[![Django](https://img.shields.io/badge/Django-4.2+-green.svg)](https://www.djangoproject.com/)
[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A comprehensive, enterprise-ready task management platform built with Django. Features multiple professional view types, advanced collaboration tools, and powerful analytics for teams and individuals.

## 🚀 Key Features

### 📋 Professional View Types
- **List View**: Clean, prioritized task lists with advanced filtering
- **Calendar View**: Timeline-based scheduling with drag-and-drop
- **Dashboard View**: Analytics and progress tracking with visual charts
- **Focus View**: Distraction-free Pomodoro timer for deep work
- **Mind Maps**: Interactive force-directed graph visualization
- **Tidy Trees**: Hierarchical task organization with nesting
- **Kanban Boards**: Classic column-based workflow management

### 🔐 Enterprise Authentication
- Secure user registration with email validation
- Flexible login (username OR email)
- Professional password policies
- Password reset with email verification
- Session management and CSRF protection
- Disposable email blocking

### 📊 Advanced Task Management
- Hierarchical task organization with unlimited nesting
- Priority system (Low, Medium, High, Urgent)
- Status workflow (To Do, In Progress, Review, Done, Blocked)
- Due dates with overdue tracking
- Time estimation and actual hours tracking
- Task tagging and categorization
- Rich text notes and metadata
- Soft delete with recovery
- Task assignment and collaboration

### 🎨 Professional User Experience
- Modern, responsive design optimized for productivity
- Dark/Light theme support
- Keyboard shortcuts for power users
- Auto-save functionality
- Mobile-optimized interface
- Accessibility compliant (WCAG 2.1)
- Progressive Web App (PWA) ready

### 📈 Analytics & Insights
- Comprehensive productivity metrics
- Progress tracking and completion rates
- Time tracking and reporting
- Activity logs and audit trails
- Team collaboration analytics
- Custom dashboard widgets

### 🔔 Smart Notifications
- Daily digest emails
- Deadline reminders
- Weekly progress summaries
- Real-time collaboration updates
- Customizable notification preferences

## 🚀 Quick Start

### System Requirements
- **Python**: 3.8+ (3.11+ recommended)
- **Database**: SQLite (default) or PostgreSQL (production)
- **Memory**: 512MB RAM minimum
- **Storage**: 100MB available space

### 🛠️ Installation

#### 1. Clone Repository
```bash
git clone https://github.com/your-username/taskflow.git
cd taskflow
```

#### 2. Environment Setup
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate
```

#### 3. Install Dependencies
```bash
# Install Python packages
pip install -r requirements.txt

# Verify installation
python --version
pip list
```

#### 4. Database Configuration
```bash
# Run migrations
python manage.py migrate

# Create admin user
python manage.py createsuperuser

# Load sample data (optional)
python manage.py loaddata fixtures/sample_data.json
```

#### 5. Static Files (Production)
```bash
# Collect static files
python manage.py collectstatic --noinput
```

#### 6. Launch Application
```bash
# Development server
python manage.py runserver

# Custom port
python manage.py runserver 0.0.0.0:8080
```

#### 7. Access TaskFlow
- **Application**: http://127.0.0.1:8000
- **Admin Panel**: http://127.0.0.1:8000/admin
- **API Documentation**: http://127.0.0.1:8000/api/docs

## 📁 Project Architecture

```
taskflow/
├── 📁 config/                    # Django project configuration
│   ├── settings.py              # Environment-based settings
│   ├── urls.py                 # Root URL routing
│   ├── wsgi.py                 # WSGI application
│   └── asgi.py                 # ASGI for async support
├── 📁 core/                      # Main application logic
│   ├── models.py               # Professional database models
│   ├── views.py                # View controllers
│   ├── forms.py                # Form validation
│   ├── urls.py                 # URL patterns
│   ├── admin.py                # Admin interface
│   ├── backends.py             # Custom authentication
│   ├── utils.py                # Helper functions
│   ├── signals.py              # Database signals
│   └── 📁 management/           # Custom commands
│       └── 📁 commands/
│           ├── send_daily_digest.py
│           └── cleanup_old_data.py
├── 📁 templates/                # Professional templates
│   ├── base.html               # Base layout
│   ├── 📁 workspace/            # Authenticated views
│   │   ├── list_view.html
│   │   ├── calendar_view.html
│   │   ├── dashboard_view.html
│   │   └── focus_view.html
│   ├── 📁 registration/        # Authentication
│   └── 📁 errors/              # Error pages
├── 📁 static/                   # Frontend assets
│   ├── 📁 css/                  # Stylesheets
│   │   ├── theme.css
│   │   ├── list-view.css
│   │   └── calendar-view.css
│   ├── 📁 js/                   # JavaScript modules
│   └── 📁 images/              # Assets
├── 📁 staticfiles/             # Production static files
├── 📁 logs/                    # Application logs
├── 📁 fixtures/                # Sample data
├── 📁 docs/                    # Documentation
├── requirements.txt            # Python dependencies
├── .env.example               # Environment template
├── docker-compose.yml         # Docker configuration
├── Dockerfile                 # Container definition
└── manage.py                  # Django CLI
```

## ⚙️ Configuration

### Environment Variables

Create `.env` file from template:
```bash
cp .env.example .env
```

#### Core Settings
```bash
# Security
SECRET_KEY=your-secret-key-here
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com

# Database
DATABASE_URL=postgres://user:password@localhost:5432/taskflow_db

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=noreply@yourdomain.com
EMAIL_HOST_PASSWORD=your-app-password

# Storage (Production)
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_STORAGE_BUCKET_NAME=taskflow-static
```

### Database Configuration

#### Development (SQLite)
```python
# Automatic - no configuration needed
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}
```

#### Production (PostgreSQL)
```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb taskflow_db
sudo -u postgres createuser taskflow_user

# Set environment
DATABASE_URL=postgres://taskflow_user:password@localhost:5432/taskflow_db
```

### Email & Notifications

#### SMTP Configuration
```bash
# Gmail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True

# SendGrid
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=your-sendgrid-api-key

# AWS SES
EMAIL_BACKEND=django_ses.SESBackend
AWS_SES_REGION_NAME=us-east-1
```

## 🛠️ Management Commands

### User Management
```bash
# Create superuser
python manage.py createsuperuser

# Bulk create users from CSV
python manage.py import_users users.csv

# Export user data
python manage.py export_users --format json
```

### Data Management
```bash
# Send daily digest emails
python manage.py send_daily_digest
python manage.py send_daily_digest --dry-run
python manage.py send_daily_digest --user-id 123

# Clean up old data
python manage.py cleanup_old_data
python manage.py cleanup_old_data --days 60
python manage.py cleanup_old_data --dry-run

# Generate sample data
python manage.py generate_sample_data --users 50 --boards 200

# Database maintenance
python manage.py optimize_database
python manage.py rebuild_indexes
```

### Analytics & Reporting
```bash
# Generate usage reports
python manage.py generate_usage_report --month 2024-01

# Export analytics data
python manage.py export_analytics --format csv --period last-30-days

# Performance monitoring
python manage.py check_performance
```

## 🔌 API Documentation

### Authentication
```bash
# Token-based authentication
POST /api/auth/login/
POST /api/auth/logout/
POST /api/auth/refresh/
```

### Task Management
```bash
# CRUD operations
GET    /api/tasks/                 # List tasks
POST   /api/tasks/                 # Create task
GET    /api/tasks/{id}/            # Get task details
PUT    /api/tasks/{id}/            # Update task
DELETE /api/tasks/{id}/            # Delete task

# Task operations
POST   /api/tasks/{id}/complete/   # Mark complete
POST   /api/tasks/{id}/assign/     # Assign to user
POST   /api/tasks/{id}/move/       # Move to board
```

### Board Management
```bash
# Board operations
GET    /api/boards/                # List boards
POST   /api/boards/                # Create board
GET    /api/boards/{id}/           # Get board
PUT    /api/boards/{id}/           # Update board
DELETE /api/boards/{id}/           # Delete board

# Board data
GET    /api/boards/{id}/tasks/     # Get board tasks
GET    /api/boards/{id}/analytics/ # Get board analytics
POST   /api/boards/{id}/share/     # Share board
```

### Analytics
```bash
# User analytics
GET    /api/analytics/user/        # User statistics
GET    /api/analytics/productivity/ # Productivity metrics
GET    /api/analytics/time-tracking/ # Time tracking data

# System analytics
GET    /api/analytics/system/      # System-wide stats
GET    /api/analytics/usage/       # Usage patterns
```

## 💻 Development

### Development Setup
```bash
# Install development dependencies
pip install -r requirements-dev.txt

# Pre-commit hooks
pre-commit install

# Run development server with debug
python manage.py runserver --settings=config.settings.development
```

### Testing
```bash
# Run all tests
python manage.py test

# Run specific test suite
python manage.py test core.tests.test_models

# Run with coverage
coverage run --source='.' manage.py test
coverage report
coverage html

# Performance testing
python manage.py test --keepdb --parallel
```

### Code Quality
```bash
# Linting
flake8 .
black .
isort .

# Type checking
mypy core/

# Security scanning
bandit -r core/
safety check
```

### Database Operations
```bash
# Create and apply migrations
python manage.py makemigrations
python manage.py migrate

# Reset database (development only)
python manage.py flush
python manage.py migrate

# Backup and restore
python manage.py dumpdata > backup.json
python manage.py loaddata backup.json
```

### Performance Monitoring
```bash
# Django Debug Toolbar (development)
pip install django-debug-toolbar

# Query analysis
python manage.py shell
>>> from django.db import connection
>>> print(connection.queries)

# Memory profiling
pip install memory-profiler
python -m memory_profiler manage.py runserver
```

## 🚀 Deployment

### Production Checklist
- [ ] Set `DEBUG=False`
- [ ] Configure secure `SECRET_KEY`
- [ ] Set up PostgreSQL database
- [ ] Configure email backend
- [ ] Set up HTTPS with SSL certificates
- [ ] Configure static file serving (CDN)
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy
- [ ] Set up error tracking (Sentry)
- [ ] Configure caching (Redis)
- [ ] Set up load balancing
- [ ] Configure security headers

### Docker Deployment
```dockerfile
# Dockerfile
FROM python:3.11-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Set work directory
WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY . .

# Collect static files
RUN python manage.py collectstatic --noinput

# Run gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "config.wsgi:application"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DEBUG=False
      - DATABASE_URL=postgres://taskflow:password@db:5432/taskflow_db
    depends_on:
      - db
      - redis

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=taskflow_db
      - POSTGRES_USER=taskflow
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl
    depends_on:
      - web

volumes:
  postgres_data:
```

### Cloud Deployment

#### AWS (Elastic Beanstalk)
```bash
# Install EB CLI
pip install awsebcli

# Initialize and deploy
eb init taskflow
eb create production
eb deploy
```

#### Heroku
```bash
# Install Heroku CLI and deploy
heroku create taskflow-app
heroku addons:create heroku-postgresql:hobby-dev
heroku addons:create heroku-redis:hobby-dev
git push heroku main
heroku run python manage.py migrate
```

#### DigitalOcean App Platform
```yaml
# .do/app.yaml
name: taskflow
services:
- name: web
  source_dir: /
  github:
    repo: your-username/taskflow
    branch: main
  run_command: gunicorn --worker-tmp-dir /dev/shm config.wsgi:application
  environment_slug: python
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: DEBUG
    value: "False"
databases:
- name: taskflow-db
  engine: PG
  version: "15"
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes with tests
4. Run the test suite: `python manage.py test`
5. Update documentation
6. Submit a pull request

### Code Standards
- Follow PEP 8 style guide
- Write comprehensive tests
- Add docstrings to all functions
- Use type hints where appropriate
- Update documentation for new features

## 📜 Documentation

- [User Guide](docs/user-guide.md)
- [API Reference](docs/api-reference.md)
- [Deployment Guide](docs/deployment.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)

## 🔒 Security

### Security Features
- CSRF protection on all forms and API endpoints
- SQL injection prevention with Django ORM
- XSS protection with template auto-escaping
- Secure password validation and hashing
- Input sanitization and validation
- Session security with secure cookies
- Content Security Policy headers

### Security Checklist for Production
- [ ] Change SECRET_KEY in .env file
- [ ] Set DEBUG=False
- [ ] Configure HTTPS with SSL certificates
- [ ] Set secure cookie flags
- [ ] Enable security headers
- [ ] Configure proper ALLOWED_HOSTS
- [ ] Set up monitoring and logging
- [ ] Regular security updates

For security vulnerabilities, please email security@taskflow.com instead of using the issue tracker.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

- **Documentation**: [docs.taskflow.com](https://docs.taskflow.com)
- **Community**: [Discord Server](https://discord.gg/taskflow)
- **Issues**: [GitHub Issues](https://github.com/your-username/taskflow/issues)
- **Email**: support@taskflow.com

## 📈 Changelog

### Version 2.0.0 (Latest)
- ✨ **New**: Professional view types (List, Calendar, Dashboard, Focus)
- ✨ **New**: Enhanced database models with professional features
- ✨ **New**: Advanced authentication with email/username login
- ✨ **New**: Comprehensive analytics and reporting
- ✨ **New**: Task tagging and advanced filtering
- ✨ **New**: Time tracking and productivity metrics
- 🔒 **Security**: Enhanced form validation and CSRF protection
- 🚀 **Performance**: Optimized database queries and indexing
- 🎨 **UI/UX**: Modern, responsive design with accessibility
- 📚 **Docs**: Comprehensive documentation and API reference

### Version 1.6.0
- Fixed corrupted requirements.txt
- Added comprehensive database models
- Implemented proper API endpoints
- Enhanced security and authentication
- Added management commands
- Improved documentation and code organization

---

<div align="center">
  <strong>Built with ❤️ by the TaskFlow Team</strong>
  <br>
  <a href="https://taskflow.com">Website</a> • 
  <a href="https://docs.taskflow.com">Documentation</a> • 
  <a href="https://github.com/your-username/taskflow">GitHub</a>
</div>
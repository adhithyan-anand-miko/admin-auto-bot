# Scaler Onboarding - Admin Dashboard

An automated employee onboarding system with Google Workspace provisioning, job queue management, and comprehensive admin controls.

## Project Overview

This is an internal admin dashboard for managing employee onboarding workflows. It automates the creation of Google Workspace accounts, tracks onboarding progress through a job queue system, and provides manual admin controls for user management.

## Features

### Core Functionality
- **Automated Onboarding**: Receive webhook from Google Sheets Apps Script to trigger onboarding jobs
- **Email Generation**: Role-based email pattern generation with collision detection
- **Google Workspace Integration**: Automatic user creation with Admin SDK
- **Job Queue System**: Background worker processes jobs with retry logic and detailed logging
- **Admin Dashboard**: Real-time visibility into onboarding progress with stats and job timelines

### Dashboard Pages
1. **Landing Page**: Clean introduction for logged-out users
2. **Dashboard**: Overview with stats cards (total candidates, pending/failed/completed jobs) and recent jobs list
3. **Jobs List**: Filterable table of all onboarding jobs with search and status filtering
4. **Job Detail**: Timeline view with step-by-step logs, candidate info, and admin actions
5. **Admin Actions**: Manual controls for suspending/reactivating users and overriding emails

## Technology Stack

### Frontend
- React with Wouter routing
- TailwindCSS + Shadcn UI components
- React Query for data fetching
- TypeScript for type safety

### Backend
- Node.js + Express
- Drizzle ORM with PostgreSQL
- Replit Auth (OpenID Connect)
- Google Workspace Admin SDK
- Background job worker with automatic retry

### Database Schema
- `users`: Replit Auth user storage
- `sessions`: Session management for Replit Auth
- `candidates`: Onboarding candidates with email, role, workspace IDs
- `jobs`: Job queue tracking (pending, in_progress, completed, failed)
- `logs`: Detailed activity logs for each job

## Configuration

### Environment Variables Required

```
# Replit Auth (auto-configured)
REPL_ID
REPLIT_DOMAINS
SESSION_SECRET
ISSUER_URL (optional, defaults to https://replit.com/oidc)

# Database (auto-configured)
DATABASE_URL

# Google Workspace (required for production)
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
GOOGLE_ADMIN_ACCOUNT=admin@scaler.com

# Webhook Security (optional but recommended)
WEBHOOK_SECRET=your-secret-here
```

### roles.yml Configuration

The `roles.yml` file defines email patterns and organizational units for different roles:

```yaml
defaults:
  email_domain: scaler.com
  email_case: lower
  slack_channel: "#onboarding"
  default_org_unit: "Employees"

roles:
  "Engineering":
    email_pattern: "{firstname}.{lastname}"
    org_unit: "Engineering"
    slack_groups: ["eng-all"]
```

## API Endpoints

### Authentication
- `GET /api/login` - Initiate Replit Auth login
- `GET /api/logout` - Log out current user
- `GET /api/auth/user` - Get current logged-in user

### Dashboard & Jobs
- `GET /api/stats` - Dashboard statistics
- `GET /api/jobs` - List all jobs with candidates
- `GET /api/jobs/recent` - Get recent 10 jobs
- `GET /api/jobs/:id` - Get job details with logs
- `POST /api/jobs/:id/retry` - Retry a failed job

### Admin Actions
- `POST /api/admin/suspend-user` - Suspend Google Workspace user
- `POST /api/admin/reactivate-user` - Reactivate suspended user
- `POST /api/admin/override-email` - Override generated email

### Webhook
- `POST /api/webhook/candidate` - Receive candidate data from Google Sheets

## Google Sheets Integration

Use this Google Apps Script to trigger onboarding from a Google Sheet:

```javascript
function onEdit(e) {
  var sheet = e.source.getActiveSheet();
  var headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  var row = e.range.getRow();
  if (row === 1) return;
  var rowValues = sheet.getRange(row,1,1,sheet.getLastColumn()).getValues()[0];

  var payload = { headers: headers, row: rowValues };
  var url = 'https://your-repl-url/api/webhook/candidate';
  var secret = 'your-webhook-secret';

  payload.secret = secret;

  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
}
```

Expected headers: `First Name`, `Last Name`, `Role`, `Designation` (optional)

## Job Processing

The background worker runs every 30 seconds and processes:

1. **create_workspace_user**: 
   - Generates unique email based on role pattern
   - Creates Google Workspace account
   - Updates candidate with workspace ID

2. **invite_slack**: (Placeholder - ready for Slack SCIM API)
3. **create_snipe_user**: (Placeholder - ready for Snipe-IT API)
4. **assign_asset**: (Placeholder - ready for asset assignment)

Jobs automatically retry on failure and log all activity.

## Google Workspace Setup

1. Create a service account in Google Cloud Console
2. Enable Admin SDK API
3. Grant domain-wide delegation to the service account
4. Add the service account JSON to `GOOGLE_SERVICE_ACCOUNT_JSON` env var
5. Set `GOOGLE_ADMIN_ACCOUNT` to an admin email that the service account will impersonate

## Development

The application runs on port 5000 and serves both frontend and backend.

- Frontend: Vite dev server with HMR
- Backend: Express API with tsx hot reload
- Database: PostgreSQL via Drizzle ORM

To push schema changes:
```bash
npm run db:push
```

## Design System

The UI follows a professional admin dashboard aesthetic with:
- Inter font for UI, JetBrains Mono for code/logs
- Dark mode by default with toggle
- Status badges with semantic colors (pending/purple, in_progress/blue, completed/green, failed/red)
- Responsive layout with collapsible sidebar
- Hover elevate system for interactive elements
- Beautiful empty states and loading skeletons

## Future Enhancements

- Slack SCIM API integration for automated invites
- Snipe-IT integration for asset management
- Real-time WebSocket updates for job status
- Batch processing for multiple candidates
- Email notifications for failed jobs
- Audit log for all admin actions
- Role-based access control (RBAC)

## Notes

- The system is designed to work in "dry run" mode without Google credentials - jobs will log but skip external API calls
- All admin actions are logged and can be audited
- The job worker processes pending and failed jobs automatically
- Email collision detection ensures no duplicate Google Workspace accounts

## Recent Changes

- **October 22, 2025**: Initial implementation with complete MVP features
  - Replit Auth integration
  - PostgreSQL database with Drizzle ORM
  - Google Workspace Admin SDK integration
  - Job queue system with background worker
  - Complete admin dashboard UI
  - Webhook endpoint for Google Sheets integration

# Job Outreach Tracker API Documentation

## Base URL
```
http://localhost:5000/api (Development)
https://your-domain.com/api (Production)
```

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow this format:

### Success Response
```json
{
  "message": "Success message",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "error": {
    "status": "error",
    "statusCode": 400,
    "code": "ERROR_CODE",
    "message": "Error description",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

## Endpoints

### Authentication

#### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "token": "jwt-token",
  "refreshToken": "refresh-token"
}
```

#### POST /auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  },
  "token": "jwt-token",
  "refreshToken": "refresh-token"
}
```

#### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "refresh-token"
}
```

**Response:**
```json
{
  "message": "Token refreshed successfully",
  "token": "new-jwt-token",
  "refreshToken": "new-refresh-token"
}
```

#### GET /auth/me
Get current user profile. **(Requires Authentication)**

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "lastLogin": "2024-01-01T00:00:00.000Z",
    "emailVerified": true,
    "isActive": true
  }
}
```

### Outreach Entries

#### GET /outreach
Get all outreach entries for the authenticated user. **(Requires Authentication)**

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term for company, name, or job title
- `status` (optional): Filter by status
- `company` (optional): Filter by company name

**Response:**
```json
{
  "entries": [
    {
      "id": "uuid",
      "name": "Senior Software Engineer Application",
      "activity_type": "Job Application",
      "company": "Tech Corp Inc",
      "date": "2024-01-01",
      "did_they_respond": false,
      "activity_purpose": ["Posted Role"],
      "communication_medium": "Email",
      "is_response_required": "Yes",
      "last_message_sent": "Cover letter and resume",
      "next_message_to_send": "Follow-up email",
      "next_follow_up_date": "2024-01-08",
      "job_title": "Senior Software Engineer",
      "status": "pending",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

#### POST /outreach
Create a new outreach entry. **(Requires Authentication)**

**Request Body:**
```json
{
  "name": "Senior Software Engineer Application",
  "activity_type": "Job Application",
  "company": "Tech Corp Inc",
  "date": "2024-01-01",
  "did_they_respond": false,
  "activity_purpose": ["Posted Role"],
  "communication_medium": "Email",
  "is_response_required": "Yes",
  "last_message_sent": "Cover letter and resume",
  "next_message_to_send": "Follow-up email",
  "next_follow_up_date": "2024-01-08",
  "job_title": "Senior Software Engineer",
  "contact_person": "Jane Smith",
  "contact_email": "jane@techcorp.com",
  "notes": "Found this position on LinkedIn",
  "tags": ["high-priority", "remote-work"]
}
```

**Response:**
```json
{
  "message": "Outreach entry created successfully",
  "entry": {
    "id": "uuid",
    "name": "Senior Software Engineer Application",
    "activity_type": "Job Application",
    "company": "Tech Corp Inc",
    "date": "2024-01-01",
    // ... other fields
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

#### PUT /outreach/:id
Update an outreach entry. **(Requires Authentication)**

**Request Body:** Same as POST /outreach (all fields optional)

**Response:**
```json
{
  "message": "Outreach entry updated successfully",
  "entry": {
    // Updated entry object
  }
}
```

#### DELETE /outreach/:id
Delete an outreach entry. **(Requires Authentication)**

**Response:**
```json
{
  "message": "Outreach entry deleted successfully"
}
```

#### GET /outreach/dashboard
Get dashboard summary data. **(Requires Authentication)**

**Response:**
```json
{
  "summary": {
    "user_id": "uuid",
    "total_outreach_entries": 25,
    "responses_received": 8,
    "pending_entries": 15,
    "overdue_follow_ups": 3,
    "todays_follow_ups": 2
  }
}
```

### AI Message Generation

#### POST /ai/generate-message
Generate AI-powered outreach message. **(Requires Authentication)**

**Request Body:**
```json
{
  "message_type": "initial_outreach",
  "context": {
    "company": "Tech Corp Inc",
    "job_title": "Senior Software Engineer",
    "contact_person": "Jane Smith",
    "user_background": "Full-stack developer with 5 years experience",
    "communication_medium": "Email"
  }
}
```

**Response:**
```json
{
  "generated_message": "Hi Jane,\n\nI hope this email finds you well. I came across the Senior Software Engineer position at Tech Corp Inc and I'm very excited about the opportunity...",
  "message_type": "initial_outreach",
  "context": {
    // Original context object
  }
}
```

### Analytics

#### GET /analytics/summary
Get analytics summary for user. **(Requires Authentication)**

**Response:**
```json
{
  "data": {
    "total_entries": 25,
    "response_rate": 0.32,
    "avg_response_time": 3.5,
    "top_companies": [
      {"company": "Tech Corp Inc", "count": 5},
      {"company": "Startup Co", "count": 3}
    ],
    "activity_breakdown": {
      "Job Application": 15,
      "Networking Outreach": 8,
      "Follow-up 1": 2
    }
  }
}
```

### User Management

#### GET /user/preferences
Get user preferences. **(Requires Authentication)**

**Response:**
```json
{
  "preferences": {
    "email_notifications": true,
    "reminder_frequency": "daily",
    "default_follow_up_days": 7,
    "timezone": "UTC",
    "preferred_communication_medium": "Email"
  }
}
```

#### PUT /user/preferences
Update user preferences. **(Requires Authentication)**

**Request Body:**
```json
{
  "email_notifications": true,
  "reminder_frequency": "weekly",
  "default_follow_up_days": 5,
  "timezone": "America/New_York"
}
```

**Response:**
```json
{
  "message": "Preferences updated successfully",
  "preferences": {
    // Updated preferences object
  }
}
```

## Data Types

### Activity Types
- Job Application
- Phone Screen
- Hiring Manager Interview
- Loop Interview
- Job Offer
- Networking Chat
- Networking Outreach
- Follow-up 1
- Follow-up 2
- Follow-up 3

### Activity Purpose
- Posted Role
- Personal Network
- Target Company
- Cold Outreach
- Future Networking

### Communication Medium
- LinkedIn Message
- LinkedIn Connection Request
- Email
- Video Chat

### Response Required
- Yes
- No

## Error Codes

| Code | Description |
|------|-------------|
| `USER_EXISTS` | User with email already exists |
| `INVALID_CREDENTIALS` | Invalid email or password |
| `USER_NOT_FOUND` | User account not found |
| `ACCOUNT_DEACTIVATED` | User account is deactivated |
| `TOKEN_EXPIRED` | JWT token has expired |
| `INVALID_TOKEN` | JWT token is invalid |
| `VALIDATION_ERROR` | Request validation failed |
| `DATABASE_ERROR` | Database operation failed |
| `INTERNAL_SERVER_ERROR` | Unexpected server error |

## Rate Limits

- 100 requests per 15 minutes per IP address
- Higher limits for authenticated users
- Additional limits may apply to AI generation endpoints

## Versioning

This API uses URL versioning. The current version is included in the base URL path.

Current version: v1 (implicit in `/api/` endpoints)

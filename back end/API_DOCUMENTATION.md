# Amanda Helpdesk Backend API

Backend API untuk aplikasi Amanda Helpdesk dengan fitur laporan, FAQ, dan chat system.

## Features

### 1. FAQ Management

- **GET** `/faq` - Get all FAQs (with optional filtering by type and search)
- **GET** `/faq/:id` - Get FAQ by ID
- **POST** `/faq` - Create new FAQ
- **PUT** `/faq/:id` - Update FAQ
- **DELETE** `/faq/:id` - Delete FAQ (soft delete)

### 2. Reports Management

- **GET** `/reports` - Get all reports (with filtering and search)
- **GET** `/reports/:id` - Get report by ID with responses
- **POST** `/reports` - Create new report
- **PUT** `/reports/:id` - Update report
- **POST** `/reports/:id/responses` - Add response to report
- **DELETE** `/reports/:id` - Delete report (soft delete)

### 3. Chat System

- **GET** `/chats` - Get all chats (for master monitoring)
- **GET** `/chats/stats` - Get chat statistics
- **GET** `/chats/user/:userId` - Get specific user conversation
- **POST** `/chats/message` - Send message from staff
- **POST** `/chats/response` - Send response from admin
- **DELETE** `/chats/:id` - Delete message

### 4. User Management (Existing)

- **GET** `/users` - Get all users
- **POST** `/users` - Create new user
- **DELETE** `/users/:id` - Delete user

### 5. Authentication (Existing)

- **POST** `/register` - Register new user
- **POST** `/login` - Login user

## API Examples

### FAQ Operations

#### Create FAQ

```json
POST /faq
{
  "question": "Bagaimana cara reset password?",
  "answer": "Untuk reset password, silakan klik tombol 'Lupa Password' di halaman login...",
  "type": "TEXT"
}
```

#### Get FAQs with filter

```
GET /faq?type=TEXT&search=password
```

### Report Operations

#### Create Report

```json
POST /reports
{
  "title": "Bug di sistem login",
  "description": "Ketika saya mencoba login, sistem tidak merespon...",
  "userId": "user-uuid-here",
  "images": ["path/to/image1.jpg", "path/to/image2.jpg"]
}
```

#### Add Response to Report

```json
POST /reports/:reportId/responses
{
  "message": "Terima kasih atas laporannya. Kami akan segera menindaklanjuti...",
  "adminId": "admin-uuid-here",
  "images": ["path/to/response-image.jpg"]
}
```

### Chat Operations

#### Send Message from Staff

```json
POST /chats/message
{
  "userId": "staff-uuid-here",
  "message": "Halo admin, saya butuh bantuan dengan sistem payroll"
}
```

#### Send Response from Admin

```json
POST /chats/response
{
  "chatId": "chat-uuid-here",
  "adminId": "admin-uuid-here",
  "message": "Halo, bisa dijelaskan lebih detail masalahnya?"
}
```

#### Get User Conversation

```
GET /chats/user/:userId
```

## Database Schema Updates

### New Models Added:

1. **Report** - Extended with userId, images, responses
2. **ReportResponse** - New model for admin responses to reports
3. **ChatResponse** - New model for admin responses to chats
4. **FAQ** - Enhanced with type field

### Role-based Access:

- **STAFF**: Can create reports, send messages in chat
- **ADMIN**: Can respond to reports and chats, manage FAQ
- **MASTER**: Can monitor all activities, access all data

## File Upload Support

### Supported for:

- Report images (max 5 files, 5MB each)
- Chat images (max 3 files, 5MB each)
- Response images for both reports and chats

### Upload directories:

- `/uploads/reports/` - Report images
- `/uploads/chats/` - Chat images

## Validation & Security

### Input Validation:

- Email format validation
- Phone number format (Indonesian)
- Password strength check
- UUID validation
- File type validation (images only)

### Role-based Middleware:

- `requireStaff` - Staff role required
- `requireAdmin` - Admin or Master role required
- `requireMaster` - Master role only
- `requireOwnerOrAdmin` - Owner or admin access

## Error Handling

All responses follow this format:

```json
{
  "success": true/false,
  "message": "Description of the result",
  "data": {...}, // Only on success
  "errors": [...], // Only on error
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Running Migrations

After updating the schema, run:

```bash
npx prisma migrate dev --name "add-helpdesk-features"
npx prisma generate
```

## Environment Variables Required

```
DATABASE_URL="postgresql://username:password@localhost:5432/amanda_helpdesk"
```

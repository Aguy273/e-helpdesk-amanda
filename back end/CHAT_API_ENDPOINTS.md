# Chat API Endpoints Documentation

## Base URL

```
/api/v1
```

## Authentication

Semua endpoint memerlukan authentication token dalam header:

```
Authorization: Bearer <jwt_token>
```

## Endpoints

### 1. Get All Chats (Admin/Master Only)

**GET** `/chats`

- **Description**: Mendapatkan semua percakapan chat yang dikelompokkan berdasarkan user
- **Authorization**: ADMIN, MASTER
- **Query Parameters**:
  - `search` (optional): String untuk mencari dalam pesan, nama, atau email user
- **Response Format**:

```json
{
  "success": true,
  "message": "Chats retrieved successfully",
  "data": [
    {
      "user": {
        "id": "string",
        "name": "string",
        "email": "string",
        "role": {
          "name": "string"
        }
      },
      "messages": [
        {
          "id": "string",
          "message": "string",
          "isFromUser": boolean,
          "admin": {
            "id": "string",
            "name": "string",
            "email": "string",
            "role": {
              "name": "string"
            }
          },
          "createdAt": "string",
          "updatedAt": "string"
        }
      ]
    }
  ]
}
```

### 2. Get My Conversations (All Users)

**GET** `/chats/my-conversations`

- **Description**: Mendapatkan percakapan chat milik user yang sedang login
- **Authorization**: All authenticated users
- **Response Format** (for STAFF):

```json
{
  "success": true,
  "message": "My conversations retrieved successfully",
  "data": {
    "messages": [
      {
        "id": "string",
        "message": "string",
        "isFromUser": boolean,
        "admin": {
          "id": "string",
          "name": "string",
          "email": "string",
          "role": {
            "name": "string"
          }
        },
        "createdAt": "string",
        "updatedAt": "string"
      }
    ]
  }
}
```

### 3. Get User Conversation (Admin/Master Only)

**GET** `/chats/user/:userId`

- **Description**: Mendapatkan percakapan chat dengan user tertentu
- **Authorization**: ADMIN, MASTER (dengan batasan akses)
- **Path Parameters**:
  - `userId`: ID user yang ingin dilihat percakapannya
- **Response Format**:

```json
{
  "success": true,
  "message": "Conversation retrieved successfully",
  "data": {
    "user": {
      "id": "string",
      "name": "string",
      "email": "string",
      "role": {
        "name": "string"
      }
    },
    "messages": [
      {
        "id": "string",
        "message": "string",
        "isFromUser": boolean,
        "admin": {
          "id": "string",
          "name": "string",
          "email": "string",
          "role": {
            "name": "string"
          }
        },
        "createdAt": "string",
        "updatedAt": "string"
      }
    ]
  }
}
```

### 4. Send Message (Staff Only)

**POST** `/chats/send`

- **Description**: Mengirim pesan chat baru dari staff
- **Authorization**: STAFF only
- **Request Body**:

```json
{
  "message": "string (required, max 2000 chars)"
}
```

- **Response Format**:

```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": {
    "id": "string",
    "userId": "string",
    "message": "string",
    "createdAt": "string",
    "updatedAt": "string",
    "user": {
      "id": "string",
      "name": "string",
      "email": "string",
      "role": {
        "name": "string"
      }
    }
  }
}
```

### 5. Send Response (Admin/Master Only)

**POST** `/chats/response`

- **Description**: Mengirim balasan terhadap pesan chat dari staff
- **Authorization**: ADMIN, MASTER
- **Request Body**:

```json
{
  "chatId": "string (required)",
  "message": "string (required, max 2000 chars)"
}
```

- **Response Format**:

```json
{
  "success": true,
  "message": "Response sent successfully",
  "data": {
    "id": "string",
    "message": "string",
    "chatId": "string",
    "adminId": "string",
    "createdAt": "string",
    "updatedAt": "string",
    "admin": {
      "id": "string",
      "name": "string",
      "email": "string",
      "role": {
        "name": "string"
      }
    },
    "chat": {
      "id": "string",
      "user": {
        "id": "string",
        "name": "string",
        "email": "string"
      }
    }
  }
}
```

### 6. Get Chat Statistics (Master Only)

**GET** `/chats/stats`

- **Description**: Mendapatkan statistik chat system
- **Authorization**: MASTER only
- **Response Format**:

```json
{
  "success": true,
  "message": "Chat statistics retrieved successfully",
  "data": {
    "totalChats": number,
    "totalResponses": number,
    "activeUsersThisWeek": number,
    "recentChats": [
      {
        "id": "string",
        "message": "string",
        "createdAt": "string",
        "user": {
          "id": "string",
          "name": "string",
          "email": "string"
        }
      }
    ]
  }
}
```

### 7. Delete Message (Admin/Master Only)

**DELETE** `/chats/:id`

- **Description**: Menghapus pesan chat (soft delete)
- **Authorization**: ADMIN, MASTER (dengan batasan akses)
- **Path Parameters**:
  - `id`: ID pesan yang akan dihapus
- **Query Parameters**:
  - `type`: "chat" atau "response"
- **Response Format**:

```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

### 8. Mark Chat as Read (All Users)

**PUT** `/chats/:chatId/read`

- **Description**: Menandai chat sebagai sudah dibaca
- **Authorization**: All authenticated users (dengan batasan akses)
- **Path Parameters**:
  - `chatId`: ID chat yang akan ditandai sebagai dibaca
- **Response Format**:

```json
{
  "success": true,
  "message": "Chat marked as read",
  "data": {
    "chatId": "string",
    "readAt": "string"
  }
}
```

### 9. Get Unread Count (All Users)

**GET** `/chats/unread/count`

- **Description**: Mendapatkan jumlah pesan yang belum dibaca
- **Authorization**: All authenticated users
- **Response Format**:

```json
{
  "success": true,
  "data": {
    "unreadCount": number
  }
}
```

## Authorization Rules

### STAFF

- Hanya dapat mengakses percakapan mereka sendiri
- Dapat mengirim pesan baru
- Dapat menandai chat sebagai dibaca
- Dapat melihat jumlah pesan belum dibaca

### ADMIN

- Dapat melihat dan membalas percakapan yang mereka ikuti
- Dapat mengirim balasan ke pesan staff
- Dapat menghapus balasan mereka sendiri
- Tidak dapat melihat percakapan yang tidak mereka ikuti

### MASTER

- Akses penuh ke semua percakapan
- Dapat melihat statistik chat
- Dapat menghapus pesan dan balasan apa pun
- Dapat mengakses semua endpoint

## Rate Limiting

- Endpoint untuk mengirim pesan dibatasi: 10 pesan per menit per user

## Error Responses

Semua endpoint dapat mengembalikan error dalam format:

```json
{
  "success": false,
  "message": "Error message"
}
```

### Common HTTP Status Codes

- `200`: Success
- `201`: Created (untuk POST requests)
- `400`: Bad Request (validation error)
- `401`: Unauthorized (authentication required)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error

## Frontend Integration

Controller ini telah disesuaikan dengan service frontend yang mengharapkan:

- Interface `ChatMessage` dan `ChatConversation`
- Response format yang konsisten
- Proper error handling
- Authorization yang sesuai dengan role user

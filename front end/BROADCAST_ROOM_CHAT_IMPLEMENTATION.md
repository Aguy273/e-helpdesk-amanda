# Broadcast Room Chat - Implementasi Frontend

## Overview

Fitur broadcast room chat memungkinkan semua user untuk berkomunikasi dalam satu room chat khusus yang berfungsi sebagai tempat informasi dan pengumuman. Berbeda dengan sistem broadcast lama yang hanya bisa dibuat oleh admin/master, room chat ini memungkinkan semua user untuk berpartisipasi aktif.

## Fitur Utama

### 1. Broadcast Room sebagai Chat Room

- **Satu Room Chat Khusus**: Terdapat satu room chat yang didedikasikan untuk broadcast
- **Akses Universal**: Semua authenticated user dapat mengakses dan berpartisipasi
- **Real-time Communication**: Chat berfungsi seperti chat room biasa dengan real-time messaging

### 2. Hak Akses User

- **Semua User**: Bisa mengirim pesan, melihat pesan, dan berpartisipasi dalam diskusi
- **Message Owner**: Bisa mengedit pesan mereka sendiri (dalam 24 jam) dan menghapus pesan mereka
- **Master**: Bisa mengedit dan menghapus semua pesan, serta mengakses statistik lengkap
- **File Sharing**: Semua user bisa mengirim file dan gambar

### 3. Manajemen Pesan

- **Auto-join**: User otomatis bergabung ke room ketika pertama kali mengakses
- **Message History**: Riwayat pesan dengan pagination
- **Search Functionality**: Pencarian dalam pesan broadcast
- **File Support**: Mendukung upload file dan gambar

## Struktur Service

### Services/broadcasts.ts

Service utama untuk mengelola broadcast room chat:

```typescript
// Core Functions
- getBroadcastRoom(): Mendapatkan info room broadcast
- getBroadcastMessages(): Mendapatkan pesan dengan pagination
- sendBroadcastMessage(): Mengirim pesan baru
- deleteBroadcastMessage(): Menghapus pesan
- updateBroadcastMessage(): Mengedit pesan

// User Management
- getBroadcastParticipants(): List user yang berpartisipasi
- joinBroadcastRoom(): Auto-join ke room
- getUserBroadcastMessages(): Pesan dari user tertentu

// Statistics (Master only)
- getBroadcastStats(): Statistik penggunaan room

// Helper Functions
- formatBroadcastTimestamp(): Format waktu pesan
- canDeleteBroadcastMessage(): Check hak akses delete
- canEditBroadcastMessage(): Check hak akses edit
- getFileType(): Deteksi tipe file
- formatFileSize(): Format ukuran file
```

### Services/chats.ts (Updated)

Service chat diperluas untuk mendukung broadcast room:

```typescript
// Extended Types
- ChatRoomType: 'private' | 'broadcast'
- UnifiedChat: Interface untuk semua jenis chat
- ExtendedChatConversation: Chat dengan info broadcast room

// New Functions
- getAvailableChatRooms(): List semua room termasuk broadcast
- getChatRoomMessages(): Pesan dari room tertentu
- sendChatRoomMessage(): Kirim pesan ke room tertentu
- markBroadcastMessagesAsRead(): Mark pesan broadcast sudah dibaca
- getUnreadBroadcastCount(): Hitung pesan broadcast belum dibaca
- hasAccessToChatRoom(): Check hak akses room
```

## Interface dan Types

### BroadcastMessage

```typescript
interface BroadcastMessage {
  id: string;
  message: string;
  userId: string;
  files?: string[];
  user: {
    id: string;
    name: string;
    email: string;
    role?: { name: string };
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}
```

### BroadcastRoom

```typescript
interface BroadcastRoom {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  totalMessages: number;
  totalParticipants: number;
  createdAt: string;
  lastActivity: string;
}
```

### UnifiedChat

```typescript
interface UnifiedChat {
  id: string;
  type: ChatRoomType;
  name: string;
  description?: string;
  lastMessage?: ChatMessage | BroadcastMessage;
  unreadCount: number;
  participants?: User[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

## Implementasi Backend yang Diperlukan

### Endpoint API yang Harus Dibuat

#### Broadcast Room Management

```
GET    /api/v1/broadcasts/room              # Get room info
POST   /api/v1/broadcasts/join              # Join room (auto)
GET    /api/v1/broadcasts/participants      # Get participants
```

#### Message Management

```
GET    /api/v1/broadcasts/messages          # Get messages + pagination
POST   /api/v1/broadcasts/messages          # Send message + file upload
PUT    /api/v1/broadcasts/messages/:id      # Update message
DELETE /api/v1/broadcasts/messages/:id      # Delete message
GET    /api/v1/broadcasts/user/:userId      # Get user messages
```

#### Statistics & Administration

```
GET    /api/v1/broadcasts/stats             # Get statistics (Master only)
```

#### Unified Chat Endpoints

```
GET    /api/v1/chats/rooms                  # Get all rooms
GET    /api/v1/chats/rooms/:id/messages     # Get room messages
POST   /api/v1/chats/rooms/:id/messages     # Send room message
```

### Database Schema Updates

Berdasarkan schema Prisma yang sudah ada, perlu menambahkan:

#### Broadcast Participants Table

```prisma
model BroadcastParticipant {
  id          String   @id @default(cuid())
  userId      String   @map("user_id")
  joinedAt    DateTime @default(now()) @map("joined_at")
  lastSeen    DateTime @default(now()) @map("last_seen")
  isActive    Boolean  @default(true) @map("is_active")

  // Relations
  user        User     @relation(fields: [userId], references: [id])

  @@unique([userId])
  @@map("broadcast_participants")
}
```

#### Update User Model

```prisma
model User {
  // ... existing fields
  broadcastParticipation BroadcastParticipant?
}
```

#### Update Broadcast Model

Broadcast model sudah ada, tapi perlu memastikan bisa digunakan sebagai room chat:

```prisma
model Broadcast {
  // ... existing fields (sudah sesuai)
  // message, userId, files, createdAt, updatedAt, deletedAt
}
```

## Authorization Rules

### Message Permissions

1. **Send Message**: Semua authenticated user
2. **View Messages**: Semua authenticated user
3. **Edit Message**: Owner (dalam 24 jam) atau Master
4. **Delete Message**: Owner atau Master
5. **Upload Files**: Semua authenticated user (max 10 files per message)

### Room Permissions

1. **Join Room**: Otomatis untuk semua authenticated user
2. **View Participants**: Semua authenticated user
3. **View Statistics**: Hanya Master
4. **Room Management**: Hanya Master (jika diperlukan)

## File Upload Specifications

### Supported File Types

- **Images**: jpg, jpeg, png, gif, webp, bmp, svg
- **Documents**: pdf, doc, docx, txt, rtf, odt
- **Other**: Sesuai kebutuhan (dengan validasi backend)

### Upload Limits

- **Max Files**: 10 files per message
- **Max Size**: Ditentukan di backend (contoh: 5MB per file)
- **Total Size**: Ditentukan di backend (contoh: 25MB per message)

## Error Handling

### Common Error Cases

1. **Authentication Error**: Clear auth data, redirect to login
2. **Upload Error**: Show error message, don't clear form
3. **Network Error**: Retry mechanism dengan exponential backoff
4. **Permission Error**: Show appropriate error message
5. **Rate Limiting**: Show cooldown message

### Error Messages

```typescript
const ERROR_MESSAGES = {
  AUTH_REQUIRED: 'Authentication required',
  ACCESS_DENIED: 'Access denied to broadcast room',
  MESSAGE_EMPTY: 'Message cannot be empty',
  MESSAGE_TOO_LONG: 'Message exceeds maximum length',
  FILE_TOO_LARGE: 'File size exceeds limit',
  TOO_MANY_FILES: 'Too many files attached',
  EDIT_TIME_EXPIRED: 'Edit time has expired',
  DELETE_FAILED: 'Failed to delete message',
  NETWORK_ERROR: 'Network connection error',
  RATE_LIMITED: 'Too many messages sent, please wait',
};
```

## Usage Examples

### Mengirim Pesan

```typescript
import { sendBroadcastMessage } from '@/services/broadcasts';

const handleSendMessage = async (message: string, files?: File[]) => {
  try {
    const result = await sendBroadcastMessage(message, files);
    if (result.success) {
      // Update UI, clear form
      refreshMessages();
      setMessage('');
      setFiles([]);
    } else {
      showErrorToast(result.message);
    }
  } catch (error) {
    showErrorToast('Failed to send message');
  }
};
```

### Mengambil Pesan dengan Pagination

```typescript
import { getBroadcastMessages } from '@/services/broadcasts';

const loadMessages = async (page: number = 1) => {
  try {
    const result = await getBroadcastMessages({
      page,
      limit: 20,
      search: searchQuery,
    });

    if (result.success) {
      setMessages(result.data);
      setPagination(result.pagination);
    }
  } catch (error) {
    console.error('Failed to load messages:', error);
  }
};
```

### Check Permissions

```typescript
import {
  canEditBroadcastMessage,
  canDeleteBroadcastMessage,
} from '@/services/broadcasts';

const MessageActions = ({ message, currentUser }) => {
  const canEdit = canEditBroadcastMessage(
    message,
    currentUser.id,
    currentUser.role.name
  );
  const canDelete = canDeleteBroadcastMessage(
    message,
    currentUser.id,
    currentUser.role.name
  );

  return (
    <div>
      {canEdit && <button onClick={() => editMessage(message.id)}>Edit</button>}
      {canDelete && (
        <button onClick={() => deleteMessage(message.id)}>Delete</button>
      )}
    </div>
  );
};
```

## Integration dengan Existing Components

### ChatWindow Component

Component yang sudah ada bisa diperluas untuk mendukung broadcast room:

```typescript
// Extend existing ChatWindow props
interface ChatWindowProps {
  roomType: ChatRoomType;
  roomId: string;
  // ... existing props
}
```

### Navbar Integration

Tambahkan link/button untuk mengakses broadcast room di navbar atau sidebar.

### Notification Integration

Integrate dengan sistem notifikasi yang sudah ada untuk memberikan notifikasi pesan broadcast baru.

## Performance Considerations

### Optimization Strategies

1. **Pagination**: Implementasi pagination untuk pesan lama
2. **Lazy Loading**: Load pesan secara bertahap saat user scroll
3. **Debouncing**: Untuk fitur search dan typing indicators
4. **Caching**: Cache pesan di localStorage untuk offline access
5. **File Optimization**: Compress images sebelum upload

### Real-time Updates

Jika menggunakan WebSocket atau Server-Sent Events:

1. **Connection Management**: Handle connection drops gracefully
2. **Message Queuing**: Queue messages saat offline
3. **Conflict Resolution**: Handle concurrent edits

## Testing Strategy

### Unit Tests

1. **Service Functions**: Test semua function di broadcasts.ts
2. **Helper Functions**: Test utility functions
3. **Permission Checks**: Test authorization logic

### Integration Tests

1. **API Endpoints**: Test komunikasi dengan backend
2. **File Upload**: Test upload functionality
3. **Error Handling**: Test error scenarios

### E2E Tests

1. **User Journey**: Test complete user flow
2. **Multi-user Scenarios**: Test concurrent usage
3. **File Sharing**: Test end-to-end file sharing

## Deployment Notes

### Environment Variables

```env
NEXT_PUBLIC_API=https://api.amanda-helpdesk.com/api/v1
NEXT_PUBLIC_MAX_FILE_SIZE=5242880  # 5MB
NEXT_PUBLIC_MAX_FILES_PER_MESSAGE=10
NEXT_PUBLIC_BROADCAST_ROOM_ID=broadcast-room
```

### Build Configuration

Ensure file upload limits are properly configured in next.config.js:

```javascript
module.exports = {
  api: {
    bodyParser: {
      sizeLimit: '25mb',
    },
  },
};
```

## Migration dari Broadcast Lama

Jika ada sistem broadcast lama yang perlu dimigrasikan:

1. **Data Migration**: Migrate pesan broadcast lama ke format baru
2. **URL Updates**: Update semua link ke broadcast lama
3. **User Training**: Inform users tentang fitur baru
4. **Gradual Rollout**: Deploy secara bertahap

## Future Enhancements

### Potential Features

1. **Message Reactions**: Emoji reactions untuk pesan
2. **Reply System**: Reply ke pesan tertentu
3. **Mention System**: @mention user lain
4. **Message Threading**: Thread diskusi dari pesan tertentu
5. **Rich Text**: Support untuk formatting text
6. **Voice Messages**: Support untuk pesan suara
7. **Room Moderation**: Advanced moderation tools untuk Master
8. **Message Scheduling**: Schedule pesan untuk dikirim nanti
9. **Room Analytics**: Detail analytics untuk Master
10. **Export Chat**: Export riwayat chat untuk archiving

## Support dan Maintenance

### Monitoring

1. **Error Tracking**: Monitor error rates dan types
2. **Performance Metrics**: Track message load times
3. **Usage Analytics**: Monitor user engagement
4. **File Storage**: Monitor storage usage

### Maintenance Tasks

1. **Log Cleanup**: Regular cleanup of old logs
2. **File Cleanup**: Cleanup uploaded files dari deleted messages
3. **Database Optimization**: Regular database maintenance
4. **Performance Review**: Regular performance audits

---

**Status**: ✅ Implementasi service frontend selesai  
**Next Steps**: Implementasi backend endpoints sesuai spesifikasi di atas  
**Priority**: High - Core communication feature

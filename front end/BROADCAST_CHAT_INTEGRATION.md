# Broadcast Room Chat - Implementasi Sederhana

## Overview

Implementasi broadcast sebagai room chat menggunakan endpoint backend yang sudah tersedia. Broadcast room terintegrasi dalam menu chat sebagai room khusus pertama dalam daftar chat.

## Fitur yang Diimplementasikan

### 1. **Broadcast Room dalam Menu Chat**

- ✅ Broadcast room muncul sebagai room pertama dalam daftar chat
- ✅ Menggunakan endpoint existing `/broadcasts`
- ✅ Terintegrasi dengan sistem chat yang sudah ada

### 2. **Hak Akses Sesuai Backend**

- ✅ **Membaca Broadcast**: Semua authenticated user (GET /broadcasts)
- ✅ **Membuat Broadcast**: Hanya ADMIN dan MASTER (POST /broadcasts)
- ✅ **Edit Broadcast**: Owner atau MASTER (PUT /broadcasts/:id)
- ✅ **Hapus Broadcast**: Owner atau MASTER (DELETE /broadcasts/:id)
- ✅ **Statistik**: Hanya MASTER (GET /broadcasts/stats)

### 3. **Fungsi Service yang Tersedia**

#### **services/broadcasts.ts**

```typescript
// Fungsi utama sesuai backend endpoints
- getAllBroadcasts(params?: {page, limit, search}) // GET /broadcasts
- getBroadcastById(id: string) // GET /broadcasts/:id
- createBroadcast(message: string, files?: File[]) // POST /broadcasts
- updateBroadcast(id, message, files?, keepExistingFiles?) // PUT /broadcasts/:id
- deleteBroadcast(id: string) // DELETE /broadcasts/:id
- getBroadcastStats() // GET /broadcasts/stats
- getBroadcastsByUser(userId, params?) // GET /broadcasts/user/:userId

// Helper functions
- formatBroadcastTimestamp(timestamp: string)
- canDeleteBroadcast(broadcast, currentUserId, currentUserRole)
- canEditBroadcast(broadcast, currentUserId, currentUserRole)
- canCreateBroadcast(currentUserRole)
- getFileType(filename: string)
- formatFileSize(bytes: number)
```

#### **services/chats.ts (Updated)**

```typescript
// Fungsi tambahan untuk integrasi
- getAvailableChatRooms() // List semua room termasuk broadcast
- getChatRoomMessages(roomId, roomType, params?) // Pesan dari room
- sendChatRoomMessage(roomId, roomType, message, files?) // Kirim pesan
- markBroadcastMessagesAsRead() // Mark broadcast sudah dibaca
- hasAccessToChatRoom(roomType, currentUserRole, roomData?) // Check akses
```

## Interface dan Types

### **BroadcastMessage** (Sesuai Prisma Schema)

```typescript
interface BroadcastMessage {
  id: string;
  message: string;
  userId: string;
  files: string[]; // Array URL file
  user: {
    id: string;
    name: string;
    email: string;
    role: { name: string };
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}
```

### **BroadcastStats** (Sesuai Backend Controller)

```typescript
interface BroadcastStats {
  totalBroadcasts: number;
  broadcastsToday: number;
  broadcastsThisWeek: number;
  totalAuthors: number;
  recentBroadcasts: Array<{
    id: string;
    message: string;
    user: { id: string; name: string; email: string };
    createdAt: string;
  }>;
  authorStats: Array<{
    userId: string;
    _count: { id: number };
  }>;
}
```

### **UnifiedChat** (Untuk Room Management)

```typescript
interface UnifiedChat {
  id: string;
  type: 'private' | 'broadcast';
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

## Implementasi UI yang Diperlukan

### 1. **Update Chat Sidebar/List**

```typescript
// Contoh penggunaan
import { getAvailableChatRooms } from '@/services/chats';

const ChatSidebar = () => {
  const [rooms, setRooms] = useState<UnifiedChat[]>([]);

  useEffect(() => {
    const loadRooms = async () => {
      const result = await getAvailableChatRooms();
      if (result.success) {
        setRooms(result.data);
      }
    };
    loadRooms();
  }, []);

  return (
    <div>
      {rooms.map((room) => (
        <div key={room.id}>
          <h4>{room.name}</h4>
          {room.type === 'broadcast' && <span>📢 Broadcast</span>}
          {room.lastMessage && <p>{room.lastMessage.message}</p>}
        </div>
      ))}
    </div>
  );
};
```

### 2. **Update Chat Window**

```typescript
// Contoh penggunaan
import { getChatRoomMessages, sendChatRoomMessage } from '@/services/chats';

const ChatWindow = ({
  roomId,
  roomType,
}: {
  roomId: string;
  roomType: 'private' | 'broadcast';
}) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const loadMessages = async () => {
    const result = await getChatRoomMessages(roomId, roomType);
    if (result.success) {
      setMessages(result.data);
    }
  };

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    const result = await sendChatRoomMessage(
      roomId,
      roomType,
      newMessage,
      files
    );
    if (result.success) {
      setNewMessage('');
      setFiles([]);
      loadMessages(); // Refresh messages
    }
  };

  useEffect(() => {
    loadMessages();
  }, [roomId, roomType]);

  return (
    <div>
      <div className='messages'>
        {messages.map((msg) => (
          <div key={msg.id}>
            <strong>{msg.user.name}:</strong> {msg.message}
            <small>{formatBroadcastTimestamp(msg.createdAt)}</small>
          </div>
        ))}
      </div>

      <div className='input-area'>
        <input
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={
            roomType === 'broadcast' ? 'Tulis pengumuman...' : 'Tulis pesan...'
          }
        />
        <input
          type='file'
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
        />
        <button onClick={handleSend}>Kirim</button>
      </div>
    </div>
  );
};
```

### 3. **Permission UI Components**

```typescript
import {
  canCreateBroadcast,
  canEditBroadcast,
  canDeleteBroadcast,
} from '@/services/broadcasts';

const BroadcastActions = ({
  broadcast,
  currentUser,
}: {
  broadcast: BroadcastMessage;
  currentUser: User;
}) => {
  const canEdit = canEditBroadcast(
    broadcast,
    currentUser.id,
    currentUser.role.name
  );
  const canDelete = canDeleteBroadcast(
    broadcast,
    currentUser.id,
    currentUser.role.name
  );
  const canCreate = canCreateBroadcast(currentUser.role.name);

  return (
    <div>
      {canCreate && <button>Buat Broadcast Baru</button>}
      {canEdit && <button>Edit</button>}
      {canDelete && <button>Hapus</button>}
    </div>
  );
};
```

## Validasi dan Error Handling

### 1. **Message Validation**

- ✅ Message tidak boleh kosong
- ✅ Maximum 2000 karakter (sesuai backend validation)
- ✅ Rate limiting 10 broadcast per 5 menit (ditangani backend)

### 2. **File Upload**

- ✅ Maximum 10 files per broadcast (sesuai backend)
- ✅ File validation dilakukan di backend

### 3. **Permission Checks**

```typescript
// Contoh permission checking
const handleCreateBroadcast = async (message: string, files?: File[]) => {
  if (!canCreateBroadcast(currentUser.role.name)) {
    showError('Hanya Admin dan Master yang dapat membuat broadcast');
    return;
  }

  const result = await createBroadcast(message, files);
  if (!result.success) {
    showError(result.message);
    return;
  }

  showSuccess('Broadcast berhasil dibuat');
  refreshMessages();
};
```

## Integration dengan Menu Chat

### 1. **Room List Structure**

```
Chat Menu:
├── 📢 Broadcast Room (room pertama)
├── 👤 User 1 (private chat)
├── 👤 User 2 (private chat)
└── ...
```

### 2. **Room Identification**

- **Broadcast Room**: `id = 'broadcast-room'`, `type = 'broadcast'`
- **Private Chats**: `id = userId`, `type = 'private'`

### 3. **Message Display**

- **Broadcast messages**: Ditampilkan sebagai pengumuman publik
- **Private messages**: Ditampilkan sebagai percakapan pribadi

## Deployment dan Configuration

### 1. **Environment Variables** (Tidak ada tambahan)

```env
NEXT_PUBLIC_API=http://localhost:4500/api/v1
```

### 2. **No Additional Backend Changes Required**

Implementasi ini menggunakan 100% endpoint yang sudah tersedia:

- ✅ `GET /broadcasts` - Untuk list broadcast
- ✅ `POST /broadcasts` - Untuk create broadcast
- ✅ `PUT /broadcasts/:id` - Untuk update broadcast
- ✅ `DELETE /broadcasts/:id` - Untuk delete broadcast
- ✅ `GET /broadcasts/stats` - Untuk statistik
- ✅ `GET /broadcasts/user/:userId` - Untuk user broadcasts

## Usage Examples

### 1. **Load Broadcast Room Messages**

```typescript
const loadBroadcastMessages = async () => {
  const result = await getChatRoomMessages('broadcast-room', 'broadcast', {
    page: 1,
    limit: 20,
  });

  if (result.success) {
    setBroadcastMessages(result.data);
  }
};
```

### 2. **Send Broadcast Message**

```typescript
const sendBroadcastMessage = async (message: string, files?: File[]) => {
  const result = await sendChatRoomMessage(
    'broadcast-room',
    'broadcast',
    message,
    files
  );

  if (result.success) {
    showSuccess('Broadcast terkirim');
    refreshMessages();
  } else {
    showError(result.message);
  }
};
```

### 3. **Check User Permissions**

```typescript
const BroadcastInputArea = ({ currentUser }: { currentUser: User }) => {
  const canSend = canCreateBroadcast(currentUser.role.name);

  if (!canSend) {
    return <div>Hanya Admin dan Master yang dapat mengirim broadcast.</div>;
  }

  return <div>{/* Input form untuk broadcast */}</div>;
};
```

## Benefits dari Implementasi Ini

### 1. **Zero Backend Changes**

- ✅ Menggunakan semua endpoint yang sudah ada
- ✅ Tidak perlu modifikasi database
- ✅ Tidak perlu tambahan API endpoints

### 2. **Seamless Integration**

- ✅ Broadcast muncul sebagai room chat biasa
- ✅ UI/UX konsisten dengan chat yang sudah ada
- ✅ Permission system sudah terintegrasi

### 3. **Maintainable**

- ✅ Code mengikuti pattern yang sudah ada
- ✅ Type-safe dengan TypeScript
- ✅ Error handling konsisten

### 4. **Scalable**

- ✅ Pagination support untuk broadcast messages
- ✅ Search functionality
- ✅ File upload support

---

**Status**: ✅ Implementasi selesai dan siap digunakan  
**Requirement**: Hanya perlu implementasi UI components  
**Backend**: Tidak perlu perubahan apapun  
**Integration**: Langsung bisa diintegrasikan ke menu chat existing

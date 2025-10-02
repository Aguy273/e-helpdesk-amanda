# PERBAIKAN FITUR CHAT - PRIVASI DAN KEAMANAN

## MASALAH YANG DITEMUKAN

### 1. **Masalah Privasi Utama**

- ❌ Setiap user dapat melihat **SEMUA chat dari user lain**
- ❌ Staff dapat melihat percakapan admin/master yang seharusnya privat
- ❌ Admin dapat melihat chat user lain tanpa batasan
- ❌ Tidak ada role-based access control yang proper

### 2. **Controller Backend Issues**

- `getAllChats()` mengembalikan semua chat tanpa filter user
- Tidak ada authorization check berdasarkan role
- `groupedChats` menampilkan data sensitive semua user
- Master dapat melihat semua, tapi tidak ada pembatasan untuk admin/staff

## SOLUSI YANG DIIMPLEMENTASIKAN

### 1. **Role-Based Chat Access**

#### **STAFF (User Biasa)**

- ✅ Hanya dapat melihat chat mereka sendiri
- ✅ Dapat mengirim pesan ke admin/master
- ✅ Dapat melihat respons dari admin/master terhadap mereka
- ❌ Tidak dapat melihat chat user lain

#### **ADMIN**

- ✅ Dapat melihat chat staff yang sudah mereka tanggapi
- ✅ Dapat merespons chat dari staff
- ✅ Dapat mengirim pesan ke master
- ❌ Tidak dapat melihat chat staff yang belum mereka tangani
- ❌ Tidak dapat melihat chat dari admin lain

#### **MASTER**

- ✅ Dapat melihat SEMUA chat untuk monitoring
- ✅ Dapat merespons chat dari staff
- ✅ Dapat melihat chat antar admin
- ✅ Dapat mengakses statistik chat lengkap

### 2. **Perbaikan Controller Backend**

#### **Authentication & Authorization**

```javascript
// Setiap endpoint sekarang memerlukan authentication
const userId = req.user?.id;
const userRole = req.user?.role?.name;

if (!userId || !userRole) {
  return res.status(401).json({
    success: false,
    message: 'Authentication required',
  });
}
```

#### **Role-Based Filtering**

```javascript
// STAFF - Hanya chat mereka sendiri
if (userRole === 'STAFF') {
  whereClause.userId = userId;
}

// ADMIN - Hanya chat yang sudah mereka tangani
if (userRole === 'ADMIN') {
  // Filter berdasarkan admin responses
  const adminResponses = await prisma.chatResponse.findMany({
    where: { adminId: userId, deletedAt: null },
  });
}

// MASTER - Semua chat (untuk monitoring)
if (userRole === 'MASTER') {
  // Akses penuh
}
```

### 3. **Endpoint Baru**

#### **`GET /chats/my-conversations`**

- Endpoint khusus untuk user melihat percakapan mereka sendiri
- Otomatis filter berdasarkan user yang login

#### **Authorization Checks**

```javascript
// Cek authorization untuk getUserConversation
if (currentUserRole === 'STAFF' && userId !== currentUserId) {
  return res.status(403).json({
    success: false,
    message: 'Staff can only access their own conversations',
  });
}

if (currentUserRole === 'ADMIN') {
  const hasParticipated = await prisma.chatResponse.findFirst({
    where: { adminId: currentUserId, chat: { userId: userId } },
  });

  if (!hasParticipated && userId !== currentUserId) {
    return res.status(403).json({
      success: false,
      message: 'You can only access conversations you participated in',
    });
  }
}
```

### 4. **Perbaikan Frontend Service**

#### **Type Safety**

```typescript
export interface ChatMessage {
  id: string;
  message: string;
  isFromUser: boolean;
  admin?: {
    id: string;
    name: string;
    email: string;
    role?: { name: string };
  };
  createdAt: string;
  updatedAt: string;
}
```

#### **Authorization Helper**

```typescript
export const canAccessConversation = (
  currentUserRole: string,
  currentUserId: string,
  conversationUserId: string,
  hasParticipated: boolean = false
): boolean => {
  if (currentUserRole === 'MASTER') return true;
  if (currentUserRole === 'STAFF') return currentUserId === conversationUserId;
  if (currentUserRole === 'ADMIN')
    return currentUserId === conversationUserId || hasParticipated;
  return false;
};
```

#### **Token-Based Authentication**

```typescript
const token = localStorage.getItem('authToken');
const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};
```

## KEAMANAN YANG DITINGKATKAN

### 1. **Data Isolation**

- Staff hanya melihat data mereka sendiri
- Admin hanya melihat chat yang relevan dengan mereka
- Master memiliki akses penuh untuk monitoring

### 2. **Authorization Matrix**

| Role   | Own Chat | Others Chat       | Admin Responses | All Stats | Monitor All |
| ------ | -------- | ----------------- | --------------- | --------- | ----------- |
| STAFF  | ✅       | ❌                | ✅ (to them)    | ❌        | ❌          |
| ADMIN  | ✅       | ✅ (participated) | ✅ (own)        | ❌        | ❌          |
| MASTER | ✅       | ✅                | ✅              | ✅        | ✅          |

### 3. **Audit Trail**

- Setiap aksi memiliki user authentication check
- Log error yang detail untuk debugging
- Soft delete untuk audit purposes

## CARA IMPLEMENTASI

### 1. **Copy Controller ke Backend**

```bash
# Copy file ini ke project backend Anda
cp fixed-controller/chat-controller.js /path/to/backend/controllers/
```

### 2. **Update Routes**

Pastikan routes menggunakan authentication middleware:

```javascript
// routes/chats.js
const auth = require('../middleware/auth'); // Authentication middleware

router.get('/', auth, chatController.getAllChats);
router.get('/my-conversations', auth, chatController.getMyConversations);
router.get('/user/:userId', auth, chatController.getUserConversation);
router.post('/send', auth, chatController.sendMessage);
router.post('/response', auth, chatController.sendResponse);
router.get('/stats', auth, chatController.getChatStats);
router.delete('/:id', auth, chatController.deleteMessage);
```

### 3. **Authentication Middleware**

Pastikan middleware auth mengisi `req.user` dengan data user dan role:

```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Should include id and role
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};
```

## TESTING SCENARIOS

### 1. **Staff Testing**

- Login sebagai staff
- Pastikan hanya melihat chat sendiri
- Coba akses chat user lain (harus gagal)

### 2. **Admin Testing**

- Login sebagai admin
- Respons chat dari staff
- Pastikan bisa melihat chat yang sudah direspons
- Coba akses chat yang belum direspons (harus gagal)

### 3. **Master Testing**

- Login sebagai master
- Pastikan bisa melihat semua chat
- Akses statistik chat
- Monitor semua percakapan

## KEUNTUNGAN IMPLEMENTASI INI

1. **Privacy Protection** - User hanya melihat data yang relevan
2. **GDPR Compliance** - Data protection yang lebih baik
3. **Role-Based Security** - Akses berdasarkan peran yang jelas
4. **Audit Ready** - Setiap aksi tercatat dengan user
5. **Scalable** - Mudah ditambah role baru di masa depan

## PERTIMBANGAN TAMBAHAN

1. **Rate Limiting** - Tambahkan rate limiting untuk mencegah spam
2. **Message Encryption** - Pertimbangkan enkripsi pesan sensitif
3. **Real-time Updates** - WebSocket untuk update real-time dengan authorization
4. **File Attachments** - Security check untuk file upload
5. **Message Moderation** - Automated content filtering jika diperlukan

---

✅ **SEKARANG SETIAP USER HANYA DAPAT MELIHAT CHAT YANG SESUAI DENGAN ROLE DAN AUTHORIZATION MEREKA**

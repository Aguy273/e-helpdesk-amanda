# Test Chat Integration Staff → Admin

## Langkah Testing

### 1. Setup Test Environment

```bash
# Pastikan aplikasi running
npm run dev
# atau
bun dev
```

### 2. Test Flow: Staff → Admin

#### A. Test sebagai Staff

1. Login sebagai Staff user

   - Email: `staff@helpdesk.com`
   - Password: `password123`

2. Buka halaman Staff Chat
   - Navigate ke `/dashboard/chat` atau buka StaffChatWindow
3. Kirim pesan test
   - Ketik: "Hello, this is a test message from staff"
   - Klik Send
   - Pastikan status indicator menunjukkan "Online" (hijau)
   - Cek console log: "Message sent to backend successfully"

#### B. Test sebagai Admin

1. **Buka tab baru** dan login sebagai Admin

   - Email: `admin@helpdesk.com`
   - Password: `password123`

2. Buka halaman Admin Chat

   - Navigate ke `/dashboard/chat`
   - Periksa ChatSidebar

3. **Verifikasi pesan staff muncul**
   - Cek bagian "Staff Messages"
   - Harus ada conversation dengan "Staff User"
   - Klik pada conversation staff
   - Pesan "Hello, this is a test message from staff" harus terlihat

#### C. Test Balasan Admin

1. Di ChatArea admin, ketik balasan

   - Ketik: "Hi staff, I received your message"
   - Klik Send

2. **Kembali ke tab staff**
   - Refresh atau tunggu auto-refresh
   - Balasan admin harus terlihat di StaffChatWindow

## Expected Results ✅

### Console Logs yang Benar

```javascript
// Di StaffChatWindow (Staff)
'Loaded backend messages: X';
'Message sent to backend successfully: {ChatMessage}';

// Di ChatSidebar (Admin)
'Loaded backend conversations: X';
'Staff conversations computed: {useBackendChats: true, conversationsCount: X}';

// Di ChatArea (Admin)
'Loaded staff conversation: X messages';
'Response sent to staff successfully';
```

### UI Status Indicators

- **Staff**: Status "Online" (hijau) - pesan terkirim ke backend
- **Admin**: Staff messages section terisi dengan conversation staff

## Common Issues & Solutions

### ❌ Issue 1: Status "Offline" di Staff

**Symptom**: Status indicator kuning, pesan "mode offline"
**Cause**: Backend API tidak responsif
**Solution**:

```javascript
// Check API endpoint
console.log('API URL:', process.env.NEXT_PUBLIC_API);
// Verify auth headers
console.log('Auth headers:', AuthManager.getAuthHeaders());
```

### ❌ Issue 2: Pesan Staff Tidak Muncul di Admin

**Symptom**: ChatSidebar admin kosong atau tidak ada staff messages
**Cause**:

1. Backend API `getAllChats()` gagal
2. Admin masih menggunakan local store instead of backend

**Debug**:

```javascript
// Di ChatSidebar, check console:
'useBackendChats: true'; // Harus true
'backendConversationsCount: X'; // Harus > 0 jika ada pesan staff
```

### ❌ Issue 3: Error "chatId placeholder"

**Symptom**: Admin tidak bisa balas pesan staff
**Cause**: ChatArea.tsx menggunakan placeholder chat ID
**Solution**: Update sendResponse call dengan real chat ID

### ❌ Issue 4: Auth Token Issues

**Symptom**: 401/403 errors di network tab
**Solution**:

```javascript
// Clear auth dan login ulang
localStorage.clear();
// Atau check AuthManager.getAuthHeaders()
```

## Performance Checks

### Network Tab Verification

1. **Staff mengirim pesan**:

   ```
   POST /api/v1/chats/send
   Status: 200
   Response: {success: true, data: {ChatMessage}}
   ```

2. **Admin load conversations**:

   ```
   GET /api/v1/chats
   Status: 200
   Response: {success: true, data: [ChatConversation]}
   ```

3. **Admin load specific staff conversation**:
   ```
   GET /api/v1/chats/user/{staffId}
   Status: 200
   Response: {success: true, data: {user, messages}}
   ```

## Success Criteria

✅ **Integration Successful** if:

1. Staff dapat mengirim pesan (status Online)
2. Admin dapat melihat pesan staff di ChatSidebar
3. Admin dapat membuka conversation staff di ChatArea
4. Admin dapat membalas pesan staff
5. Staff dapat melihat balasan admin
6. Semua API calls return 200 status
7. Console logs menunjukkan backend usage (bukan local store)

---

## API Endpoints yang Digunakan

| Endpoint                  | Method | Used By      | Purpose                          |
| ------------------------- | ------ | ------------ | -------------------------------- |
| `/chats/send`             | POST   | Staff        | Kirim pesan ke admin/master      |
| `/chats`                  | GET    | Admin/Master | Load semua conversations         |
| `/chats/user/{id}`        | GET    | Admin/Master | Load specific staff conversation |
| `/chats/my-conversations` | GET    | Staff        | Load balasan dari admin          |
| `/chats/response`         | POST   | Admin/Master | Balas pesan staff                |

## Fallback Behavior

Jika backend tidak tersedia:

- ✅ Staff masih bisa mengirim pesan (local store)
- ⚠️ Admin tidak akan melihat pesan (isolation)
- ✅ Status indicator akan menunjukkan "Offline"
- ✅ Error messages yang informatif
- ✅ Auto-retry mechanism tersedia

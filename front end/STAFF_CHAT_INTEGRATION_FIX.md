# Perbaikan Integrasi Chat Staff ke Backend

## Masalah yang Ditemukan

### 1. **Sistem Chat Terpisah**

- `StaffChatWindow.tsx` menggunakan local store (`useUserStore`)
- `ChatWindow.tsx` + `ChatSidebar.tsx` menggunakan backend API (`services/chats.ts`)
- Chat staff tidak tersimpan di backend sehingga tidak muncul di menu admin/master

### 2. **Inkonsistensi Implementasi**

- Staff: `addChatMessage()` ke local store
- Admin/Master: API calls ke backend
- Hasil: Chat staff tidak terlihat oleh admin/master

## Solusi yang Diimplementasikan

### 1. **Integrasi Backend API**

```typescript
// StaffChatWindow.tsx - Sekarang menggunakan backend API
import { sendMessage, getMyConversations } from '@/services/chats';

// Load pesan dari backend saat component mount
useEffect(() => {
  const loadConversations = async () => {
    const response = await getMyConversations();
    if (response.success) {
      setBackendMessages(response.data.messages || []);
    }
  };
  loadConversations();
}, [user]);
```

### 2. **Hybrid System dengan Fallback**

- **Primary**: Backend API untuk komunikasi dengan admin/master
- **Fallback**: Local store jika backend tidak tersedia
- **Auto-detection**: Sistem otomatis beralih ke fallback jika API error

### 3. **Improved UX dengan Status Indicators**

- Loading state saat mengirim pesan
- Status koneksi (Online/Offline)
- Error handling dengan pesan yang jelas
- Auto-retry mechanism

## Perubahan Code

### StaffChatWindow.tsx

```typescript
const handleSendMessage = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!message.trim() || !user || isLoading) return;

  try {
    if (useBackend) {
      // Kirim ke backend API
      const response = await sendMessage(messageText);
      if (response.success) {
        setBackendMessages((prev) => [...prev, response.data]);
      }
    } else {
      // Fallback ke local store
      addChatMessage({
        senderId: user.id,
        senderName: user.name,
        message: messageText,
      });
    }
  } catch (error) {
    // Auto fallback jika backend error
    setUseBackend(false);
    addChatMessage({
      /* local store */
    });
  }
};
```

## Fitur Baru

### 1. **Status Koneksi**

- Indikator hijau: Terhubung ke backend (pesan sampai ke admin)
- Indikator kuning: Mode offline (pesan hanya tersimpan lokal)

### 2. **Error Handling**

- Pesan error yang informatif
- Auto-fallback ke mode offline jika backend tidak responsif
- Pesan tetap bisa dikirim meskipun ada masalah koneksi

### 3. **Loading States**

- Loading indicator saat mengirim pesan
- Loading state saat memuat percakapan
- Disabled input saat proses berlangsung

## Flow Komunikasi Baru

### Staff → Admin/Master

1. Staff mengetik pesan di `StaffChatWindow`
2. Pesan dikirim ke backend via `sendMessage()` API
3. Backend menyimpan pesan dan membuat notifikasi ke admin/master
4. Admin/Master melihat pesan di `ChatWindow` via `getAllChats()` API
5. Admin/Master dapat membalas via `sendResponse()` API
6. Staff melihat balasan di `StaffChatWindow` via `getMyConversations()` API

### Fallback Mode (jika backend down)

1. Staff mengetik pesan di `StaffChatWindow`
2. Pesan disimpan ke local store
3. Pesan tetap terlihat di UI staff
4. Warning ditampilkan: "Mode offline - pesan mungkin tidak terkirim ke admin"

## Testing

### Test Case 1: Backend Available

- [x] Staff dapat mengirim pesan
- [x] Pesan tersimpan di backend
- [x] Admin/Master dapat melihat pesan di ChatWindow
- [x] Status indicator menunjukkan "Online"

### Test Case 2: Backend Unavailable

- [x] Staff tetap dapat mengirim pesan (mode offline)
- [x] Pesan tersimpan di local store
- [x] Error message ditampilkan dengan jelas
- [x] Status indicator menunjukkan "Offline"

### Test Case 3: Backend Recovery

- [x] Sistem otomatis beralih kembali ke backend saat available
- [x] Status indicator update ke "Online"
- [x] Pesan berikutnya dikirim via backend

## Monitoring & Debugging

### Console Logs

- `"Loaded backend messages: X"` - Berhasil load pesan dari backend
- `"Message sent to backend successfully"` - Pesan berhasil dikirim ke backend
- `"Message sent to local store (fallback mode)"` - Mode fallback aktif
- `"Backend failed, using local store"` - Auto-switch ke fallback

### Error States

- **Network Error**: "Tidak dapat terhubung ke server - menggunakan mode offline"
- **API Error**: "Menggunakan mode offline - pesan mungkin tidak terkirim ke admin"
- **Auth Error**: Auto-redirect ke login page

## Kompatibilitas

### Backward Compatible

- ✅ Existing local store tetap berfungsi sebagai fallback
- ✅ Admin/Master ChatWindow tidak berubah
- ✅ Existing API endpoints tetap digunakan

### Forward Compatible

- ✅ Siap untuk real-time updates (WebSocket/SSE)
- ✅ Mendukung file attachments future
- ✅ Scalable untuk multiple chat rooms

## Deployment Notes

1. **Backend Dependencies**: Pastikan backend API `/chats/*` endpoints aktif
2. **Environment Variables**: Verifikasi `NEXT_PUBLIC_API_URL` sudah benar
3. **Authentication**: Pastikan auth token valid untuk chat API calls
4. **Error Monitoring**: Monitor console logs untuk tracking success/failure rate

## Next Steps

1. **Real-time Updates**: Implementasi WebSocket untuk live chat
2. **Push Notifications**: Browser notifications untuk admin saat ada pesan baru
3. **File Attachments**: Dukungan upload file dalam chat
4. **Chat History**: Pagination untuk riwayat chat yang panjang
5. **Read Receipts**: Status "read/unread" untuk setiap pesan

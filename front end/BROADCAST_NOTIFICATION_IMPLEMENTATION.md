# Implementasi Notifikasi Broadcast - Amanda Helpdesk

## Overview

Fitur notifikasi broadcast telah berhasil diimplementasikan untuk mengirimkan notifikasi otomatis kepada user yang relevan ketika ada broadcast baru yang dibuat. Implementasi ini mengikuti pola yang sama dengan notifikasi chat yang sudah ada.

## Fitur Yang Diimplementasikan

### 1. **Notifikasi Otomatis untuk Broadcast Baru**

- Ketika user membuat broadcast baru, notifikasi otomatis dikirim kepada user yang relevan
- Notifikasi mengikuti hierarki role dan permission yang sudah ada

### 2. **Logic Notifikasi Berdasarkan Role**

#### **STAFF Broadcast:**

- Target: Semua ADMIN dan MASTER
- Logic: Staff broadcast biasanya berupa laporan atau permintaan bantuan yang perlu direspon oleh supervisor

#### **ADMIN Broadcast:**

- Target: Semua user (STAFF, ADMIN lain, MASTER)
- Logic: Admin broadcast bersifat umum dan perlu diketahui semua user

#### **MASTER Broadcast:**

- Target: Semua user (STAFF, ADMIN)
- Logic: Master broadcast bersifat penting dan harus diketahui seluruh tim

### 3. **Navigasi Otomatis ke Broadcast Room**

- Klik notifikasi broadcast akan mengarahkan user ke halaman chat
- Otomatis membuka broadcast room dengan parameter `?room=broadcast-room`
- User langsung dapat melihat broadcast baru dalam konteks yang tepat

## Technical Implementation

### 1. **Modified Files**

#### **services/broadcasts.ts**

```typescript
// Added notification parameter to createBroadcast
export const createBroadcast = async (
  message: string,
  files?: File[],
  notifyUsers?: boolean // NEW PARAMETER
): Promise<ApiResponse<BroadcastMessage>>
```

#### **components/BroadcastWindow.tsx**

```typescript
// Added notification logic
const sendBroadcastNotification = (broadcast: BroadcastMessage) => {
  // Logic untuk mengirim notifikasi berdasarkan role
  // Menggunakan addNotification dari useUserStore
};

// Modified createBroadcast call
const response = await createBroadcast(message, selectedFiles, true);
if (response.success && response.data) {
  sendBroadcastNotification(response.data);
}
```

#### **components/NotificationDropdown.tsx**

```typescript
// Added special handling for broadcast notifications
const handleNotificationClick = (notification: any) => {
  // Special handling for broadcast notifications
  if (notification.title?.includes('📢 Broadcast')) {
    router.push('/dashboard/chat?room=broadcast-room');
    setIsOpen(false);
    return;
  }
  // ... existing logic
};
```

#### **components/ChatWindow.tsx**

```typescript
// Added support for initial room selection
interface ChatWindowProps {
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
  initialSelectedRoom?: string | null; // NEW PROP
}

// Handle initial room selection from URL parameters
useEffect(() => {
  if (initialSelectedRoom) {
    setSelectedUserId(initialSelectedRoom);
  }
}, [initialSelectedRoom]);
```

#### **app/dashboard/chat/page.tsx**

```typescript
// Added URL parameter handling
const searchParams = useSearchParams();
const initialRoom = searchParams.get('room');

// Pass to ChatWindow
<ChatWindow
  currentUserRole={userRole as 'ADMIN' | 'MASTER'}
  initialSelectedRoom={initialRoom}
/>;
```

### 2. **Integration Points**

#### **useUserStore Integration**

- Menggunakan `addNotification` method yang sudah ada
- Menggunakan `allUsers` untuk mendapatkan list user untuk notifikasi
- Kompatibel dengan sistem notifikasi yang sudah ada

#### **Broadcast Service Integration**

- Notifikasi dikirim setelah broadcast berhasil dibuat
- Menggunakan response data dari API untuk informasi broadcast
- Error handling yang konsisten dengan service lain

## User Experience Flow

### 1. **User Membuat Broadcast**

1. User membuka chat dan masuk ke broadcast room
2. User menulis broadcast message
3. User menekan tombol send
4. Sistem membuat broadcast via API
5. **[NEW]** Sistem otomatis mengirim notifikasi ke user yang relevan

### 2. **User Menerima Notifikasi**

1. Notifikasi muncul di dropdown notification (icon bell)
2. Badge merah menunjukkan jumlah notifikasi unread
3. User melihat notifikasi dengan format: "📢 Broadcast Baru - [Sender Name] mengirim broadcast: [Preview]"

### 3. **User Mengklik Notifikasi**

1. User klik pada notifikasi broadcast
2. **[NEW]** Sistem otomatis navigate ke `/dashboard/chat?room=broadcast-room`
3. Chat page membaca parameter dan membuka broadcast room
4. User langsung melihat broadcast baru dalam konteks yang tepat

## Notification Format

```typescript
{
  userId: targetUser.id,
  title: '📢 Broadcast Baru',
  message: `${user.name} mengirim broadcast: "${truncatedMessage}"`,
  type: 'info',
  read: false,
  actionUrl: '/dashboard/chat',
}
```

### **Message Preview**

- Maximum 60 karakter dari broadcast message
- Jika lebih panjang, ditambahkan "..."
- Format: "[Sender Name] mengirim broadcast: '[Preview]'"

## Testing Scenarios

### 1. **Test Staff Broadcast**

1. Login sebagai STAFF
2. Buat broadcast baru
3. Verify: ADMIN dan MASTER menerima notifikasi
4. Verify: STAFF lain TIDAK menerima notifikasi

### 2. **Test Admin Broadcast**

1. Login sebagai ADMIN
2. Buat broadcast baru
3. Verify: Semua user (STAFF, ADMIN lain, MASTER) menerima notifikasi

### 3. **Test Master Broadcast**

1. Login sebagai MASTER
2. Buat broadcast baru
3. Verify: Semua user (STAFF, ADMIN) menerima notifikasi

### 4. **Test Navigation**

1. Login sebagai user yang menerima notifikasi
2. Klik notifikasi broadcast
3. Verify: Diarahkan ke chat page dengan broadcast room terbuka
4. Verify: Broadcast baru terlihat

## Compatibility & Backward Compatibility

### **Existing Features**

- ✅ Chat notifications tetap berfungsi normal
- ✅ Report notifications tetap berfungsi normal
- ✅ Broadcast functionality tetap berfungsi normal
- ✅ User permissions dan role-based access tetap sama

### **No Breaking Changes**

- Semua API endpoints tetap sama
- UI components tetap kompatibel
- User store interface tetap sama
- Routing tetap kompatibel

## Future Enhancements

### **Potential Improvements**

1. **Notification Preferences**: User bisa setting preference untuk broadcast notifications
2. **Broadcast Categories**: Different notification logic based on broadcast category
3. **Real-time Updates**: WebSocket integration untuk real-time notifications
4. **Email/SMS**: External notification channels untuk broadcast penting
5. **Notification History**: Dedicated page untuk melihat history broadcast notifications

### **Performance Optimizations**

1. **Batch Notifications**: Send multiple notifications dalam batch untuk efficiency
2. **Caching**: Cache user list untuk mengurangi database calls
3. **Debouncing**: Prevent spam notifications dari user yang rapidly send broadcasts

## Conclusion

Implementasi notifikasi broadcast telah berhasil diselesaikan dengan:

- ✅ Integration yang seamless dengan sistem yang sudah ada
- ✅ Role-based notification logic yang tepat
- ✅ User experience yang intuitive
- ✅ Backward compatibility yang terjaga
- ✅ Extensible architecture untuk future enhancements

Fitur ini meningkatkan komunikasi tim dengan memastikan broadcast penting tidak terlewat dan user dapat dengan mudah mengakses broadcast baru melalui notifikasi system.

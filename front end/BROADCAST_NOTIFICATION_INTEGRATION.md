# Broadcast Notification Integration

## Overview

Sistem notifikasi broadcast telah diintegrasikan dengan userStore untuk menampilkan broadcast terbaru sebagai notification di dashboard, mirip dengan notification chat baru.

## Features

### 🔔 Auto Notification

- Sistem secara otomatis mengecek broadcast terbaru setiap 30 detik
- Jika ada broadcast baru, akan muncul notification di dashboard
- Notification hanya muncul sekali per broadcast (menggunakan localStorage untuk tracking)

### 🚀 Auto Polling

- Polling dimulai secara otomatis setelah login berhasil (delay 2 detik)
- Polling juga dimulai saat session di-restore dari localStorage
- Polling dihentikan secara otomatis saat logout

### 🎯 Smart Notification

- Notification menampilkan preview message (60 karakter pertama)
- Link langsung ke broadcast room: `/dashboard/chat?room=broadcast-room`
- Menggunakan emoji 📢 untuk membedakan dari notification lain

## API Integration

Menggunakan endpoint `getLatestBroadcasts()` dari service broadcasts:

```typescript
// Response format
{
    "success": true,
    "message": "Latest broadcasts retrieved successfully",
    "data": {
        "id": "cmg8beysa0001opwwgcwihweq",
        "message": "asdasdsa",
        "userId": "d7f7cc91-4a22-4f7f-b059-a1c6dff82d64",
        "files": [],
        "createdAt": "2025-10-01T18:23:50.930Z",
        "updatedAt": "2025-10-01T18:23:50.930Z",
        "deletedAt": null
    }
}
```

## New UserStore Methods

### `checkLatestBroadcast()`

```typescript
// Manually check for latest broadcast
await checkLatestBroadcast();
```

### `startBroadcastPolling()`

```typescript
// Start auto-polling (30 seconds interval)
const interval = startBroadcastPolling();
```

### `stopBroadcastPolling()`

```typescript
// Stop auto-polling
stopBroadcastPolling();
```

### `refreshBroadcastNotifications()`

```typescript
// Force refresh (alias for checkLatestBroadcast)
await refreshBroadcastNotifications();
```

## Usage Examples

### Basic Usage

```typescript
import { useUserStore } from '@/store/userStore';

function Dashboard() {
  const { checkLatestBroadcast, refreshBroadcastNotifications } =
    useUserStore();

  // Manual check
  const handleRefreshBroadcast = async () => {
    await refreshBroadcastNotifications();
  };

  return (
    <button onClick={handleRefreshBroadcast}>🔄 Check New Broadcasts</button>
  );
}
```

### Advanced Usage

```typescript
import { useUserStore } from '@/store/userStore';

function BroadcastManager() {
  const {
    startBroadcastPolling,
    stopBroadcastPolling,
    broadcastPollingInterval,
  } = useUserStore();

  const togglePolling = () => {
    if (broadcastPollingInterval) {
      stopBroadcastPolling();
    } else {
      startBroadcastPolling();
    }
  };

  return (
    <button onClick={togglePolling}>
      {broadcastPollingInterval ? 'Stop' : 'Start'} Broadcast Polling
    </button>
  );
}
```

## State Management

### New State Properties

```typescript
interface UserStore {
  broadcastPollingInterval: NodeJS.Timeout | null;

  // New methods
  checkLatestBroadcast: () => Promise<void>;
  startBroadcastPolling: () => NodeJS.Timeout;
  stopBroadcastPolling: () => void;
  refreshBroadcastNotifications: () => Promise<void>;
}
```

### Local Storage

- `lastSeenBroadcastId`: Stores the last seen broadcast ID to prevent duplicate notifications

## Automatic Behavior

### On Login

1. User logs in successfully
2. After 2 seconds delay, `startBroadcastPolling()` is called
3. System checks for latest broadcast every 30 seconds
4. New broadcasts trigger notifications

### On Session Restore

1. App starts and checks authentication
2. If valid session found, loads initial data
3. After 2 seconds delay, starts broadcast polling
4. Continues polling until logout

### On Logout

1. Stops broadcast polling
2. Clears polling interval
3. Resets broadcastPollingInterval to null

## Notification Format

```typescript
{
  userId: currentUser.id,
  title: '📢 Broadcast Terbaru',
  message: 'Broadcast baru: "Truncated message..."',
  type: 'info',
  read: false,
  actionUrl: '/dashboard/chat?room=broadcast-room'
}
```

## Performance Considerations

- Polling interval: 30 seconds (can be adjusted)
- Automatic cleanup on logout/error
- Uses localStorage to prevent duplicate notifications
- Minimal API calls (only latest broadcast, not all)

## Error Handling

- Network errors are logged but don't break the app
- Failed API calls don't stop polling
- Polling automatically stops if user becomes unauthenticated
- Graceful cleanup on component unmount/logout

## Integration Points

### Dashboard Components

- Notification dropdown will show broadcast notifications
- Click notification leads to broadcast room
- Same UI as chat notifications

### Broadcast Room

- Users can see all broadcasts in the room
- Latest broadcast notification links directly here
- Real-time updates when new broadcasts are created

This integration provides a seamless experience where users are immediately notified of new broadcasts, similar to how they receive chat notifications.

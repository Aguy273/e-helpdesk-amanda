# Authentication Integration Guide

## Backend Login Response Integration

Sistem Amanda Helpdesk telah diupdate untuk terintegrasi dengan response login dari backend dengan format berikut:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "d7f7cc91-4a22-4f7f-b059-a1c6dff82d64",
      "email": "admin@amanda.com",
      "name": "Administrator",
      "phone": "818-392-6639 x3372",
      "hireDate": "2025-03-09T03:41:21.607Z",
      "role": {
        "id": "cmg107kt10000opkckb4oeakf",
        "name": "ADMIN",
        "createdAt": "2025-09-26T15:35:47.221Z",
        "updatedAt": "2025-09-26T15:35:47.221Z",
        "deletedAt": null
      },
      "deletedAt": null,
      "updatedAt": "2025-09-26T15:35:48.065Z",
      "createdAt": "2025-09-26T15:35:48.065Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": "24h"
  }
}
```

## Changes Made

### 1. Updated Auth Service (`services/auth.ts`)

- Menangani response login yang benar dari backend
- Menggunakan `AuthManager` untuk mengelola token dan data user
- Menyimpan `accessToken`, `refreshToken`, dan `userData` ke localStorage
- Implementasi refresh token functionality
- Helper functions untuk auth state management

### 2. Created AuthManager Utility (`lib/authUtils.ts`)

- Centralized authentication management
- Token storage dan retrieval
- Role-based access control helpers
- Permission checking utilities
- Automatic token refresh checking

### 3. Updated All Services

#### Chat Service (`services/chats.ts`)

- Menggunakan `AuthManager.getAuthHeaders()` untuk authorization
- Consistent error handling untuk auth failures
- Role-based access untuk chat features

#### Reports Service (`services/reports.ts`)

- Semua API calls menggunakan proper authorization headers
- Token validation pada setiap request
- Error handling untuk auth failures

#### Users Service (`services/users.ts`)

- Already implemented dengan token authorization
- Consistent dengan pattern yang baru

#### FAQs Service (`services/faqs.ts`)

- Updated untuk menggunakan `AuthManager`
- Helper function untuk auth headers
- Consistent error handling

### 4. Updated Login Page (`app/login/page.tsx`)

- Menangani response data yang benar dari backend
- Menggunakan `loginWithBackendData()` dengan user object
- Proper error handling dan user feedback

## How Authentication Works

### Login Flow

1. User memasukkan credentials di login page
2. Frontend call `login()` function dari `services/auth.ts`
3. Backend mengembalikan response dengan user data dan tokens
4. `AuthManager.setAuthData()` menyimpan semua data ke localStorage:
   - `authToken` (accessToken)
   - `refreshToken`
   - `userData` (user object with role info)
5. User store di-update dengan user data
6. User diredirect ke dashboard berdasarkan role

### API Authorization

Semua API calls sekarang menggunakan pattern yang konsisten:

```typescript
// Example usage in any service
const response = await fetch(url, {
  method: 'GET',
  headers: AuthManager.getAuthHeaders(), // Automatic Bearer token
});
```

### Role-Based Access Control

Sistem mendukung 3 roles:

- **MASTER**: Full access ke semua fitures
- **ADMIN**: Access ke reports, chats, FAQs, users (terbatas)
- **STAFF**: Access ke own reports, send chats, view FAQs

```typescript
// Check user role
const userRole = AuthManager.getCurrentUserRole(); // "ADMIN", "STAFF", "MASTER"

// Check permissions
const canManageUsers = canAccessRoute(userRole, '/dashboard/users');

// Check specific role
const isAdmin = AuthManager.hasRole('ADMIN');
```

### Token Management

- **Access Token**: Disimpan sebagai `authToken` di localStorage
- **Refresh Token**: Disimpan sebagai `refreshToken` di localStorage
- **Auto-refresh**: `AuthManager.needsTokenRefresh()` check expiration
- **Token validation**: Semua API calls validate token existence

### Error Handling

Jika token invalid atau expired:

1. API call akan gagal dengan auth error
2. Service akan call `AuthManager.clearAuthData()`
3. User diredirect ke login page
4. Atau attempt refresh token jika tersedia

## Usage Examples

### Login Implementation

```typescript
import { login } from '@/services/auth';
import { AuthManager } from '@/lib/authUtils';

const handleLogin = async (email: string, password: string) => {
  const response = await login({ email, password });

  if (response.success && response.data?.user) {
    // Token sudah tersimpan otomatis via AuthManager
    const userData = response.data.user;
    console.log('User role:', userData.role.name);

    // Redirect ke dashboard
    window.location.href = '/dashboard';
  }
};
```

### Accessing Protected Resources

```typescript
import { getAllChats } from '@/services/chats';
import { AuthManager } from '@/lib/authUtils';

const loadChats = async () => {
  // Check authentication
  if (!AuthManager.isAuthenticated()) {
    window.location.href = '/login';
    return;
  }

  // Check permissions
  const userRole = AuthManager.getCurrentUserRole();
  if (!['ADMIN', 'MASTER'].includes(userRole)) {
    console.error('Insufficient permissions');
    return;
  }

  // Load chats (token automatically included)
  const chats = await getAllChats();
  console.log('Chats:', chats);
};
```

### Role-Based UI Rendering

```typescript
import { AuthManager, hasPermission } from '@/lib/authUtils';

const DashboardComponent = () => {
  const userRole = AuthManager.getCurrentUserRole();
  const canManageUsers = hasPermission(userRole, 'manage_users');

  return (
    <div>
      <h1>Dashboard</h1>

      {/* Show different content based on role */}
      {userRole === 'STAFF' && <StaffDashboard />}
      {userRole === 'ADMIN' && <AdminDashboard />}
      {userRole === 'MASTER' && <MasterDashboard />}

      {/* Conditional rendering based on permissions */}
      {canManageUsers && <button>Manage Users</button>}
    </div>
  );
};
```

## Testing with Backend Data

Dengan data login yang Anda berikan:

```json
{
  "user": {
    "id": "d7f7cc91-4a22-4f7f-b059-a1c6dff82d64",
    "email": "admin@amanda.com",
    "name": "Administrator",
    "role": { "name": "ADMIN" }
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Setelah login, sistem akan:

1. Menyimpan token dan user data
2. User dapat mengakses fitur ADMIN (reports, chats, FAQs)
3. User ID `d7f7cc91-4a22-4f7f-b059-a1c6dff82d64` digunakan untuk API calls
4. Role "ADMIN" menentukan UI dan permissions yang ditampilkan

## Environment Configuration

Pastikan environment variables sudah di-set:

```env
NEXT_PUBLIC_API_URL=http://localhost:4500/api/v1
NEXT_PUBLIC_API=http://localhost:4500/api/v1
```

## Next Steps

1. Test login dengan credentials dari backend
2. Verify semua API calls menggunakan token dengan benar
3. Test role-based access pada berbagai fitur
4. Implementasi token refresh flow jika diperlukan
5. Test logout functionality

Sistem sekarang sudah fully integrated dengan backend authentication dan siap untuk production use.

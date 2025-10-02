# Broadcasts API Endpoints

## Overview

Sistem broadcasts adalah fitur room chat untuk menginformasikan segala sesuatu terkait pekerjaan seperti kebutuhan kerja, ganti tinta, dll.

## Authentication

Semua endpoints memerlukan authentication token yang valid dalam header:

```
Authorization: Bearer <token>
```

## Endpoints

### 1. GET /broadcasts

**Deskripsi**: Mendapatkan semua broadcast messages  
**Akses**: Semua user yang sudah login  
**Query Parameters**:

- `page` (optional): Halaman (default: 1)
- `limit` (optional): Jumlah item per halaman (default: 20)
- `search` (optional): Pencarian berdasarkan message atau nama user

**Response**:

```json
{
  "success": true,
  "message": "Broadcasts retrieved successfully",
  "data": [
    {
      "id": "broadcast_id",
      "message": "Pesan broadcast",
      "files": ["url1", "url2"],
      "createdAt": "2025-10-01T16:39:18.000Z",
      "updatedAt": "2025-10-01T16:39:18.000Z",
      "user": {
        "id": "user_id",
        "name": "Admin Name",
        "email": "admin@example.com",
        "role": {
          "name": "ADMIN"
        }
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 100,
    "itemsPerPage": 20
  }
}
```

### 2. GET /broadcasts/:id

**Deskripsi**: Mendapatkan broadcast berdasarkan ID  
**Akses**: Semua user yang sudah login

### 3. POST /broadcasts

**Deskripsi**: Membuat broadcast baru  
**Akses**: ADMIN, MASTER, STAFF  
**Rate Limit**: 10 broadcasts per 5 menit  
**Content-Type**: `multipart/form-data`

**Body**:

- `message` (required): Pesan broadcast (max 2000 karakter)
- `files` (optional): File attachment (max 10 files)

### 4. PUT /broadcasts/:id

**Deskripsi**: Update broadcast  
**Akses**: ADMIN/STAFF (hanya broadcast sendiri), MASTER (semua broadcast)  
**Content-Type**: `multipart/form-data`

**Body**:

- `message` (optional): Pesan broadcast baru
- `files` (optional): File baru
- `keepExistingFiles` (optional): "true" untuk mempertahankan file lama

### 5. DELETE /broadcasts/:id

**Deskripsi**: Hapus broadcast  
**Akses**: ADMIN/STAFF (hanya broadcast sendiri), MASTER (semua broadcast)

### 6. GET /broadcasts/stats

**Deskripsi**: Mendapatkan statistik broadcast  
**Akses**: MASTER

**Response**:

```json
{
  "success": true,
  "data": {
    "totalBroadcasts": 150,
    "broadcastsToday": 5,
    "broadcastsThisWeek": 25,
    "totalAuthors": 8,
    "recentBroadcasts": [...],
    "authorStats": [...]
  }
}
```

### 7. GET /broadcasts/user/:userId

**Deskripsi**: Mendapatkan broadcast dari user tertentu  
**Akses**: ADMIN/MASTER (semua user), STAFF (hanya milik sendiri)

## Role Permissions

### STAFF

- ✅ Melihat semua broadcasts
- ✅ Melihat detail broadcast
- ✅ Melihat broadcast milik sendiri
- ✅ Membuat broadcast baru
- ✅ Update broadcast milik sendiri
- ✅ Hapus broadcast milik sendiri

### ADMIN

- ✅ Melihat semua broadcasts
- ✅ Membuat broadcast baru
- ✅ Update broadcast milik sendiri
- ✅ Hapus broadcast milik sendiri
- ❌ Update/hapus broadcast admin lain

### MASTER

- ✅ Semua akses ADMIN
- ✅ Update/hapus broadcast siapapun
- ✅ Melihat statistik broadcast

## File Upload

- Mendukung upload multiple files (max 10)
- File akan disimpan di folder `uploads/broadcasts/`
- URL file akan disimpan dalam array `files`
- Saat update: bisa mempertahankan file lama atau replace semua

## Error Responses

```json
{
  "success": false,
  "message": "Error message"
}
```

## Status Codes

- `200`: Success
- `201`: Created
- `400`: Bad Request (validation error)
- `401`: Unauthorized
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `429`: Too Many Requests (rate limit)
- `500`: Internal Server Error

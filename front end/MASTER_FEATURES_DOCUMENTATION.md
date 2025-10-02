# Dokumentasi Fitur MASTER - Chat Monitoring & Export Laporan

## Overview

Dokumen ini menjelaskan implementasi dua fitur khusus untuk role MASTER:

1. **Chat Monitoring** - Monitoring semua percakapan chat
2. **Export Laporan** - Export data laporan dalam format CSV/Excel

---

## 1. Chat Monitoring

### Deskripsi

Role MASTER dapat memonitor semua percakapan chat yang dilakukan oleh admin dan staff dalam sistem.

### Fitur

- Melihat statistik chat (total chat, respons, pengguna aktif)
- Daftar semua percakapan dengan detail pengguna
- Preview pesan terakhir untuk setiap percakapan
- Modal detail untuk melihat seluruh riwayat percakapan
- Pencarian berdasarkan nama, email, atau isi pesan

### Akses

- URL: `/dashboard/chat/monitor`
- Hanya dapat diakses oleh user dengan role **MASTER**
- Tombol akses tersedia di Navbar (ikon mata) sebelah tombol Chat

### File Terkait

- `app/dashboard/chat/monitor/page.tsx` - Halaman utama monitoring
- `components/Navbar.tsx` - Link navigasi untuk MASTER
- `services/chats.ts` - Service untuk mendapatkan data chat

---

## 2. Export Laporan

### Deskripsi

Role MASTER dapat mengexport data laporan ke dalam format CSV atau Excel dengan berbagai opsi filter.

### Fitur

- Export dalam format CSV atau Excel
- Filter berdasarkan:
  - Status laporan (All, Pending, In Progress, dll)
  - Pelapor/User tertentu
  - Rentang tanggal (dari/sampai)
- Progress indicator saat proses export
- Toast notification untuk feedback

### Data yang Diexport

- Timestamp/Waktu
- ID Laporan
- Judul Laporan
- Nama Pelapor
- Email Pelapor
- Role Pelapor
- Nomor HP/WhatsApp Pelapor
- Kota/Alamat
- Deskripsi Masalah
- Status
- Prioritas
- Kategori
- Admin yang Mengerjakan
- Tanggal Dibuat
- Terakhir Update
- Total Response

### Akses

- Tombol "Export Data" di halaman `/dashboard/reports`
- Hanya visible untuk user dengan role **MASTER**
- Modal popup dengan berbagai opsi filter

### File Terkait

- `components/ExportReportsModal.tsx` - Modal untuk pilihan export
- `hooks/useReportExport.ts` - Hook untuk logic export
- `lib/exportUtils.ts` - Utility functions untuk export CSV/Excel
- `components/Toast.tsx` - Komponen notifikasi
- `app/dashboard/reports/page.tsx` - Integrasi tombol export

---

## Keamanan

### Role-based Access Control

- Fitur chat monitoring hanya dapat diakses role **MASTER**
- Fitur export laporan hanya dapat diakses role **MASTER**
- Backend service sudah mengimplementasikan role-based filtering
- UI elements (tombol, link) hanya tampil untuk role yang sesuai

### Data Protection

- Export data menggunakan authentication token
- Semua request ke backend menggunakan Authorization header
- Data sensitive seperti password tidak di-export

---

## Penggunaan

### Chat Monitoring

1. Login sebagai user dengan role MASTER
2. Akses halaman Reports atau Chat
3. Klik tombol "Monitor" di sebelah tombol Chat di Navbar
4. Gunakan search box untuk mencari percakapan tertentu
5. Klik "Lihat" pada percakapan untuk melihat detail lengkap

### Export Laporan

1. Login sebagai user dengan role MASTER
2. Akses halaman Reports (`/dashboard/reports`)
3. Klik tombol "Export Data" (hijau dengan ikon download)
4. Pilih format export (CSV atau Excel)
5. Atur filter sesuai kebutuhan (opsional)
6. Klik tombol "Export CSV" atau "Export Excel"
7. File akan otomatis ter-download ke komputer

---

## Error Handling

### Chat Monitoring

- Jika tidak ada percakapan, tampil pesan "Tidak ada percakapan ditemukan"
- Loading state saat fetch data
- Error handling untuk gagal load statistik atau percakapan

### Export Laporan

- Progress indicator dengan persentase
- Toast notification untuk success/error feedback
- Validasi filter input (rentang tanggal)
- Handling untuk kasus tidak ada data yang diexport

---

## Future Enhancements

### Chat Monitoring

- Real-time updates menggunakan WebSocket
- Filter berdasarkan tanggal
- Export chat logs
- Analitik percakapan (response time, sentiment, dll)

### Export Laporan

- Export dalam format PDF
- Scheduled exports (otomatis kirim email)
- Custom column selection
- Export dengan grafik/chart
- Batch operations (bulk actions)

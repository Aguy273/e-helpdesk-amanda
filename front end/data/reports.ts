import type { Report } from '@/types';

export const dummyReports: Report[] = [
  {
    id: '1',
    title: 'Masalah Koneksi Internet',
    description:
      'Internet di lantai 2 sering terputus dan menyebabkan gangguan kerja. Sudah berlangsung selama 3 hari terakhir.',
    status: 'PENDING',
    userId: '3',
    images: [],
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
    user: {
      id: '3',
      name: 'Staff User',
      email: 'staff@amanda.com',
      role: {
        name: 'STAFF',
      },
    },
    responses: [],
    // Legacy fields for backward compatibility
    category: 'IT Support',
    priority: 'high',
    createdBy: '3',
    assignedTo: '2',
  },
  {
    id: '2',
    title: 'Printer Tidak Berfungsi',
    description:
      'Printer Canon di ruang admin tidak bisa mencetak. Lampu indikator berkedip merah.',
    status: 'IN_PROGRESS',
    userId: '3',
    images: [],
    createdAt: '2024-01-14T14:30:00Z',
    updatedAt: '2024-01-15T09:00:00Z',
    user: {
      id: '3',
      name: 'Staff User',
      email: 'staff@amanda.com',
      role: {
        name: 'STAFF',
      },
    },
    responses: [],
    // Legacy fields for backward compatibility
    category: 'Hardware',
    priority: 'medium',
    createdBy: '3',
    assignedTo: '2',
  },
  {
    id: '3',
    title: 'Aplikasi Payroll Error',
    description:
      'Sistem payroll menampilkan error saat generate laporan bulanan.',
    status: 'RESOLVED',
    userId: '3',
    images: [],
    createdAt: '2024-01-13T11:15:00Z',
    updatedAt: '2024-01-14T16:45:00Z',
    user: {
      id: '3',
      name: 'Staff User',
      email: 'staff@amanda.com',
      role: {
        name: 'STAFF',
      },
    },
    responses: [],
    // Legacy fields for backward compatibility
    category: 'Software',
    priority: 'high',
    createdBy: '3',
    assignedTo: '2',
  },
  {
    id: '4',
    title: 'Permintaan Instalasi Software',
    description: 'Membutuhkan instalasi Adobe Photoshop untuk tim design.',
    status: 'PENDING',
    userId: '3',
    images: [],
    createdAt: '2024-01-12T09:20:00Z',
    updatedAt: '2024-01-12T09:20:00Z',
    user: {
      id: '3',
      name: 'Staff User',
      email: 'staff@amanda.com',
      role: {
        name: 'STAFF',
      },
    },
    responses: [],
    // Legacy fields for backward compatibility
    category: 'Software',
    priority: 'low',
    createdBy: '3',
    assignedTo: undefined,
  },
  {
    id: '5',
    title: 'Keyboard Rusak',
    description: 'Beberapa tombol keyboard di workstation 15 tidak berfungsi.',
    status: 'IN_PROGRESS',
    userId: '3',
    images: [],
    createdAt: '2024-01-11T13:45:00Z',
    updatedAt: '2024-01-12T08:30:00Z',
    user: {
      id: '3',
      name: 'Staff User',
      email: 'staff@amanda.com',
      role: {
        name: 'STAFF',
      },
    },
    responses: [],
    // Legacy fields for backward compatibility
    category: 'Hardware',
    priority: 'medium',
    createdBy: '3',
    assignedTo: '2',
  },
];

export const reportCategories = [
  'IT Support',
  'Hardware',
  'Software',
  'Network',
  'Security',
  'General',
];

export const reportPriorities = [
  { value: 'low', label: 'Low', color: 'bg-green-100 text-green-800' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'high', label: 'High', color: 'bg-red-100 text-red-800' },
];

export const reportStatuses = [
  {
    value: 'PENDING',
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800',
  },
  {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    color: 'bg-blue-100 text-blue-800',
  },
  {
    value: 'RESOLVED',
    label: 'Resolved',
    color: 'bg-green-100 text-green-800',
  },
  { value: 'CLOSED', label: 'Closed', color: 'bg-gray-100 text-gray-800' },
];

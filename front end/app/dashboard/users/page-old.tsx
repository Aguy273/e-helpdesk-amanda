'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Users,
  BarChart3,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import { UserModal } from '@/components/UserModal';
import { DeleteUserModal } from '@/components/DeleteUserModal';
import * as userService from '@/services/users';
import type { User as UserType, Role, PaginationInfo } from '@/types';

export default function UsersPage() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();
  
  // State for users data
  const [users, setUsers] = useState<UserType[]>([]);
  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    usersByRole: [] as Array<{ roleName: string; count: number }>,
    recentUsers: 0,
  });

  // State for UI
  const [isLoading, setIsLoading] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserType | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Check authentication and permissions
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    
    if (user && user.role?.name !== 'MASTER' && user.role?.name !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, user, router]);

  // Load users data
  const loadUsers = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const response = await userService.getAllUsers({
        page: pagination.currentPage,
        limit: pagination.itemsPerPage,
        search: searchTerm || undefined,
        roleFilter: roleFilter || undefined,
      });

      if (response.success) {
        setUsers(response.data);
        if (response.pagination) {
          setPagination(response.pagination);
        }
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Gagal memuat data users');
      console.error('Error loading users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Load available roles
  const loadAvailableRoles = async () => {
    try {
      const response = await userService.getAvailableRoles();
      if (response.success) {
        setAvailableRoles(response.data);
      }
    } catch (err) {
      console.error('Error loading roles:', err);
    }
  };

  // Load user statistics
  const loadUserStats = async () => {
    try {
      const response = await userService.getUserStats();
      if (response.success) {
        setUserStats(response.data);
      }
    } catch (err) {
      console.error('Error loading user stats:', err);
    }
  };

  // Load initial data
  useEffect(() => {
    if (user && (user.role?.name === 'MASTER' || user.role?.name === 'ADMIN')) {
      loadUsers();
      loadAvailableRoles();
      loadUserStats();
    }
  }, [user]);

  // Reload users when pagination, search, or filter changes
  useEffect(() => {
    if (user && (user.role?.name === 'MASTER' || user.role?.name === 'ADMIN')) {
      const timeoutId = setTimeout(() => {
        loadUsers();
      }, 500); // Debounce search

      return () => clearTimeout(timeoutId);
    }
  }, [pagination.currentPage, searchTerm, roleFilter]);

  // Loading state
  if (
    !isAuthenticated ||
    !user ||
    (user.role?.name !== 'MASTER' && user.role?.name !== 'ADMIN')
  ) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  const getPageTitle = () => {
    switch (user.role?.name) {
      case 'MASTER':
        return 'Kelola Semua Users';
      case 'ADMIN':
        return 'Kelola Staff';
      default:
        return 'Kelola Users';
    }
  };

  const getPageDescription = () => {
    switch (user.role?.name) {
      case 'MASTER':
        return 'Kelola semua admin dan staff dalam sistem';
      case 'ADMIN':
        return 'Kelola staff yang berada di bawah supervisi Anda';
      default:
        return 'Kelola users';
    }
  };

  const getAvailableRoles = () => {
    if (user.role?.name === 'MASTER') {
      return [
        { value: 'ADMIN', label: 'Admin' },
        { value: 'STAFF', label: 'Staff' },
      ];
    } else {
      return [{ value: 'STAFF', label: 'Staff' }];
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingUser && !formData.password) {
      alert('Password harus diisi untuk user baru');
      return;
    }

    if (formData.password && formData.password.length < 6) {
      alert('Password minimal 6 karakter');
      return;
    }

    if (editingUser) {
      const updateData: any = {
        name: formData.name,
        email: formData.email,
        role: {
          ...editingUser.role,
          name: formData.role,
        },
        address: formData.address,
      };

      if (formData.password) {
        updateData.password = formData.password;
      }

      updateUserById(editingUser.id, updateData);
    } else {
      addUser({
        name: formData.name,
        email: formData.email,
        role: {
          id: `role-${Date.now()}`,
          name: formData.role,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        address: formData.address,
        password: formData.password,
      });
    }

    setShowModal(false);
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      role: 'STAFF',
      address: '',
      password: '',
    });
    setShowPassword(false);
  };

  const handleEdit = (editUser: UserType) => {
    setEditingUser(editUser);
    setFormData({
      name: editUser.name,
      email: editUser.email,
      role: editUser.role?.name as 'ADMIN' | 'STAFF',
      address: editUser.address || '',
      password: '',
    });
    setShowModal(true);
  };

  const handleDelete = (userId: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus user ini?')) {
      deleteUser(userId);
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      role: 'STAFF',
      address: '',
      password: '',
    });
    setShowPassword(false);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'MASTER':
        return 'bg-purple-100 text-purple-800';
      case 'ADMIN':
        return 'bg-blue-100 text-blue-800';
      case 'STAFF':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat showUsers />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='mb-8 flex justify-between items-center'>
          <div>
            <h1 className='text-3xl font-bold text-gray-900'>
              {getPageTitle()}
            </h1>
            <p className='text-gray-600 mt-2'>{getPageDescription()}</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className='bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors duration-200 flex items-center space-x-2'
          >
            <Plus className='w-4 h-4' />
            <span>Tambah User</span>
          </button>
        </div>

        <div className='bg-white rounded-lg shadow-md overflow-hidden'>
          <div className='overflow-x-auto'>
            <table className='min-w-full divide-y divide-gray-200'>
              <thead className='bg-gray-50'>
                <tr>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    User
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Email
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Role
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className='bg-white divide-y divide-gray-200'>
                {manageableUsers.map((userData) => (
                  <tr
                    key={userData.id}
                    className='hover:bg-gray-50 transition-colors duration-200'
                  >
                    <td className='px-6 py-4 whitespace-nowrap'>
                      <div className='flex items-center'>
                        <img
                          src={userData.avatar || '/placeholder.svg'}
                          alt={userData.name}
                          className='w-10 h-10 rounded-full object-cover mr-4'
                        />
                        <div>
                          <div className='text-sm font-medium text-gray-900'>
                            {userData.name}
                          </div>
                          <div className='text-sm text-gray-500'>
                            {userData.address}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                      {userData.email}
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap'>
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleBadgeColor(
                          userData.role?.name || ''
                        )}`}
                      >
                        {userData.role?.name}
                      </span>
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                      <div className='flex space-x-2'>
                        <button
                          onClick={() => handleEdit(userData)}
                          className='text-blue-600 hover:text-blue-900 transition-colors duration-200'
                          title='Edit user'
                        >
                          <Edit className='w-4 h-4' />
                        </button>
                        <button
                          onClick={() => handleDelete(userData.id)}
                          className='text-red-600 hover:text-red-900 transition-colors duration-200'
                          title='Hapus user'
                        >
                          <Trash2 className='w-4 h-4' />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {manageableUsers.length === 0 && (
            <div className='p-8 text-center'>
              <p className='text-gray-500'>Belum ada user yang terdaftar</p>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
            <div className='bg-white rounded-lg shadow-xl w-full max-w-md'>
              <div className='p-6'>
                <h2 className='text-xl font-semibold text-gray-900 mb-4'>
                  {editingUser ? 'Edit User' : 'Tambah User Baru'}
                </h2>

                <form onSubmit={handleSubmit} className='space-y-4'>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      <User className='w-4 h-4 inline mr-2' />
                      Nama Lengkap
                    </label>
                    <input
                      type='text'
                      name='name'
                      id='name'
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                      required
                      autoComplete='name'
                      placeholder='Masukkan nama lengkap'
                    />
                  </div>

                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      <Mail className='w-4 h-4 inline mr-2' />
                      Email
                    </label>
                    <input
                      type='email'
                      name='email'
                      id='email'
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                      required
                    />
                  </div>

                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      <Shield className='w-4 h-4 inline mr-2' />
                      Role
                    </label>
                    <select
                      name='role'
                      id='role'
                      value={formData.role}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          role: e.target.value as 'ADMIN' | 'STAFF',
                        })
                      }
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                      required
                    >
                      {getAvailableRoles().map((role) => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      Password{' '}
                      {editingUser && '(kosongkan jika tidak ingin mengubah)'}
                    </label>
                    <div className='relative'>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name='password'
                        id='password'
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({ ...formData, password: e.target.value })
                        }
                        className='w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                        required={!editingUser}
                        minLength={6}
                        placeholder={
                          editingUser
                            ? 'Masukkan password baru'
                            : 'Minimal 6 karakter'
                        }
                      />
                      <button
                        type='button'
                        onClick={() => setShowPassword(!showPassword)}
                        className='absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600'
                      >
                        {showPassword ? (
                          <EyeOff className='w-4 h-4' />
                        ) : (
                          <Eye className='w-4 h-4' />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-2'>
                      Alamat
                    </label>
                    <textarea
                      name='address'
                      id='address'
                      value={formData.address}
                      onChange={(e) =>
                        setFormData({ ...formData, address: e.target.value })
                      }
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                      rows={3}
                    />
                  </div>

                  <div className='flex space-x-3 pt-4'>
                    <button
                      type='button'
                      onClick={resetForm}
                      className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors duration-200'
                    >
                      Batal
                    </button>
                    <button
                      type='submit'
                      className='flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200'
                    >
                      {editingUser ? 'Update' : 'Tambah'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

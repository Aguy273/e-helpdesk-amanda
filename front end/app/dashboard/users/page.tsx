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

  // Helper functions
  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const showSuccessMessage = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 5000);
  };

  const showErrorMessage = (message: string) => {
    setError(message);
    setTimeout(() => setError(''), 5000);
  };

  // Handle user creation
  const handleCreateUser = async (userData: any) => {
    try {
      const response = await userService.createUser(userData);

      if (response.success) {
        showSuccessMessage('User berhasil ditambahkan');
        loadUsers();
        loadUserStats();
      } else {
        showErrorMessage(response.message);
      }
    } catch (err) {
      showErrorMessage('Gagal menambahkan user');
      console.error('Error creating user:', err);
    }
  };

  // Handle user update
  const handleUpdateUser = async (userData: any) => {
    if (!editingUser) return;

    try {
      const response = await userService.updateUser(editingUser.id, userData);

      if (response.success) {
        showSuccessMessage('User berhasil diperbarui');
        loadUsers();
        loadUserStats();
      } else {
        showErrorMessage(response.message);
      }
    } catch (err) {
      showErrorMessage('Gagal memperbarui user');
      console.error('Error updating user:', err);
    }
  };

  // Handle user deletion
  const handleDeleteUser = async () => {
    if (!deletingUser) return;

    try {
      const response = await userService.deleteUser(deletingUser.id);

      if (response.success) {
        showSuccessMessage('User berhasil dihapus');
        loadUsers();
        loadUserStats();
      } else {
        showErrorMessage(response.message);
      }
    } catch (err) {
      showErrorMessage('Gagal menghapus user');
      console.error('Error deleting user:', err);
    }
  };

  // Handle modal actions
  const openCreateModal = () => {
    setEditingUser(null);
    setShowUserModal(true);
    clearMessages();
  };

  const openEditModal = (userToEdit: UserType) => {
    setEditingUser(userToEdit);
    setShowUserModal(true);
    clearMessages();
  };

  const openDeleteModal = (userToDelete: UserType) => {
    setDeletingUser(userToDelete);
    setShowDeleteModal(true);
    clearMessages();
  };

  const closeModals = () => {
    setShowUserModal(false);
    setShowDeleteModal(false);
    setEditingUser(null);
    setDeletingUser(null);
    clearMessages();
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, currentPage: page }));
  };

  // Handle search
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  // Handle filter
  const handleRoleFilter = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRoleFilter(e.target.value);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  // Handle refresh
  const handleRefresh = () => {
    loadUsers();
    loadUserStats();
  };

  // Get page title and description based on role
  const getPageTitle = () => {
    switch (user?.role?.name) {
      case 'MASTER':
        return 'Manajemen Users';
      case 'ADMIN':
        return 'Manajemen Staff';
      default:
        return 'Manajemen Users';
    }
  };

  const getPageDescription = () => {
    switch (user?.role?.name) {
      case 'MASTER':
        return 'Kelola semua admin dan staff dalam sistem';
      case 'ADMIN':
        return 'Kelola staff yang berada di bawah supervisi Anda';
      default:
        return 'Kelola users dalam sistem';
    }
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

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat showUsers />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header Section */}
        <div className='mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between'>
          <div className='mb-4 lg:mb-0'>
            <h1 className='text-3xl font-bold text-gray-900'>
              {getPageTitle()}
            </h1>
            <p className='text-gray-600 mt-2'>{getPageDescription()}</p>
          </div>

          <div className='flex flex-col sm:flex-row gap-3'>
            <button
              onClick={handleRefresh}
              className='flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200'
              disabled={isLoading}
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className='flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200'
            >
              <Plus className='w-4 h-4 mr-2' />
              Tambah User
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className='mb-6 bg-red-50 border border-red-200 rounded-md p-4'>
            <div className='flex'>
              <div className='flex-shrink-0'>
                <svg
                  className='h-5 w-5 text-red-400'
                  viewBox='0 0 20 20'
                  fill='currentColor'
                >
                  <path
                    fillRule='evenodd'
                    d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                    clipRule='evenodd'
                  />
                </svg>
              </div>
              <div className='ml-3'>
                <p className='text-sm text-red-800'>{error}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className='mb-6 bg-green-50 border border-green-200 rounded-md p-4'>
            <div className='flex'>
              <div className='flex-shrink-0'>
                <svg
                  className='h-5 w-5 text-green-400'
                  viewBox='0 0 20 20'
                  fill='currentColor'
                >
                  <path
                    fillRule='evenodd'
                    d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z'
                    clipRule='evenodd'
                  />
                </svg>
              </div>
              <div className='ml-3'>
                <p className='text-sm text-green-800'>{success}</p>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-8'>
          <div className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center'>
              <div className='flex-shrink-0'>
                <Users className='h-8 w-8 text-blue-600' />
              </div>
              <div className='ml-5 w-0 flex-1'>
                <dl>
                  <dt className='text-sm font-medium text-gray-500 truncate'>
                    Total Users
                  </dt>
                  <dd className='text-lg font-medium text-gray-900'>
                    {userStats.totalUsers}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center'>
              <div className='flex-shrink-0'>
                <BarChart3 className='h-8 w-8 text-green-600' />
              </div>
              <div className='ml-5 w-0 flex-1'>
                <dl>
                  <dt className='text-sm font-medium text-gray-500 truncate'>
                    Users Baru (7 hari)
                  </dt>
                  <dd className='text-lg font-medium text-gray-900'>
                    {userStats.recentUsers}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center'>
              <div className='flex-shrink-0'>
                <Filter className='h-8 w-8 text-purple-600' />
              </div>
              <div className='ml-5 w-0 flex-1'>
                <dl>
                  <dt className='text-sm font-medium text-gray-500 truncate'>
                    By Role
                  </dt>
                  <dd className='text-sm text-gray-900'>
                    {userStats.usersByRole.map((stat, index) => (
                      <div key={index}>
                        {stat.roleName}: {stat.count}
                      </div>
                    ))}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className='bg-white rounded-lg shadow mb-6 p-4'>
          <div className='flex flex-col sm:flex-row gap-4'>
            <div className='flex-1'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <input
                  type='text'
                  placeholder='Cari berdasarkan nama atau email...'
                  value={searchTerm}
                  onChange={handleSearch}
                  className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                />
              </div>
            </div>

            <div className='sm:w-48'>
              <select
                value={roleFilter}
                onChange={handleRoleFilter}
                className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
              >
                <option value=''>Semua Role</option>
                {availableRoles.map((role) => (
                  <option key={role.id} value={role.name}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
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
                    Telepon
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Role
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Bergabung
                  </th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className='bg-white divide-y divide-gray-200'>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className='px-6 py-8 text-center'>
                      <div className='flex items-center justify-center'>
                        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600'></div>
                        <span className='ml-3 text-gray-600'>
                          Memuat data...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className='px-6 py-8 text-center'>
                      <div className='text-gray-500'>
                        <Users className='mx-auto h-12 w-12 text-gray-400 mb-4' />
                        <p className='text-lg font-medium'>Belum ada user</p>
                        <p className='text-sm'>
                          Mulai dengan menambahkan user pertama
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((userData) => (
                    <tr
                      key={userData.id}
                      className='hover:bg-gray-50 transition-colors duration-200'
                    >
                      <td className='px-6 py-4 whitespace-nowrap'>
                        <div className='flex items-center'>
                          <img
                            src={userData.avatar || '/placeholder-user.jpg'}
                            alt={userData.name}
                            className='w-10 h-10 rounded-full object-cover mr-4'
                          />
                          <div>
                            <div className='text-sm font-medium text-gray-900'>
                              {userData.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                        {userData.email}
                      </td>
                      <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                        {userData.phone || '-'}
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
                      <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                        {userData.hireDate
                          ? new Date(userData.hireDate).toLocaleDateString(
                              'id-ID'
                            )
                          : '-'}
                      </td>
                      <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                        <div className='flex space-x-2'>
                          <button
                            onClick={() => openEditModal(userData)}
                            className='text-blue-600 hover:text-blue-900 transition-colors duration-200'
                            title='Edit user'
                          >
                            <Edit className='w-4 h-4' />
                          </button>
                          <button
                            onClick={() => openDeleteModal(userData)}
                            className='text-red-600 hover:text-red-900 transition-colors duration-200'
                            title='Hapus user'
                          >
                            <Trash2 className='w-4 h-4' />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className='bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6'>
              <div className='flex-1 flex justify-between sm:hidden'>
                <button
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  disabled={pagination.currentPage <= 1}
                  className='relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  disabled={pagination.currentPage >= pagination.totalPages}
                  className='ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  Next
                </button>
              </div>
              <div className='hidden sm:flex-1 sm:flex sm:items-center sm:justify-between'>
                <div>
                  <p className='text-sm text-gray-700'>
                    Menampilkan{' '}
                    <span className='font-medium'>
                      {(pagination.currentPage - 1) * pagination.itemsPerPage +
                        1}
                    </span>{' '}
                    sampai{' '}
                    <span className='font-medium'>
                      {Math.min(
                        pagination.currentPage * pagination.itemsPerPage,
                        pagination.totalItems
                      )}
                    </span>{' '}
                    dari{' '}
                    <span className='font-medium'>{pagination.totalItems}</span>{' '}
                    hasil
                  </p>
                </div>
                <div>
                  <nav
                    className='relative z-0 inline-flex rounded-md shadow-sm -space-x-px'
                    aria-label='Pagination'
                  >
                    <button
                      onClick={() =>
                        handlePageChange(pagination.currentPage - 1)
                      }
                      disabled={pagination.currentPage <= 1}
                      className='relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
                    >
                      <span className='sr-only'>Previous</span>
                      <ChevronLeft className='h-5 w-5' />
                    </button>

                    {Array.from(
                      { length: pagination.totalPages },
                      (_, i) => i + 1
                    ).map((page) => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === pagination.currentPage
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      onClick={() =>
                        handlePageChange(pagination.currentPage + 1)
                      }
                      disabled={pagination.currentPage >= pagination.totalPages}
                      className='relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
                    >
                      <span className='sr-only'>Next</span>
                      <ChevronRight className='h-5 w-5' />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Modal */}
        <UserModal
          isOpen={showUserModal}
          onClose={closeModals}
          onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
          editingUser={editingUser}
          availableRoles={availableRoles}
          isLoading={isLoading}
        />

        {/* Delete Modal */}
        <DeleteUserModal
          isOpen={showDeleteModal}
          onClose={closeModals}
          onConfirm={handleDeleteUser}
          user={deletingUser}
          isLoading={isLoading}
        />
      </main>
    </div>
  );
}

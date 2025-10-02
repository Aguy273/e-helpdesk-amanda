'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Search, MessageSquare, Users, Loader2 } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getAllUsers } from '@/services/users';
import { User } from '@/types';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUser: (userId: string) => void;
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
}

export function NewChatModal({
  isOpen,
  onClose,
  onSelectUser,
  currentUserRole,
}: NewChatModalProps) {
  const { user } = useUserStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<
    'ALL' | 'ADMIN' | 'MASTER' | 'STAFF'
  >('ALL');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch users from backend when modal opens
  useEffect(() => {
    const fetchUsers = async () => {
      if (isOpen) {
        setSearchTerm('');
        setSelectedRole('ALL');
        setIsLoading(true);
        setError(null);

        try {
          const response = await getAllUsers();
          console.log('Users API response:', response);

          if (response.success) {
            const users = response.data || [];
            setAllUsers(users);
            console.log('Users loaded successfully:', users.length, 'users');
            console.log('First user structure:', users[0]);
            console.log('All users:', users);
          } else {
            setError('Gagal mengambil data users');
            console.error('API returned error:', response.message);
          }
        } catch (err) {
          console.error('Error fetching users:', err);
          setError('Terjadi kesalahan saat mengambil data users');
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchUsers();
  }, [isOpen]);

  // Filter users - hanya mencegah chat ke diri sendiri
  const availableUsers = useMemo((): User[] => {
    if (!allUsers || allUsers.length === 0) {
      console.log('No users data available yet');
      return [];
    }

    // Hanya filter user yang bukan diri sendiri
    const filteredUsers = allUsers.filter((u) => u.id !== user?.id);

    console.log('=== SIMPLE FILTERING DEBUG ===');
    console.log('All users from API:', allUsers.length, allUsers);
    console.log('Current user ID:', user?.id);
    console.log(
      'Available users (excluding self):',
      filteredUsers.length,
      filteredUsers
    );
    console.log('=== END SIMPLE FILTERING DEBUG ===');

    return filteredUsers;
  }, [allUsers, user?.id]);

  if (!isOpen) return null;

  // Filter by search term and selected role
  const filteredUsers = availableUsers.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = selectedRole === 'ALL' || u.role.name === selectedRole;

    return matchesSearch && matchesRole;
  });

  // Debug filtered users
  console.log('=== SEARCH/ROLE FILTER DEBUG ===');
  console.log('Available users count:', availableUsers.length);
  console.log('Search term:', searchTerm);
  console.log('Selected role:', selectedRole);
  console.log('Final filtered users count:', filteredUsers.length);
  console.log('Final filtered users:', filteredUsers);
  console.log('=== END SEARCH/ROLE FILTER DEBUG ===');

  const handleUserSelect = (selectedUser: User) => {
    console.log('Selected user for chat:', selectedUser);

    // Untuk saat ini, semua user menggunakan format ID biasa
    // Nanti bisa ditambahkan logic khusus jika diperlukan
    onSelectUser(selectedUser.id);
    onClose();
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'MASTER':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'ADMIN':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'STAFF':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getModalTitle = () => {
    return 'Pilih User untuk Chat Baru';
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4'>
      <div className='bg-white rounded-xl shadow-xl max-w-md w-full max-h-[80vh] overflow-hidden'>
        {/* Header */}
        <div className='flex items-center justify-between p-6 border-b border-gray-200'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-blue-100 rounded-lg'>
              <MessageSquare className='w-5 h-5 text-blue-600' />
            </div>
            <h2 className='text-lg font-semibold text-gray-900'>
              {getModalTitle()}
            </h2>
          </div>
          <button
            onClick={onClose}
            className='p-1 hover:bg-gray-100 rounded-full transition-colors'
          >
            <X className='w-5 h-5 text-gray-500' />
          </button>
        </div>

        {/* Search and Filter */}
        <div className='p-4 border-b border-gray-200 space-y-3'>
          {/* Search */}
          <div className='relative'>
            <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400' />
            <input
              type='text'
              placeholder='Cari nama atau email...'
              className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Role Filter - Only show if user can chat with multiple roles */}
          {currentUserRole !== 'STAFF' && (
            <div className='flex gap-2'>
              <button
                onClick={() => setSelectedRole('ALL')}
                disabled={isLoading}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedRole === 'ALL'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Semua
              </button>
              {currentUserRole === 'MASTER' && (
                <>
                  <button
                    onClick={() => setSelectedRole('ADMIN')}
                    disabled={isLoading}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      selectedRole === 'ADMIN'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Admin
                  </button>
                  <button
                    onClick={() => setSelectedRole('STAFF')}
                    disabled={isLoading}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      selectedRole === 'STAFF'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Staff
                  </button>
                </>
              )}
              {currentUserRole === 'ADMIN' && (
                <>
                  <button
                    onClick={() => setSelectedRole('MASTER')}
                    disabled={isLoading}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      selectedRole === 'MASTER'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Master
                  </button>
                  <button
                    onClick={() => setSelectedRole('STAFF')}
                    disabled={isLoading}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      selectedRole === 'STAFF'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Staff
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* User List */}
        <div className='p-4 max-h-96 overflow-y-auto'>
          {isLoading ? (
            <div className='text-center py-8'>
              <Loader2 className='w-8 h-8 text-blue-500 mx-auto mb-3 animate-spin' />
              <p className='text-gray-500'>Memuat daftar users...</p>
            </div>
          ) : error ? (
            <div className='text-center py-8'>
              <div className='w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3'>
                <X className='w-6 h-6 text-red-500' />
              </div>
              <p className='text-red-500 mb-2'>{error}</p>
              <button
                onClick={() => {
                  setError(null);
                  setIsLoading(true);
                  getAllUsers()
                    .then((response) => {
                      if (response.success) {
                        setAllUsers(response.data || []);
                      } else {
                        setError('Gagal mengambil data users');
                      }
                    })
                    .catch(() =>
                      setError('Terjadi kesalahan saat mengambil data users')
                    )
                    .finally(() => setIsLoading(false));
                }}
                className='px-3 py-1 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors'
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredUsers.length > 0 ? (
            <div className='space-y-2'>
              {filteredUsers.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleUserSelect(user)}
                  disabled={isLoading}
                  className='w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  {/* Avatar */}
                  <div className='w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium'>
                    {user.name.charAt(0).toUpperCase()}
                  </div>

                  {/* User Info */}
                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center gap-2'>
                      <p className='font-medium text-gray-900 truncate'>
                        {user.name}
                      </p>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium border ${getRoleBadgeColor(
                          user.role.name
                        )}`}
                      >
                        {user.role.name}
                      </span>
                    </div>
                    <p className='text-sm text-gray-500 truncate'>
                      {user.email}
                    </p>
                  </div>

                  {/* Arrow */}
                  <div className='text-gray-400'>
                    <svg
                      className='w-4 h-4'
                      fill='none'
                      viewBox='0 0 24 24'
                      stroke='currentColor'
                    >
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M9 5l7 7-7 7'
                      />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className='text-center py-8'>
              <Users className='w-12 h-12 text-gray-400 mx-auto mb-3' />
              <p className='text-gray-500 mb-1'>
                {searchTerm
                  ? 'Tidak ada user yang ditemukan'
                  : 'Tidak ada user lain yang tersedia'}
              </p>
              <p className='text-sm text-gray-400 mb-2'>
                {searchTerm
                  ? 'Coba gunakan kata kunci lain'
                  : 'Semua user (kecuali diri Anda) dapat diajak chat'}
              </p>
              {/* Debug info untuk development */}
              <div className='text-xs text-gray-400 bg-gray-50 p-2 rounded border'>
                <p>Debug Info:</p>
                <p>Total users from API: {allUsers.length}</p>
                <p>Available users (excluding self): {availableUsers.length}</p>
                <p>Your role: {currentUserRole}</p>
                <p>Your ID: {user?.id}</p>
                <p>Search term: "{searchTerm}"</p>
                <p>Selected role filter: {selectedRole}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className='p-4 bg-gray-50 border-t border-gray-200'>
          <div className='flex justify-between items-center text-xs text-gray-500'>
            <span>Pilih user untuk memulai percakapan baru</span>
            {!isLoading && allUsers.length > 0 && (
              <span className='bg-gray-200 px-2 py-1 rounded-full'>
                {filteredUsers.length} dari {availableUsers.length} users
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

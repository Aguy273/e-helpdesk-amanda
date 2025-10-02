'use client';

import React from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';
import type { User } from '@/types';

interface DeleteUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  user: User | null;
  isLoading?: boolean;
}

export function DeleteUserModal({
  isOpen,
  onClose,
  onConfirm,
  user,
  isLoading = false,
}: DeleteUserModalProps) {
  if (!isOpen || !user) return null;

  const handleConfirm = async () => {
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-lg shadow-xl w-full max-w-md'>
        <div className='p-6'>
          <div className='flex items-center justify-between mb-6'>
            <div className='flex items-center'>
              <div className='flex-shrink-0 mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100'>
                <AlertTriangle className='h-6 w-6 text-red-600' />
              </div>
              <div className='ml-4'>
                <h3 className='text-lg font-medium text-gray-900'>
                  Konfirmasi Hapus User
                </h3>
              </div>
            </div>
            <button
              onClick={onClose}
              className='text-gray-400 hover:text-gray-600 transition-colors'
              type='button'
              disabled={isLoading}
            >
              <svg
                className='w-6 h-6'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M6 18L18 6M6 6l12 12'
                />
              </svg>
            </button>
          </div>

          <div className='mb-6'>
            <div className='bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4'>
              <div className='flex'>
                <div className='flex-shrink-0'>
                  <AlertTriangle className='h-5 w-5 text-yellow-400' />
                </div>
                <div className='ml-3'>
                  <h3 className='text-sm font-medium text-yellow-800'>
                    Peringatan!
                  </h3>
                  <div className='mt-2 text-sm text-yellow-700'>
                    <p>
                      Tindakan ini tidak dapat dibatalkan. User akan dihapus
                      secara permanen dari sistem.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className='bg-gray-50 rounded-md p-4'>
              <h4 className='text-sm font-medium text-gray-900 mb-2'>
                Detail User yang akan dihapus:
              </h4>
              <div className='space-y-2'>
                <div className='flex justify-between'>
                  <span className='text-sm text-gray-600'>Nama:</span>
                  <span className='text-sm font-medium text-gray-900'>
                    {user.name}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-sm text-gray-600'>Email:</span>
                  <span className='text-sm font-medium text-gray-900'>
                    {user.email}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-sm text-gray-600'>Role:</span>
                  <span
                    className={`text-sm font-medium px-2 py-1 rounded-full ${
                      user.role?.name === 'ADMIN'
                        ? 'bg-blue-100 text-blue-800'
                        : user.role?.name === 'STAFF'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {user.role?.name}
                  </span>
                </div>
                {user.phone && (
                  <div className='flex justify-between'>
                    <span className='text-sm text-gray-600'>Telepon:</span>
                    <span className='text-sm font-medium text-gray-900'>
                      {user.phone}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <p className='mt-4 text-sm text-gray-600'>
              Apakah Anda yakin ingin menghapus user{' '}
              <strong>{user.name}</strong>?
            </p>
          </div>

          <div className='flex space-x-3'>
            <button
              type='button'
              onClick={onClose}
              className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors duration-200 disabled:opacity-50'
              disabled={isLoading}
            >
              Batal
            </button>
            <button
              type='button'
              onClick={handleConfirm}
              className='flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center'
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2'></div>
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 className='w-4 h-4 mr-2' />
                  Hapus User
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

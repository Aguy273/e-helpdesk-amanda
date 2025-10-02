'use client';

import React, { useState } from 'react';
import { X, Users, ArrowRight } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import type { Report, User } from '@/types';

interface TransferAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: Report;
  onTransfer: (reportId: string, newAssigneeId: string, note: string) => void;
}

export function TransferAssignmentModal({
  isOpen,
  onClose,
  report,
  onTransfer,
}: TransferAssignmentModalProps) {
  const { getAllUsers, user } = useUserStore();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const allUsers = getAllUsers();
  const eligibleUsers = allUsers.filter(
    (u) =>
      (u.role.name === 'ADMIN' || u.role.name === 'MASTER') &&
      u.id !== user?.id &&
      u.id !== report.assignedTo
  );

  const currentAssignee = allUsers.find((u) => u.id === report.assignedTo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUserId || !note.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onTransfer(report.id, selectedUserId, note.trim());
      onClose();
      setSelectedUserId('');
      setNote('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-xl shadow-2xl w-full max-w-md'>
        <div className='flex items-center justify-between p-6 border-b border-gray-200'>
          <div className='flex items-center space-x-3'>
            <Users className='w-6 h-6 text-blue-500' />
            <h2 className='text-xl font-semibold text-gray-900'>
              Transfer Tugas Laporan
            </h2>
          </div>
          <button
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 transition-colors'
            disabled={isSubmitting}
          >
            <X className='w-6 h-6' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='p-6'>
          <div className='mb-4'>
            <h3 className='text-sm font-medium text-gray-700 mb-2'>Laporan:</h3>
            <div className='p-3 bg-gray-50 rounded-lg border'>
              <p className='text-sm font-medium text-gray-900 mb-1'>
                {report.title}
              </p>
            </div>
          </div>

          <div className='mb-4'>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              Dari:
            </label>
            <div className='p-3 bg-blue-50 rounded-lg border border-blue-200'>
              <p className='text-sm font-medium text-blue-900'>
                {currentAssignee?.name || user?.name} ({user?.role.name})
              </p>
            </div>
          </div>

          <div className='flex justify-center mb-4'>
            <ArrowRight className='w-5 h-5 text-gray-400' />
          </div>

          <div className='mb-4'>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              Transfer ke: <span className='text-red-500'>*</span>
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
              required
              disabled={isSubmitting}
            >
              <option value=''>Pilih admin/master...</option>
              {eligibleUsers.map((eligibleUser) => (
                <option key={eligibleUser.id} value={eligibleUser.id}>
                  {eligibleUser.name} ({eligibleUser.role.name})
                </option>
              ))}
            </select>
          </div>

          <div className='mb-6'>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              Catatan Transfer: <span className='text-red-500'>*</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none'
              rows={3}
              placeholder='Jelaskan alasan transfer dan informasi penting lainnya...'
              required
              minLength={10}
              disabled={isSubmitting}
            />
            <p className='text-xs text-gray-500 mt-1'>
              Minimum 10 karakter ({note.length}/10)
            </p>
          </div>

          <div className='flex justify-end space-x-3'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type='submit'
              className='px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              disabled={
                isSubmitting ||
                !selectedUserId ||
                !note.trim() ||
                note.length < 10
              }
            >
              {isSubmitting ? 'Mentransfer...' : 'Transfer Tugas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

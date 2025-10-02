'use client';

import type React from 'react';
import { useState } from 'react';
import {
  X,
  MessageSquare,
  CheckCircle,
  Pause,
  AlertTriangle,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import type { Report } from '@/types';

interface ReportStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: Report;
  actionType: 'ON_HOLD' | 'CLOSED' | 'RESOLVED' | 'PENDING';
  onStatusChange?: (
    reportId: string,
    status: Report['status'],
    note: string
  ) => Promise<void>;
}

export function ReportStatusModal({
  isOpen,
  onClose,
  report,
  actionType,
  onStatusChange,
}: ReportStatusModalProps) {
  const { updateReport, user } = useUserStore();
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!note.trim()) {
      setValidationError('Catatan wajib diisi untuk perubahan status ini');
      return;
    }

    if (note.trim().length < 10) {
      setValidationError('Catatan minimal harus 10 karakter');
      return;
    }

    setIsSubmitting(true);

    try {
      // Map actionType to proper status for backend
      const newStatus: Report['status'] =
        actionType === 'ON_HOLD' ? 'ON_HOLD' : 'CLOSED';

      if (onStatusChange) {
        await onStatusChange(report.id, newStatus, note.trim());
      } else {
        // Create status history entry
        const statusHistory = report.statusHistory || [];
        const newStatusEntry = {
          id: `status-${Date.now()}`,
          status: newStatus,
          changedBy: user?.id || '',
          changedAt: new Date().toISOString(),
          note: note.trim(),
        };

        updateReport(report.id, {
          status: newStatus,
          statusHistory: [...statusHistory, newStatusEntry],
          updatedAt: new Date().toISOString(),
        });
      }

      const statusText = actionType === 'ON_HOLD' ? 'ditahan' : 'diselesaikan';
      alert(`Laporan berhasil ${statusText}!`);
      onClose();
      setNote('');
    } catch (error) {
      console.error('Error updating report:', error);
      setValidationError(
        'Terjadi kesalahan saat memperbarui laporan. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    return actionType === 'ON_HOLD' ? 'Tahan Laporan' : 'Selesaikan Laporan';
  };

  const getIcon = () => {
    return actionType === 'ON_HOLD' ? (
      <Pause className='w-6 h-6 text-orange-500' />
    ) : (
      <CheckCircle className='w-6 h-6 text-green-500' />
    );
  };

  const getButtonColor = () => {
    return actionType === 'ON_HOLD'
      ? 'bg-orange-600 hover:bg-orange-700'
      : 'bg-green-600 hover:bg-green-700';
  };

  const getPlaceholder = () => {
    return actionType === 'ON_HOLD'
      ? 'Jelaskan alasan laporan ditahan, langkah yang sudah diambil, dan rencana selanjutnya...'
      : 'Jelaskan solusi yang telah diberikan, langkah penyelesaian, dan hasil akhir...';
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-xl shadow-2xl w-full max-w-lg'>
        <div className='flex items-center justify-between p-6 border-b border-gray-200'>
          <div className='flex items-center space-x-3'>
            {getIcon()}
            <h2 className='text-xl font-semibold text-gray-900'>
              {getTitle()}
            </h2>
          </div>
          <button
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 transition-colors duration-200'
            disabled={isSubmitting}
          >
            <X className='w-6 h-6' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='p-6'>
          <div className='mb-4'>
            <h3 className='text-sm font-medium text-gray-700 mb-2'>Laporan:</h3>
            <div className='p-3 bg-gray-50 rounded-lg border border-gray-200'>
              <p className='text-sm font-medium text-gray-900 mb-1'>
                {report.title}
              </p>
              <p className='text-sm text-gray-600 line-clamp-2'>
                {report.description}
              </p>
            </div>
          </div>

          <div className='mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200'>
            <div className='flex items-start space-x-3'>
              <AlertTriangle className='w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0' />
              <div>
                <p className='text-sm font-medium text-blue-900 mb-1'>
                  Catatan Wajib
                </p>
                <p className='text-sm text-blue-800'>
                  {actionType === 'ON_HOLD'
                    ? 'Jelaskan alasan penahanan dan langkah selanjutnya yang akan diambil.'
                    : 'Dokumentasikan solusi yang diberikan dan hasil penyelesaian masalah.'}
                </p>
              </div>
            </div>
          </div>

          <div className='mb-6'>
            <label
              htmlFor='note'
              className='block text-sm font-medium text-gray-700 mb-2'
            >
              <MessageSquare className='w-4 h-4 inline mr-2' />
              Catatan Lengkap <span className='text-red-500'>*</span>
            </label>
            <textarea
              id='note'
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (validationError) setValidationError('');
              }}
              className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none transition-colors ${
                validationError ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              rows={5}
              placeholder={getPlaceholder()}
              required
              disabled={isSubmitting}
              minLength={10}
            />
            <div className='flex justify-between items-center mt-2'>
              <span
                className={`text-xs ${
                  note.length < 10 ? 'text-red-500' : 'text-gray-500'
                }`}
              >
                {note.length}/10 karakter minimum
              </span>
              {validationError && (
                <span className='text-xs text-red-500 font-medium'>
                  {validationError}
                </span>
              )}
            </div>
          </div>

          <div className='flex justify-end space-x-3'>
            <button
              type='button'
              onClick={onClose}
              className='px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200'
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type='submit'
              className={`px-6 py-2 text-white rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${getButtonColor()}`}
              disabled={isSubmitting || !note.trim() || note.trim().length < 10}
            >
              {isSubmitting
                ? 'Memproses...'
                : actionType === 'ON_HOLD'
                ? 'Tahan Laporan'
                : 'Selesaikan Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

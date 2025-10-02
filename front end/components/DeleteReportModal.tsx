'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import type { Report } from '@/types';
import { deleteReport } from '@/services/reports';

interface DeleteReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: Report | null;
  onSuccess: () => void;
}

export function DeleteReportModal({
  isOpen,
  onClose,
  report,
  onSuccess,
}: DeleteReportModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    if (!report) return;

    setIsLoading(true);

    try {
      const response = await deleteReport(report.id);

      if (response.success) {
        toast({
          title: 'Berhasil',
          description: 'Laporan berhasil dihapus.',
        });
        onSuccess();
        onClose();
      } else {
        toast({
          title: 'Gagal',
          description: response.message || 'Gagal menghapus laporan.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error deleting report:', error);
      toast({
        title: 'Error',
        description: 'Terjadi kesalahan saat menghapus laporan.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus Laporan</AlertDialogTitle>
          <AlertDialogDescription>
            Apakah Anda yakin ingin menghapus laporan "{report?.title}"?
            <br />
            <br />
            <span className='text-red-600 font-medium'>
              Tindakan ini tidak dapat dibatalkan dan akan menghapus laporan
              secara permanen.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isLoading}
            className='bg-red-600 hover:bg-red-700 focus:ring-red-600'
          >
            {isLoading ? 'Menghapus...' : 'Hapus Laporan'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

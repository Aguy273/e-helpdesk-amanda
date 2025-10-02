'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Report } from '@/types';
import { editReport } from '@/services/reports';

interface EditReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: Report | null;
  onSuccess: () => void;
}

export function EditReportModal({
  isOpen,
  onClose,
  report,
  onSuccess,
}: EditReportModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: '',
    category: '',
    priority: '',
  });

  useEffect(() => {
    if (report && isOpen) {
      setFormData({
        title: report.title || '',
        description: report.description || '',
        status: report.status || '',
        category: report.category || '',
        priority: report.priority || '',
      });
    }
  }, [report, isOpen]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!report) return;

    setIsLoading(true);

    try {
      const response = await editReport(report.id, {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        // category: formData.category,
        // priority: formData.priority,
        images: report.images as string[],
      });

      if (response.success) {
        toast({
          title: 'Berhasil',
          description: 'Laporan berhasil diperbarui.',
        });
        onSuccess();
        onClose();
      } else {
        toast({
          title: 'Gagal',
          description: response.message || 'Gagal memperbarui laporan.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error updating report:', error);
      toast({
        title: 'Error',
        description: 'Terjadi kesalahan saat memperbarui laporan.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-[525px] max-h-[90vh] overflow-y-auto mx-4 sm:mx-0'>
        <DialogHeader>
          <DialogTitle className='text-lg sm:text-xl'>Edit Laporan</DialogTitle>
          <DialogDescription className='text-sm sm:text-base'>
            Perbarui informasi laporan. Klik simpan setelah selesai mengedit.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='title' className='text-sm font-medium'>
              Judul Laporan
            </Label>
            <Input
              id='title'
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder='Masukkan judul laporan'
              disabled={isLoading}
              required
              className='text-sm'
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='description' className='text-sm font-medium'>
              Deskripsi
            </Label>
            <Textarea
              id='description'
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder='Masukkan deskripsi laporan'
              disabled={isLoading}
              rows={4}
              required
              className='text-sm resize-none'
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='status' className='text-sm font-medium'>
                Status
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange('status', value)}
                disabled={isLoading}
              >
                <SelectTrigger className='text-sm'>
                  <SelectValue placeholder='Pilih status' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='PENDING'>Menunggu</SelectItem>
                  <SelectItem value='IN_PROGRESS'>Dikerjakan</SelectItem>
                  <SelectItem value='RESOLVED'>Terselesaikan</SelectItem>
                  <SelectItem value='CLOSED'>Ditutup</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='priority' className='text-sm font-medium'>
                Prioritas
              </Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => handleInputChange('priority', value)}
                disabled={isLoading}
              >
                <SelectTrigger className='text-sm'>
                  <SelectValue placeholder='Pilih prioritas' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='low'>Rendah</SelectItem>
                  <SelectItem value='medium'>Sedang</SelectItem>
                  <SelectItem value='high'>Tinggi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='category' className='text-sm font-medium'>
              Kategori
            </Label>
            <Input
              id='category'
              value={formData.category}
              onChange={(e) => handleInputChange('category', e.target.value)}
              placeholder='Masukkan kategori laporan'
              disabled={isLoading}
              className='text-sm'
            />
          </div>

          <DialogFooter className='flex flex-col sm:flex-row gap-2 sm:gap-0'>
            <Button
              type='button'
              variant='outline'
              onClick={handleClose}
              disabled={isLoading}
              className='w-full sm:w-auto text-sm'
            >
              Batal
            </Button>
            <Button
              type='submit'
              disabled={isLoading}
              className='w-full sm:w-auto text-sm'
            >
              {isLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

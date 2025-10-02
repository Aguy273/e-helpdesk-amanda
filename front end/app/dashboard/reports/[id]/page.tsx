'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import { EditReportModal } from '@/components/EditReportModal';
import { DeleteReportModal } from '@/components/DeleteReportModal';
import { ReportResponsesSection } from '@/components/ReportResponsesSection';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Calendar, User, Tag, Clock, FileText } from 'lucide-react';
import type { Report } from '@/types';
import { getReportById } from '@/services/reports';

export default function ReportDetailPage() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();
  const params = useParams();
  const reportId = params.id as string;

  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    fetchReport();
  }, [isAuthenticated, router, reportId]);

  const fetchReport = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getReportById(reportId);

      console.log('Fetched report by id:', reportId, response);

      if (response.success) {
        setReport(response.data);
      } else {
        setError(response.message || 'Gagal memuat detail laporan');
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      setError('Terjadi kesalahan saat memuat data laporan');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'secondary';
      case 'IN_PROGRESS':
        return 'default';
      case 'RESOLVED':
        return 'outline';
      case 'CLOSED':
        return 'outline';
      case 'REJECTED':
        return 'destructive';
      case 'ON_HOLD':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Menunggu';
      case 'IN_PROGRESS':
        return 'Dikerjakan';
      case 'RESOLVED':
        return 'Terselesaikan';
      case 'CLOSED':
        return 'Ditutup';
      case 'REJECTED':
        return 'Ditolak';
      case 'ON_HOLD':
        return 'Ditahan';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleEditReport = () => {
    setEditModalOpen(true);
  };

  const handleDeleteReport = () => {
    setDeleteModalOpen(true);
  };

  const handleModalSuccess = () => {
    // Refresh data setelah edit berhasil
    fetchReport();
  };

  const handleDeleteSuccess = () => {
    // Navigate back to reports list after successful delete
    router.push('/dashboard/reports');
  };

  if (!isAuthenticated || !user) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar showReports showChat />
        <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
            <p className='mt-4 text-gray-600'>Memuat detail laporan...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar showReports showChat />
        <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='text-center'>
            <p className='text-red-600 text-lg'>
              {error || 'Laporan tidak ditemukan'}
            </p>
            <Button
              onClick={() => router.push('/dashboard/reports')}
              className='mt-4'
              variant='outline'
            >
              <ArrowLeft className='h-4 w-4 mr-2' />
              Kembali ke Daftar Laporan
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header dengan tombol kembali */}
        <div className='flex items-center justify-between mb-8'>
          <div className='flex items-center space-x-4'>
            <Button
              onClick={() => router.push('/dashboard')}
              variant='outline'
              size='sm'
            >
              <ArrowLeft className='h-4 w-4 mr-2' />
              Kembali
            </Button>
            <div>
              <h1 className='text-3xl font-bold text-gray-900'>
                Detail Laporan
              </h1>
              <p className='text-gray-600 mt-1'>ID: {report.id}</p>
            </div>
          </div>
          <Badge
            variant={getStatusBadgeVariant(report.status)}
            className='text-sm'
          >
            {getStatusText(report.status)}
          </Badge>
        </div>

        {/* Konten utama */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
          {/* Kolom kiri - Detail laporan */}
          <div className='lg:col-span-2 space-y-6'>
            {/* Info dasar */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center space-x-2'>
                  <FileText className='h-5 w-5' />
                  <span>Informasi Laporan</span>
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Judul
                  </label>
                  <p className='text-lg font-semibold text-gray-900 mt-1'>
                    {report.title}
                  </p>
                </div>

                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Deskripsi
                  </label>
                  <p className='text-gray-700 mt-1 whitespace-pre-wrap'>
                    {report.description}
                  </p>
                </div>

                {report.category && (
                  <div>
                    <label className='text-sm font-medium text-gray-500'>
                      Kategori
                    </label>
                    <div className='mt-1'>
                      <Badge variant='outline'>{report.category}</Badge>
                    </div>
                  </div>
                )}

                {report.priority && (
                  <div>
                    <label className='text-sm font-medium text-gray-500'>
                      Prioritas
                    </label>
                    <div className='mt-1'>
                      <Badge
                        variant={
                          report.priority === 'high'
                            ? 'destructive'
                            : report.priority === 'medium'
                            ? 'default'
                            : 'secondary'
                        }
                      >
                        {report.priority === 'high'
                          ? 'Tinggi'
                          : report.priority === 'medium'
                          ? 'Sedang'
                          : 'Rendah'}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Gambar lampiran */}
            {report.images && report.images.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Lampiran Gambar</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='grid grid-cols-2 md:grid-cols-3 gap-4'>
                    {report.images.map((image, index) => (
                      <div key={index} className='relative'>
                        <img
                          src={image}
                          alt={`Lampiran ${index + 1}`}
                          className='w-full h-32 object-cover rounded-lg border'
                          onClick={() => window.open(image, '_blank')}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Riwayat respon */}
            {report.responses && report.responses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Riwayat Respon</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='space-y-4'>
                    {report.responses.map((response: any, index: number) => (
                      <div
                        key={index}
                        className='border-l-4 border-blue-500 pl-4'
                      >
                        <p className='text-gray-700'>{response.message}</p>
                        <div className='text-sm text-gray-500 mt-1'>
                          <span>{response.user?.name || 'Unknown'}</span> •{' '}
                          <span>{formatDate(response.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Kolom kanan - Metadata */}
          <div className='space-y-6'>
            {/* Info pelapor */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center space-x-2'>
                  <User className='h-5 w-5' />
                  <span>Informasi Pelapor</span>
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Nama
                  </label>
                  <p className='text-gray-900 font-medium'>
                    {report.user?.name || 'N/A'}
                  </p>
                </div>

                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Email
                  </label>
                  <p className='text-gray-700'>{report.user?.email || 'N/A'}</p>
                </div>

                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Role
                  </label>
                  <div className='mt-1'>
                    <Badge variant='outline'>
                      {report.user?.role?.name || 'N/A'}
                    </Badge>
                  </div>
                </div>

                {report.phoneNumber && (
                  <div>
                    <label className='text-sm font-medium text-gray-500'>
                      Telepon
                    </label>
                    <p className='text-gray-700'>{report.phoneNumber}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Waktu */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center space-x-2'>
                  <Clock className='h-5 w-5' />
                  <span>Waktu</span>
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Dibuat
                  </label>
                  <p className='text-gray-700 flex items-center mt-1'>
                    <Calendar className='h-4 w-4 mr-2' />
                    {formatDate(report.createdAt)}
                  </p>
                </div>

                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Diperbarui
                  </label>
                  <p className='text-gray-700 flex items-center mt-1'>
                    <Calendar className='h-4 w-4 mr-2' />
                    {formatDate(report.updatedAt)}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Status dan aksi */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center space-x-2'>
                  <Tag className='h-5 w-5' />
                  <span>Status & Aksi</span>
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                <div>
                  <label className='text-sm font-medium text-gray-500'>
                    Status Saat Ini
                  </label>
                  <div className='mt-2'>
                    <Badge
                      variant={getStatusBadgeVariant(report.status)}
                      className='text-sm'
                    >
                      {getStatusText(report.status)}
                    </Badge>
                  </div>
                </div>

                {/* Tombol aksi berdasarkan role */}
                {(user.role?.name === 'MASTER' ||
                  user.role?.name === 'ADMIN') && (
                  <div className='space-y-2 pt-4'>
                    <Button
                      variant='outline'
                      size='sm'
                      className='w-full'
                      onClick={handleEditReport}
                    >
                      Edit Laporan
                    </Button>
                    <Button
                      variant='destructive'
                      size='sm'
                      className='w-full'
                      onClick={handleDeleteReport}
                    >
                      Hapus Laporan
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Report Responses Section */}
        <div className='mt-8'>
          <ReportResponsesSection
            report={report}
            currentUser={user}
            onResponseAdded={() => {
              // Refresh report data when new response is added
              fetchReport();
            }}
          />
        </div>

        {/* Edit Modal */}
        <EditReportModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          report={report}
          onSuccess={handleModalSuccess}
        />

        {/* Delete Modal */}
        <DeleteReportModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          report={report}
          onSuccess={handleDeleteSuccess}
        />
      </main>
    </div>
  );
}

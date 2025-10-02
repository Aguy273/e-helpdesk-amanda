'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import { ReportsTableNew } from '@/components/ReportsTableNew';
import { EditReportModal } from '@/components/EditReportModal';
import { DeleteReportModal } from '@/components/DeleteReportModal';
import { ExportReportsModal } from '@/components/ExportReportsModal';
import { Toast, useToast } from '@/components/Toast';
import type { Report, ReportsApiResponse, PaginationInfo } from '@/types';
import { getReports } from '@/services/reports';
import { Download, FileSpreadsheet } from 'lucide-react';

// Component that uses useSearchParams wrapped in Suspense
function ReportsPageContent() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast, showToast, hideToast } = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const fetchReports = useCallback(
    async (page: number = 1, status: string = 'all') => {
      setIsLoading(true);
      try {
        const response = await getReports(page, 10, status);
        console.log('Fetched reports:', response);

        if (response.success) {
          setReports(response.data);
          setPagination(response.pagination);
        }
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    fetchReports(1, filterStatus);
  }, [isAuthenticated, router, fetchReports, filterStatus]);

  useEffect(() => {
    const status = searchParams.get('status') || 'all';
    setFilterStatus(status);
  }, [searchParams]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      fetchReports(page, filterStatus);
    }
  };

  const handleStatusChange = (status: string) => {
    setFilterStatus(status);
    fetchReports(1, status);
  };

  const handleReportUpdate = (id: string, data: Partial<Report>) => {
    // Implementasi update report jika diperlukan
    console.log('Update report:', id, data);
  };

  const handleEditReport = (report: Report) => {
    setSelectedReport(report);
    setEditModalOpen(true);
  };

  const handleDeleteReport = (report: Report) => {
    setSelectedReport(report);
    setDeleteModalOpen(true);
  };

  const handleModalSuccess = () => {
    // Refresh data setelah edit/delete berhasil
    fetchReports(pagination.currentPage, filterStatus);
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

  const getPageTitle = () => {
    switch (user.role?.name) {
      case 'MASTER':
        return 'Semua Laporan (Master)';
      case 'ADMIN':
        return 'Semua Laporan (Admin)';
      case 'STAFF':
        return 'Laporan Saya';
      default:
        return 'Daftar Laporan';
    }
  };

  const getPageDescription = () => {
    switch (user.role?.name) {
      case 'MASTER':
        return 'Kelola dan monitor semua laporan dalam sistem dengan akses penuh.';
      case 'ADMIN':
        return 'Kelola semua laporan yang masuk dan assign ke staff.';
      case 'STAFF':
        return 'Lihat dan kelola laporan yang Anda buat.';
      default:
        return 'Kelola laporan Anda.';
    }
  };

  // Determine what actions/columns to show based on role
  const showAssignedTo =
    user.role?.name === 'MASTER' || user.role?.name === 'ADMIN';
  const showCreatedBy =
    user.role?.name === 'MASTER' || user.role?.name === 'ADMIN';
  const showActions =
    user.role?.name === 'MASTER' || user.role?.name === 'ADMIN';

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-gray-900'>{getPageTitle()}</h1>
          <p className='text-gray-600 mt-2'>{getPageDescription()}</p>
        </div>

        <div className='mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4'>
          <div className='flex items-center space-x-4'>
            <label htmlFor='statusFilter' className='text-gray-700'>
              Filter Status:
            </label>
            <select
              id='statusFilter'
              value={filterStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              className='border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
            >
              <option value='all'>Semua</option>
              <option value='PENDING'>Pending</option>
              <option value='IN_PROGRESS'>Dikerjakan</option>
              <option value='RESOLVED'>Terselesaikan</option>
              <option value='CLOSED'>Ditutup</option>
              <option value='REJECTED'>Ditolak</option>
              <option value='ON_HOLD'>Ditahan</option>
            </select>
          </div>

          {/* Export Button - Only for MASTER */}
          {user?.role?.name === 'MASTER' && (
            <div className='flex items-center space-x-2'>
              <button
                onClick={() => setExportModalOpen(true)}
                className='flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors'
              >
                <Download className='h-4 w-4' />
                <span>Export Data</span>
              </button>

              <div className='text-xs text-gray-500 max-w-[200px]'>
                <p>Total: {pagination.totalItems} laporan</p>
              </div>
            </div>
          )}
        </div>

        <ReportsTableNew
          reports={reports}
          pagination={pagination}
          onPageChange={handlePageChange}
          showAssignedTo={showAssignedTo}
          showCreatedBy={showCreatedBy}
          showActions={showActions}
          isLoading={isLoading}
          onEditReport={handleEditReport}
          onDeleteReport={handleDeleteReport}
        />

        {/* Edit Modal */}
        <EditReportModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          report={selectedReport}
          onSuccess={handleModalSuccess}
        />

        {/* Delete Modal */}
        <DeleteReportModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          report={selectedReport}
          onSuccess={handleModalSuccess}
        />

        {/* Export Modal - Only for MASTER */}
        {user?.role?.name === 'MASTER' && (
          <ExportReportsModal
            isOpen={exportModalOpen}
            onClose={() => setExportModalOpen(false)}
            currentFilters={{
              status: filterStatus !== 'all' ? filterStatus : undefined,
            }}
          />
        )}
      </main>

      {/* Toast Notification */}
      <Toast
        type={toast.type}
        message={toast.message}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}

// Main export component with Suspense boundary
export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
            <p className='mt-4 text-gray-600'>Memuat halaman...</p>
          </div>
        </div>
      }
    >
      <ReportsPageContent />
    </Suspense>
  );
}

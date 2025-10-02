'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle, Clock, AlertCircle, Plus } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getMyReports } from '@/services/reports';
import type { Report } from '@/types';
import { Card } from '@/components/Card';
import { ReportTable } from '@/components/ReportTable';
import { FAQs } from '@/components/FAQs';

export function StaffDashboard() {
  const { user } = useUserStore();
  const router = useRouter();
  const [userReports, setUserReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user reports from database
  useEffect(() => {
    const fetchReports = async () => {
      if (!user?.id) return;

      try {
        setLoading(true);
        setError(null);

        // Fetch all reports for this user (with higher limit to get all)
        const response = await getMyReports(user.id, 1, 100);

        if (response.success) {
          setUserReports(response.data);
        } else {
          setError(response.message || 'Gagal mengambil data laporan');
        }
      } catch (err) {
        console.error('Error fetching reports:', err);
        setError('Terjadi kesalahan saat mengambil data laporan');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [user?.id]);

  // Calculate stats from fetched reports
  const completedReports = userReports.filter(
    (r) => r.status === 'RESOLVED'
  ).length;
  const inProgressReports = userReports.filter(
    (r) => r.status === 'IN_PROGRESS'
  ).length;
  const pendingReports = userReports.filter(
    (r) => r.status === 'PENDING'
  ).length;

  const handleCompletedClick = () => {
    router.push('/dashboard/reports?status=RESOLVED');
  };

  const handleInProgressClick = () => {
    router.push('/dashboard/reports?status=IN_PROGRESS');
  };

  const handlePendingClick = () => {
    router.push('/dashboard/reports?status=PENDING');
  };

  // Show loading state
  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-64'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat data laporan...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className='bg-red-50 border border-red-200 rounded-lg p-6 text-center'>
        <div className='text-red-600 mb-4'>
          <AlertCircle className='w-12 h-12 mx-auto' />
        </div>
        <h3 className='text-lg font-semibold text-red-800 mb-2'>
          Terjadi Kesalahan
        </h3>
        <p className='text-red-600 mb-4'>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className='bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors'
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <div className='mb-6 lg:mb-8 bg-white rounded-xl lg:rounded-2xl p-4 sm:p-6 shadow-sm'>
        <h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>
          Dashboard Staff
        </h1>
        <p className='text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base'>
          Selamat datang,{' '}
          <span className='font-semibold text-black'>{user?.name}</span>
        </p>
      </div>

      {/* Stats Cards */}
      <div className='bg-gray-50 rounded-xl lg:rounded-2xl p-4 sm:p-6 mb-6 lg:mb-8'>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6'>
          <Card
            title='Laporan Selesai'
            value={completedReports}
            icon={CheckCircle}
            borderColor='green'
            onClick={handleCompletedClick}
          />

          <Card
            title='Laporan Sedang Dikerjakan'
            value={inProgressReports}
            icon={Clock}
            borderColor='blue'
            onClick={handleInProgressClick}
          />

          <Card
            title='Laporan Belum Dikerjakan'
            value={pendingReports}
            icon={AlertCircle}
            borderColor='red'
            onClick={handlePendingClick}
          />

          <Card
            title='Buat Laporan Baru'
            value='Create'
            icon={Plus}
            borderColor='blue'
            onClick={() => router.push('/dashboard/create-report')}
          />
        </div>
      </div>

      {/* Reports Table */}
      <div className='mb-8 lg:mb-12'>
        <div className='flex justify-between items-center mb-4 sm:mb-6'>
          <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>
            Laporan Saya
          </h2>
        </div>
        {userReports.length > 0 ? (
          <ReportTable
            reports={userReports}
            // showActions={true}
            onReportUpdate={undefined} // Staff cannot update reports
            showAssignedTo={false}
            showCreatedBy={false}
          />
        ) : (
          <div className='bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-8 text-center'>
            <AlertCircle className='w-12 h-12 text-gray-400 mx-auto mb-4' />
            <h3 className='text-lg font-semibold text-gray-600 mb-2'>
              Belum Ada Laporan
            </h3>
            <p className='text-gray-500 mb-4'>
              Anda belum membuat laporan apapun.
            </p>
            <button
              onClick={() => router.push('/dashboard/create-report')}
              className='bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2'
            >
              <Plus className='w-4 h-4' />
              <span>Buat Laporan Pertama</span>
            </button>
          </div>
        )}
      </div>

      {/* FAQ Section */}
      <div className='bg-white rounded-xl lg:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8'>
        <FAQs />
      </div>
    </>
  );
}

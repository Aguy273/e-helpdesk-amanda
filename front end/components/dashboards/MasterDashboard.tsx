'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  Clock,
  AlertCircle,
  Users,
  Plus,
  Search,
  HelpCircle,
  BarChart3,
  TrendingUp,
  X,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronDown,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { Card } from '@/components/Card';
import { IncomingReportsTable } from '@/components/IncomingReportsTable';
import { ChatButton } from '@/components/ChatButton';
import { FAQModal } from '@/components/FAQModal';
import { FAQCard } from '@/components/FAQCard';
import { getReports } from '@/services/reports';
import { exportToCSV, exportToExcel } from '@/lib/exportUtils';
import type { FAQItem, Report } from '@/types';

export function MasterDashboard() {
  const { user, getAllFAQs, addFAQ, updateFAQ, deleteFAQ, allUsers, loadFAQs } =
    useUserStore();
  const router = useRouter();
  const [showFAQModal, setShowFAQModal] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQItem | null>(null);
  const [faqSearchTerm, setFaqSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'faqs'>('dashboard');
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // State for reports data
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [recentIncomingReports, setRecentIncomingReports] = useState<Report[]>(
    []
  );
  const [isLoadingReports, setIsLoadingReports] = useState(true);

  // Fetch reports data from API
  useEffect(() => {
    const fetchReports = async () => {
      setIsLoadingReports(true);
      try {
        // Fetch all reports to calculate statistics
        const allReportsResponse = await getReports(1, 200); // Get first 200 reports for comprehensive stats
        if (allReportsResponse.success && allReportsResponse.data) {
          setAllReports(allReportsResponse.data);
        }

        // Fetch recent pending reports for incoming table
        const pendingReportsResponse = await getReports(1, 5, 'PENDING');
        if (pendingReportsResponse.success && pendingReportsResponse.data) {
          setRecentIncomingReports(pendingReportsResponse.data);
        }
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setIsLoadingReports(false);
      }
    };

    fetchReports();

    // Load FAQs on component mount
    loadFAQs();
  }, [loadFAQs]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showExportDropdown && !target.closest('.relative')) {
        setShowExportDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showExportDropdown]);
  const completedReports = allReports.filter((r) => r.status === 'RESOLVED');
  const inProgressReports = allReports.filter(
    (r) => r.status === 'IN_PROGRESS'
  ).length;
  const pendingReports = allReports.filter(
    (r) => r.status === 'PENDING'
  ).length;
  const totalUsers = useUserStore.getState().allUsers.length;

  const calculateAverageResponseTime = () => {
    const completedReportsWithTimes = completedReports.filter(
      (report) => report.updatedAt
    );

    if (completedReportsWithTimes.length === 0) {
      return 'N/A';
    }

    const totalResponseTime = completedReportsWithTimes.reduce(
      (total, report) => {
        const createdTime = new Date(report.createdAt).getTime();
        const completedTime = new Date(report.updatedAt!).getTime();
        const responseTime = completedTime - createdTime;
        return total + responseTime;
      },
      0
    );

    const averageMs = totalResponseTime / completedReportsWithTimes.length;
    const averageHours = averageMs / (1000 * 60 * 60);

    if (averageHours < 1) {
      const averageMinutes = averageMs / (1000 * 60);
      return `${Math.round(averageMinutes)} menit`;
    } else if (averageHours < 24) {
      return `${averageHours.toFixed(1)} jam`;
    } else {
      const averageDays = averageHours / 24;
      return `${averageDays.toFixed(1)} hari`;
    }
  };

  const calculateSystemMetrics = () => {
    const totalReports = allReports.length;
    const completionRate =
      totalReports > 0
        ? Math.round((completedReports.length / totalReports) * 100)
        : 0;

    // Calculate reports by priority
    const highPriorityReports = allReports.filter(
      (r) => r.priority === 'high'
    ).length;
    const mediumPriorityReports = allReports.filter(
      (r) => r.priority === 'medium'
    ).length;
    const lowPriorityReports = allReports.filter(
      (r) => r.priority === 'low'
    ).length;

    // Calculate reports by category
    const categoryStats = allReports.reduce((acc, report) => {
      const category = report.category || 'General';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate recent activity (reports created in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentReports = allReports.filter(
      (r) => new Date(r.createdAt) > sevenDaysAgo
    ).length;

    return {
      totalReports,
      completionRate,
      highPriorityReports,
      mediumPriorityReports,
      lowPriorityReports,
      categoryStats,
      recentReports,
      averageResponseTime: calculateAverageResponseTime(),
    };
  };

  const systemMetrics = calculateSystemMetrics();

  // FAQ Management
  const allFAQs = getAllFAQs();
  const filteredFAQs = allFAQs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(faqSearchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(faqSearchTerm.toLowerCase())
  );

  const getCreatorName = (report: any) => {
    // Prioritas: gunakan user.name jika ada, fallback ke createdBy legacy
    if (report.user?.name) return report.user.name;
    if (report.createdBy) {
      const creator = allUsers.find((u) => u.id === report.createdBy);
      return creator ? creator.name : 'Unknown';
    }
    return 'System';
  };

  const getAssignedToName = (assignedTo?: string) => {
    if (!assignedTo) return 'Belum ditugaskan';
    const assignee = allUsers.find((u) => u.id === assignedTo);
    return assignee ? assignee.name : 'Unknown';
  };

  const handleFAQSubmit = async (data: any) => {
    try {
      let success = false;
      if (editingFAQ) {
        success = await updateFAQ(editingFAQ.id, data);
      } else {
        success = await addFAQ({
          ...data,
          createdBy: user!.id,
        });
      }

      if (success) {
        setEditingFAQ(null);
        setShowFAQModal(false);
        // Reload FAQs to get updated list
        await loadFAQs();
      } else {
        alert('Terjadi kesalahan saat menyimpan FAQ');
      }
    } catch (error) {
      console.error('Error submitting FAQ:', error);
      alert('Terjadi kesalahan saat menyimpan FAQ');
    }
  };

  const handleEditFAQ = (faq: FAQItem) => {
    setEditingFAQ(faq);
    setShowFAQModal(true);
  };

  const handleDeleteFAQ = async (faqId: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus FAQ ini?')) {
      try {
        const success = await deleteFAQ(faqId);
        if (success) {
          // Reload FAQs to get updated list
          await loadFAQs();
        } else {
          alert('Terjadi kesalahan saat menghapus FAQ');
        }
      } catch (error) {
        console.error('Error deleting FAQ:', error);
        alert('Terjadi kesalahan saat menghapus FAQ');
      }
    }
  };

  const handleToggleStatus = async (faq: FAQItem) => {
    try {
      const success = await updateFAQ(faq.id, { isActive: !faq.isActive });
      if (success) {
        // Reload FAQs to get updated list
        await loadFAQs();
      } else {
        alert('Terjadi kesalahan saat mengubah status FAQ');
      }
    } catch (error) {
      console.error('Error toggling FAQ status:', error);
      alert('Terjadi kesalahan saat mengubah status FAQ');
    }
  };

  const handleStatsClick = () => {
    setShowStatsModal(true);
  };

  const handleExport = async (format: 'csv' | 'excel') => {
    setIsExporting(true);
    setShowExportDropdown(false);

    try {
      // Fetch all reports for export
      const allReportsResponse = await getReports(1, 1000); // Get up to 1000 reports

      if (allReportsResponse.success && allReportsResponse.data) {
        const exportData = {
          reports: allReportsResponse.data,
          users: allUsers,
        };

        if (format === 'csv') {
          exportToCSV(exportData);
        } else {
          exportToExcel(exportData);
        }
      } else {
        alert('Gagal mengambil data laporan untuk export');
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Terjadi kesalahan saat export data');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      {/* Header with Tabs */}
      <div className='mb-6 lg:mb-8 bg-white rounded-xl lg:rounded-2xl p-4 sm:p-6 shadow-sm'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6'>
          <div className='mb-4 sm:mb-0'>
            <h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>
              Dashboard Master Admin
            </h1>
            <p className='text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base'>
              Selamat datang, {user?.name}
            </p>
          </div>

          {/* Export Button with Dropdown */}
          <div className='relative'>
            <button
              onClick={() => setShowExportDropdown(!showExportDropdown)}
              disabled={isExporting}
              className='flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
            >
              {isExporting ? (
                <>
                  <div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin'></div>
                  <span className='text-sm font-medium'>Mengexport...</span>
                </>
              ) : (
                <>
                  <Download className='w-4 h-4' />
                  <span className='text-sm font-medium'>Export Laporan</span>
                  <ChevronDown className='w-4 h-4' />
                </>
              )}
            </button>

            {/* Export Dropdown */}
            {showExportDropdown && !isExporting && (
              <div className='absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10'>
                <div className='py-2'>
                  <button
                    onClick={() => handleExport('csv')}
                    className='flex items-center space-x-3 w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors duration-200'
                  >
                    <FileText className='w-4 h-4 text-green-600' />
                    <div>
                      <div className='font-medium'>Export CSV</div>
                      <div className='text-xs text-gray-500'>
                        Format comma-separated values
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleExport('excel')}
                    className='flex items-center space-x-3 w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors duration-200'
                  >
                    <FileSpreadsheet className='w-4 h-4 text-green-600' />
                    <div>
                      <div className='font-medium'>Export Excel</div>
                      <div className='text-xs text-gray-500'>
                        Format Microsoft Excel
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className='flex space-x-1 bg-gray-100 p-1 rounded-lg'>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-2 px-3 sm:px-4 rounded-md text-xs sm:text-sm font-medium transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('faqs')}
            className={`flex-1 py-2 px-3 sm:px-4 rounded-md text-xs sm:text-sm font-medium transition-colors ${
              activeTab === 'faqs'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Kelola FAQ
          </button>
        </div>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <>
          {/* Rounded container for cards */}
          <div className='bg-gray-50 rounded-xl lg:rounded-2xl p-4 sm:p-6 mb-6 lg:mb-8'>
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6'>
              <Card
                title='Total Users'
                value={totalUsers}
                icon={Users}
                borderColor='yellow'
                onClick={() => router.push('/dashboard/users')}
              />

              <Card
                title='Laporan Selesai'
                value={completedReports.length}
                icon={CheckCircle}
                borderColor='green'
                onClick={() =>
                  router.push('/dashboard/reports?status=completed')
                }
              />

              <Card
                title='Laporan Sedang Dikerjakan'
                value={inProgressReports}
                icon={Clock}
                borderColor='blue'
                onClick={() =>
                  router.push('/dashboard/reports?status=in-progress')
                }
              />

              <Card
                title='Laporan Belum Dikerjakan'
                value={pendingReports}
                icon={AlertCircle}
                borderColor='red'
                onClick={() => router.push('/dashboard/reports?status=PENDING')}
              />
            </div>
          </div>

          {/* Incoming Reports Table */}
          <div className='mt-8 lg:mt-12'>
            <div className='flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 space-y-2 sm:space-y-0'>
              <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>
                Laporan Masuk Terbaru
              </h2>
              <button
                onClick={() => router.push('/dashboard/reports')}
                className='text-blue-600 hover:text-blue-800 text-sm font-medium text-left sm:text-right'
              >
                Lihat Semua Laporan
              </button>
            </div>
            {isLoadingReports ? (
              <div className='bg-white rounded-xl shadow-sm border border-gray-100 p-8'>
                <div className='animate-pulse space-y-4'>
                  <div className='h-4 bg-gray-200 rounded w-1/4'></div>
                  <div className='space-y-3'>
                    <div className='h-4 bg-gray-200 rounded'></div>
                    <div className='h-4 bg-gray-200 rounded w-5/6'></div>
                    <div className='h-4 bg-gray-200 rounded w-4/6'></div>
                  </div>
                </div>
              </div>
            ) : (
              <IncomingReportsTable
                reports={recentIncomingReports}
                basePath='/dashboard/reports'
              />
            )}
          </div>

          {/* System Overview */}
          <div className='mt-8 lg:mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8'>
            {/* Recent Reports */}
            <div className='bg-white rounded-xl lg:rounded-2xl shadow-lg p-4 sm:p-6'>
              <h2 className='text-lg sm:text-xl font-semibold text-gray-900 mb-4 sm:mb-6'>
                Laporan Terbaru
              </h2>
              <div className='overflow-x-auto'>
                <table className='min-w-full divide-y divide-gray-200'>
                  <thead className='bg-gray-50'>
                    <tr>
                      <th className='px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                        Judul
                      </th>
                      <th className='px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className='bg-white divide-y divide-gray-200'>
                    {allReports.slice(0, 5).map((report) => (
                      <tr
                        key={report.id}
                        className='hover:bg-gray-50 transition-colors duration-200'
                      >
                        <td className='px-3 sm:px-4 py-3 sm:py-4'>
                          <div className='text-sm font-medium text-gray-900 truncate max-w-[200px] sm:max-w-none'>
                            {report.title}
                          </div>
                        </td>
                        <td className='px-3 sm:px-4 py-3 sm:py-4 whitespace-nowrap'>
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              report.status === 'RESOLVED'
                                ? 'bg-green-100 text-green-800'
                                : report.status === 'IN_PROGRESS'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {report.status === 'RESOLVED'
                              ? 'Selesai'
                              : report.status === 'IN_PROGRESS'
                              ? 'Dikerjakan'
                              : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* System Stats - Clickable */}
            <div
              className='bg-white rounded-2xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-shadow duration-200'
              onClick={handleStatsClick}
            >
              <div className='flex items-center justify-between mb-6'>
                <h2 className='text-xl font-semibold text-gray-900'>
                  Statistik Sistem
                </h2>
                <div className='flex items-center space-x-2 text-blue-600'>
                  <BarChart3 className='w-5 h-5' />
                  <span className='text-sm font-medium'>Klik untuk detail</span>
                </div>
              </div>
              <div className='space-y-4'>
                <div className='flex justify-between items-center'>
                  <span className='text-sm font-medium text-gray-600'>
                    Total Laporan
                  </span>
                  <span className='text-lg font-bold text-gray-900'>
                    {systemMetrics.totalReports}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm font-medium text-gray-600'>
                    Tingkat Penyelesaian
                  </span>
                  <span className='text-lg font-bold text-green-600'>
                    {systemMetrics.completionRate}%
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm font-medium text-gray-600'>
                    Rata-rata Response Time
                  </span>
                  <span className='text-lg font-bold text-blue-600'>
                    {systemMetrics.averageResponseTime}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm font-medium text-gray-600'>
                    User Aktif
                  </span>
                  <span className='text-lg font-bold text-yellow-600'>
                    {totalUsers}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm font-medium text-gray-600'>
                    Laporan Minggu Ini
                  </span>
                  <span className='text-lg font-bold text-purple-600'>
                    {systemMetrics.recentReports}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* FAQ Tab */}
      {activeTab === 'faqs' && (
        <>
          {/* FAQ Header */}
          <div className='mb-6 bg-white rounded-2xl p-6 shadow-sm'>
            <div className='flex items-center justify-between mb-4'>
              <div className='flex items-center space-x-3'>
                <HelpCircle className='w-8 h-8 text-blue-600' />
                <div>
                  <h2 className='text-2xl font-bold text-gray-900'>
                    Master FAQ Management
                  </h2>
                  <p className='text-gray-600'>
                    Kelola semua FAQ sistem dengan kontrol penuh
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowFAQModal(true)}
                className='bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center space-x-2'
              >
                <Plus className='w-5 h-5' />
                <span>Buat FAQ</span>
              </button>
            </div>

            {/* Search */}
            <div className='relative'>
              <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' />
              <input
                type='text'
                placeholder='Cari FAQ...'
                value={faqSearchTerm}
                onChange={(e) => setFaqSearchTerm(e.target.value)}
                className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
              />
            </div>
          </div>

          {/* FAQ Grid */}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {filteredFAQs.length === 0 ? (
              <div className='col-span-full text-center py-12'>
                <HelpCircle className='w-16 h-16 text-gray-300 mx-auto mb-4' />
                <h3 className='text-lg font-medium text-gray-900 mb-2'>
                  Belum ada FAQ
                </h3>
                <p className='text-gray-500 mb-4'>
                  Mulai buat FAQ pertama untuk membantu staff
                </p>
                <button
                  onClick={() => setShowFAQModal(true)}
                  className='bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200'
                >
                  Buat FAQ Pertama
                </button>
              </div>
            ) : (
              filteredFAQs.map((faq) => (
                <div key={faq.id} className='relative'>
                  <FAQCard
                    faq={faq}
                    onEdit={handleEditFAQ}
                    onDelete={handleDeleteFAQ}
                    onToggleStatus={handleToggleStatus}
                    showActions={true}
                  />
                  {/* Creator Badge */}
                  <div className='absolute top-2 right-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full'>
                    {faq.createdBy
                      ? getCreatorName({ createdBy: faq.createdBy })
                      : 'System'}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* FAQ Modal */}
      <FAQModal
        isOpen={showFAQModal}
        onClose={() => {
          setShowFAQModal(false);
          setEditingFAQ(null);
        }}
        onSubmit={handleFAQSubmit}
        editingFAQ={editingFAQ}
        title={editingFAQ ? 'Edit FAQ' : 'Buat FAQ Baru'}
      />

      {/* Statistics Detail Modal - extensive stats display */}
      {showStatsModal && (
        <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
            <div className='sticky top-0 bg-white border-b border-gray-200 p-6'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center space-x-3'>
                  <TrendingUp className='w-8 h-8 text-blue-600' />
                  <h2 className='text-xl font-semibold text-gray-900'>
                    Detail Statistik Sistem
                  </h2>
                </div>
                <button
                  onClick={() => setShowStatsModal(false)}
                  className='text-gray-400 hover:text-gray-600 transition-colors duration-200'
                >
                  <X className='w-6 h-6' />
                </button>
              </div>
            </div>

            <div className='p-6'>
              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
                <div className='bg-green-50 rounded-lg p-4'>
                  <div className='flex items-center'>
                    <CheckCircle className='w-8 h-8 text-green-600' />
                    <div className='ml-3'>
                      <p className='text-sm font-medium text-green-900'>
                        Tingkat Penyelesaian
                      </p>
                      <p className='text-2xl font-bold text-green-600'>
                        {systemMetrics.completionRate}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className='bg-blue-50 rounded-lg p-4'>
                  <div className='flex items-center'>
                    <Clock className='w-8 h-8 text-blue-600' />
                    <div className='ml-3'>
                      <p className='text-sm font-medium text-blue-900'>
                        Rata-rata Waktu
                      </p>
                      <p className='text-2xl font-bold text-blue-600'>
                        {systemMetrics.averageResponseTime}
                      </p>
                    </div>
                  </div>
                </div>

                <div className='bg-yellow-50 rounded-lg p-4'>
                  <div className='flex items-center'>
                    <Users className='w-8 h-8 text-yellow-600' />
                    <div className='ml-3'>
                      <p className='text-sm font-medium text-yellow-900'>
                        Total User
                      </p>
                      <p className='text-2xl font-bold text-yellow-600'>
                        {totalUsers}
                      </p>
                    </div>
                  </div>
                </div>

                <div className='bg-purple-50 rounded-lg p-4'>
                  <div className='flex items-center'>
                    <TrendingUp className='w-8 h-8 text-purple-600' />
                    <div className='ml-3'>
                      <p className='text-sm font-medium text-purple-900'>
                        Minggu Ini
                      </p>
                      <p className='text-2xl font-bold text-purple-600'>
                        {systemMetrics.recentReports}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className='mb-8'>
                <h3 className='text-lg font-semibold text-gray-900 mb-4'>
                  Distribusi Prioritas
                </h3>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                  <div className='bg-red-50 rounded-lg p-4'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-medium text-red-900'>
                        Prioritas Tinggi
                      </span>
                      <span className='text-xl font-bold text-red-600'>
                        {systemMetrics.highPriorityReports}
                      </span>
                    </div>
                  </div>
                  <div className='bg-yellow-50 rounded-lg p-4'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-medium text-yellow-900'>
                        Prioritas Sedang
                      </span>
                      <span className='text-xl font-bold text-yellow-600'>
                        {systemMetrics.mediumPriorityReports}
                      </span>
                    </div>
                  </div>
                  <div className='bg-green-50 rounded-lg p-4'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-medium text-green-900'>
                        Prioritas Rendah
                      </span>
                      <span className='text-xl font-bold text-green-600'>
                        {systemMetrics.lowPriorityReports}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className='mb-8'>
                <h3 className='text-lg font-semibold text-gray-900 mb-4'>
                  Distribusi Kategori
                </h3>
                <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'>
                  {Object.entries(systemMetrics.categoryStats).map(
                    ([category, count]) => (
                      <div key={category} className='bg-gray-50 rounded-lg p-4'>
                        <div className='text-center'>
                          <p className='text-sm font-medium text-gray-600'>
                            {category}
                          </p>
                          <p className='text-xl font-bold text-gray-900'>
                            {count}
                          </p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Button */}
      <ChatButton href='/dashboard/chat' tooltip='Chat support' />
    </>
  );
}

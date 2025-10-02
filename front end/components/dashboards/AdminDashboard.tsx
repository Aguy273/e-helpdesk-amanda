'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  Clock,
  AlertCircle,
  Plus,
  Search,
  HelpCircle,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { Card } from '@/components/Card';
import { IncomingReportsTable } from '@/components/IncomingReportsTable';
import { FAQModal } from '@/components/FAQModal';
import { FAQCard } from '@/components/FAQCard';
import { getReports } from '@/services/reports';
import type { FAQItem, Report } from '@/types';

export function AdminDashboard() {
  const { user, getAllFAQs, addFAQ, updateFAQ, deleteFAQ, loadFAQs } =
    useUserStore();
  const router = useRouter();
  const [showFAQModal, setShowFAQModal] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQItem | null>(null);
  const [faqSearchTerm, setFaqSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'faqs'>('dashboard');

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
        const allReportsResponse = await getReports(1, 100); // Get first 100 reports for stats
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

  const completedReports = allReports.filter(
    (r) => r.status === 'RESOLVED'
  ).length;
  const inProgressReports = allReports.filter(
    (r) => r.status === 'IN_PROGRESS'
  ).length;
  const pendingReports = allReports.filter(
    (r) => r.status === 'PENDING'
  ).length;

  // FAQ Management
  const allFAQs = getAllFAQs();
  const filteredFAQs = allFAQs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(faqSearchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(faqSearchTerm.toLowerCase())
  );

  console.log('filtered FAQs:', filteredFAQs);

  const handleFAQSubmit = async (data: any, files?: File[]) => {
    try {
      let success = false;

      if (editingFAQ) {
        // For updates, use the file upload service if files are provided
        if (files && files.length > 0) {
          const { updateFAQWithFiles } = await import('@/services/faqs');
          const response = await updateFAQWithFiles(
            editingFAQ.id,
            {
              question: data.question,
              answer: data.answer,
              category: data.category,
              type: data.type,
              content: data.content,
            },
            files,
            data.filesToRemove
          );
          success = response.success;
        } else {
          // Regular update without files
          success = await updateFAQ(editingFAQ.id, data);
        }
      } else {
        // For new FAQs, use file upload service if files are provided
        if (files && files.length > 0) {
          const { createFAQWithFiles } = await import('@/services/faqs');
          const response = await createFAQWithFiles(
            {
              question: data.question,
              answer: data.answer,
              category: data.category,
              type: data.type,
              content: data.content,
              createdBy: user!.id,
            },
            files
          );
          success = response.success;
        } else {
          // Regular creation without files
          success = await addFAQ({
            ...data,
            createdBy: user!.id,
          });
        }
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

  return (
    <>
      {/* Header with Tabs */}
      <div className='mb-6 lg:mb-8 bg-white rounded-xl lg:rounded-2xl p-4 sm:p-6 shadow-sm'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6'>
          <div className='mb-4 sm:mb-0'>
            <h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>
              Dashboard Admin
            </h1>
            <p className='text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base'>
              Selamat datang,{' '}
              <span className='font-semibold text-black'>{user?.name}</span>
            </p>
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
          <div className='bg-gray-50 rounded-xl lg:rounded-2xl p-4 sm:p-6 mb-6 lg:mb-8'>
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6'>
              <Card
                title='Laporan Selesai'
                value={completedReports}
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
                onClick={() => router.push('/dashboard/reports?status=pending')}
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
                    Kelola FAQ
                  </h2>
                  <p className='text-gray-600'>
                    Buat dan kelola pertanyaan yang sering ditanyakan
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
                <FAQCard
                  key={faq.id}
                  faq={faq}
                  onEdit={handleEditFAQ}
                  onDelete={handleDeleteFAQ}
                  onToggleStatus={handleToggleStatus}
                  showActions={true}
                />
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
    </>
  );
}

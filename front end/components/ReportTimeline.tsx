'use client';

import {
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Pause,
  User,
  Calendar,
  MessageSquare,
  History,
} from 'lucide-react';
import type { Report } from '@/types';
import { useUserStore } from '@/store/userStore';

interface ReportTimelineProps {
  report: Report;
  showFullHistory?: boolean;
}

export function ReportTimeline({
  report,
  showFullHistory = true,
}: ReportTimelineProps) {
  const { getAllUsers } = useUserStore();
  const allUsers = getAllUsers();

  const getStatusIcon = (status: Report['status']) => {
    switch (status) {
      case 'RESOLVED':
        return <CheckCircle className='w-5 h-5 text-green-500' />;
      case 'IN_PROGRESS':
        return <Clock className='w-5 h-5 text-blue-500' />;
      case 'PENDING':
        return <AlertCircle className='w-5 h-5 text-yellow-500' />;
      case 'ON_HOLD':
        return <Pause className='w-5 h-5 text-orange-500' />;
      case 'CLOSED':
        return <XCircle className='w-5 h-5 text-red-500' />;
      default:
        return <AlertCircle className='w-5 h-5 text-gray-500' />;
    }
  };

  const getStatusText = (status: Report['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'Laporan Selesai';
      case 'IN_PROGRESS':
        return 'Sedang Dikerjakan';
      case 'PENDING':
        return 'Menunggu Ditangani';
      case 'ON_HOLD':
        return 'Laporan Ditahan';
      case 'CLOSED':
        return 'Laporan Ditolak';
      default:
        return 'Status Tidak Diketahui';
    }
  };

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'bg-green-50 border-green-200 text-green-900';
      case 'IN_PROGRESS':
        return 'bg-blue-50 border-blue-200 text-blue-900';
      case 'PENDING':
        return 'bg-yellow-50 border-yellow-200 text-yellow-900';
      case 'ON_HOLD':
        return 'bg-orange-50 border-orange-200 text-orange-900';
      case 'CLOSED':
        return 'bg-red-50 border-red-200 text-red-900';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-900';
    }
  };

  const getStatusDescription = (status: Report['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'Masalah telah diselesaikan dan laporan ditutup';
      case 'IN_PROGRESS':
        return 'Tim sedang menangani dan menyelesaikan masalah';
      case 'PENDING':
        return 'Laporan baru masuk dan menunggu penanganan';
      case 'ON_HOLD':
        return 'Penanganan dihentikan sementara karena alasan tertentu';
      case 'CLOSED':
        return 'Laporan ditolak atau tidak dapat diproses';
      default:
        return 'Status laporan tidak diketahui';
    }
  };

  const getUserName = (userId: string) => {
    const user = allUsers.find((u) => u.id === userId);
    return user?.name || 'Unknown User';
  };

  const getStatusVerb = (status: Report['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'Diselesaikan';
      case 'IN_PROGRESS':
        return 'Dikerjakan';
      case 'PENDING':
        return 'Dibuat';
      case 'ON_HOLD':
        return 'Ditahan';
      case 'CLOSED':
        return 'Ditolak';
      default:
        return 'Diubah';
    }
  };

  const createTimeline = () => {
    const timeline = [];

    // Add creation entry
    timeline.push({
      id: 'created',
      status: 'pending' as const,
      changedBy: report.createdBy,
      changedAt: report.createdAt,
      note: 'Laporan dibuat dan masuk ke sistem',
      isCreation: true,
    });

    // Add status history if available
    if (report.statusHistory && report.statusHistory.length > 0) {
      timeline.push(
        ...report.statusHistory.map((entry) => ({
          ...entry,
          isCreation: false,
        }))
      );
    } else if (report.status !== 'PENDING') {
      // If no history but status changed, add current status
      timeline.push({
        id: 'current',
        status: report.status,
        changedBy: report.assignedTo || report.createdBy,
        changedAt: report.updatedAt || report.createdAt,
        note: `Status diubah menjadi ${getStatusText(report.status)}`,
        isCreation: false,
      });
    }

    return timeline.sort(
      (a, b) =>
        new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime()
    );
  };

  const timeline = createTimeline();
  const displayTimeline = showFullHistory ? timeline : timeline.slice(-3); // Show last 3 entries if not full

  console.log('displayTimeline', displayTimeline);

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60)
    );
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    let relativeTime = '';
    if (diffInMinutes < 1) {
      relativeTime = 'Baru saja';
    } else if (diffInMinutes < 60) {
      relativeTime = `${diffInMinutes} menit yang lalu`;
    } else if (diffInHours < 24) {
      relativeTime = `${diffInHours} jam yang lalu`;
    } else if (diffInDays < 7) {
      relativeTime = `${diffInDays} hari yang lalu`;
    } else {
      relativeTime = date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }

    const fullDate = date.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return { relativeTime, fullDate };
  };

  return (
    <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
      <div className='bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-200'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-3'>
            <div className='p-2 bg-blue-100 rounded-full'>
              <History className='w-5 h-5 text-blue-600' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-gray-900'>
                Timeline Status Laporan
              </h3>
              <p className='text-sm text-gray-600'>
                Riwayat perubahan dan perkembangan laporan
              </p>
            </div>
          </div>
          {!showFullHistory && timeline.length > 3 && (
            <span className='text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full'>
              Menampilkan 3 terakhir dari {timeline.length} entri
            </span>
          )}
        </div>
      </div>

      <div className='p-6'>
        {displayTimeline.length === 0 ? (
          <div className='text-center py-8'>
            <Clock className='w-12 h-12 text-gray-300 mx-auto mb-3' />
            <p className='text-gray-500'>Belum ada riwayat status</p>
          </div>
        ) : (
          <div className='space-y-6'>
            {displayTimeline.map((item, index) => {
              const { relativeTime, fullDate } = formatDateTime(item.changedAt);
              const isLatest = index === displayTimeline.length - 1;
              const isCreation = 'isCreation' in item && item.isCreation;

              return (
                <div key={item.id} className='relative'>
                  {/* Timeline connector line */}
                  {index < displayTimeline.length - 1 && (
                    <div className='absolute left-6 top-12 w-0.5 h-16 bg-gradient-to-b from-gray-300 to-gray-200'></div>
                  )}

                  <div
                    className={`relative flex items-start space-x-4 p-4 rounded-xl border-2 transition-all duration-200 ${
                      isLatest
                        ? `${getStatusColor(item.status)} border-2 shadow-sm`
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {/* Status icon with enhanced styling */}
                    <div
                      className={`flex-shrink-0 p-2 rounded-full ${
                        isLatest ? 'bg-white shadow-sm' : 'bg-white'
                      }`}
                    >
                      {getStatusIcon(item.status)}
                    </div>

                    <div className='flex-1 min-w-0'>
                      {/* Header with status and time */}
                      <div className='flex items-start justify-between mb-2'>
                        <div>
                          <h4
                            className={`text-sm font-semibold ${
                              isLatest ? 'text-gray-900' : 'text-gray-700'
                            }`}
                          >
                            {isCreation
                              ? 'Laporan Dibuat'
                              : getStatusText(item.status)}
                            {isLatest && (
                              <span className='ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
                                Status Terkini
                              </span>
                            )}
                          </h4>
                          <p
                            className={`text-xs mt-1 ${
                              isLatest ? 'text-gray-600' : 'text-gray-500'
                            }`}
                          >
                            {getStatusDescription(item.status)}
                          </p>
                        </div>
                        <div className='text-right'>
                          <span
                            className={`text-xs font-medium ${
                              isLatest ? 'text-gray-700' : 'text-gray-500'
                            }`}
                          >
                            {relativeTime}
                          </span>
                        </div>
                      </div>

                      {/* User and timestamp info */}
                      <div className='flex items-center space-x-4 mb-3'>
                        <div className='flex items-center space-x-2'>
                          <div className='w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center'>
                            <User className='w-3 h-3 text-blue-600' />
                          </div>
                          <span
                            className={`text-sm font-medium ${
                              isLatest ? 'text-gray-800' : 'text-gray-600'
                            }`}
                          >
                            {getUserName(item.changedBy)}
                          </span>
                        </div>
                        <div className='flex items-center space-x-2'>
                          <Calendar className='w-3 h-3 text-gray-400' />
                          <span
                            className='text-xs text-gray-500'
                            title={fullDate}
                          >
                            {fullDate}
                          </span>
                        </div>
                      </div>

                      {/* Note/description */}
                      {item.note && (
                        <div
                          className={`p-3 rounded-lg border ${
                            isLatest
                              ? 'bg-white border-gray-200 shadow-sm'
                              : 'bg-white border-gray-100'
                          }`}
                        >
                          <div className='flex items-start space-x-2'>
                            <MessageSquare className='w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0' />
                            <p
                              className={`text-sm leading-relaxed ${
                                isLatest ? 'text-gray-800' : 'text-gray-600'
                              }`}
                            >
                              <span className='font-medium text-gray-900'>
                                {'Status diubah menjadi '}
                                {getStatusText(item.status)}
                                {' oleh '}
                                {getUserName(item.changedBy)}
                                {' – Catatan: '}
                              </span>
                              {item.note}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {report.status === 'completed' && (
          <div className='mt-6 p-4 bg-green-50 rounded-lg border border-green-200'>
            <div className='flex items-center space-x-2'>
              <CheckCircle className='w-5 h-5 text-green-600' />
              <span className='text-sm font-medium text-green-800'>
                Laporan telah diselesaikan dengan sukses
              </span>
            </div>
            <p className='text-sm text-green-700 mt-1'>
              Total waktu penanganan:{' '}
              {(() => {
                const created = new Date(report.createdAt);
                const completed = new Date(
                  timeline[timeline.length - 1]?.changedAt || report.createdAt
                );
                const diffInHours = Math.floor(
                  (completed.getTime() - created.getTime()) / (1000 * 60 * 60)
                );
                const days = Math.floor(diffInHours / 24);
                const hours = diffInHours % 24;

                if (days > 0) {
                  return `${days} hari ${hours} jam`;
                } else {
                  return `${hours} jam`;
                }
              })()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

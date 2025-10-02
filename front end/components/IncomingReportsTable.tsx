'use client';

import Link from 'next/link';
import {
  Calendar,
  User,
  Mail,
  AlertTriangle,
  Clock,
  Phone,
  MessageCircle,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Report } from '@/types';

interface IncomingReportsTableProps {
  reports: Report[];
  basePath: string;
}

export function IncomingReportsTable({
  reports,
  basePath,
}: IncomingReportsTableProps) {
  const sortedReports = [...reports].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Helper functions for getting user data from report.user
  const getCreatorName = (report: Report) => {
    return report.user?.name || report.reporterName || 'Unknown User';
  };

  const getCreatorEmail = (report: Report) => {
    return report.user?.email || 'unknown@email.com';
  };

  const getCreatorPhone = (report: Report) => {
    // Hanya menggunakan phoneNumber dari report karena user object di API response terbatas
    return report.phoneNumber || null;
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'resolved':
        return (
          <Badge
            variant='default'
            className='bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
          >
            Selesai
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge
            variant='default'
            className='bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
          >
            Dikerjakan
          </Badge>
        );
      case 'pending':
        return (
          <Badge
            variant='default'
            className='bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
          >
            Pending
          </Badge>
        );
      case 'on_hold':
        return (
          <Badge
            variant='default'
            className='bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
          >
            Ditahan
          </Badge>
        );
      case 'rejected':
        return <Badge variant='secondary'>Ditolak</Badge>;
      default:
        return <Badge variant='outline'>{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return <Badge variant='destructive'>Tinggi</Badge>;
      case 'medium':
        return (
          <Badge
            variant='default'
            className='bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100'
          >
            Sedang
          </Badge>
        );
      case 'low':
        return (
          <Badge
            variant='default'
            className='bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
          >
            Rendah
          </Badge>
        );
      default:
        return <Badge variant='secondary'>Sedang</Badge>;
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours =
      Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return {
        display: `Hari ini, ${date.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        isRecent: diffInHours < 2,
      };
    } else if (diffInHours < 48) {
      return {
        display: `Kemarin, ${date.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        isRecent: false,
      };
    } else {
      return {
        display: date.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        isRecent: false,
      };
    }
  };

  return (
    <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
      {/* Mobile view */}
      <div className='block lg:hidden'>
        {sortedReports.length === 0 ? (
          <div className='p-8 text-center'>
            <div className='w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4'>
              <Clock className='w-8 h-8 text-gray-400' />
            </div>
            <h3 className='text-lg font-medium text-gray-900 mb-2'>
              Tidak ada laporan masuk
            </h3>
            <p className='text-gray-500'>
              Belum ada laporan baru yang masuk hari ini
            </p>
          </div>
        ) : (
          <div className='divide-y divide-gray-200'>
            {sortedReports.map((report) => {
              const dateTime = formatDateTime(report.createdAt);
              const creatorPhone = getCreatorPhone(report);
              return (
                <div key={report.id} className='p-4 space-y-3'>
                  {/* Time and Status */}
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center space-x-2'>
                      <Calendar className='w-4 h-4 text-gray-500' />
                      <p
                        className={`text-sm font-medium ${
                          dateTime.isRecent ? 'text-blue-600' : 'text-gray-900'
                        }`}
                      >
                        {dateTime.display}
                      </p>
                    </div>
                    <div className='flex items-center space-x-2'>
                      {getStatusBadge(report.status)}
                      {getPriorityBadge(report.priority)}
                    </div>
                  </div>

                  {/* Title and Description */}
                  <div>
                    <Link
                      href={`${basePath}/${report.id}`}
                      className='text-blue-600 hover:text-blue-800 font-semibold text-sm hover:underline transition-colors'
                    >
                      {report.title}
                    </Link>
                    <p className='text-sm text-gray-600 mt-1 line-clamp-2'>
                      {report.description}
                    </p>
                  </div>

                  {/* Creator and Contact */}
                  <div className='space-y-2'>
                    <div className='flex items-center space-x-2'>
                      <User className='w-4 h-4 text-blue-600' />
                      <span className='text-sm font-medium text-gray-900'>
                        {getCreatorName(report)}
                      </span>
                    </div>

                    {creatorPhone && (
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          <Phone className='w-4 h-4 text-green-600' />
                          <span className='text-sm text-gray-700'>
                            {creatorPhone}
                          </span>
                        </div>
                        <a
                          href={`https://wa.me/${creatorPhone.replace(
                            /\D/g,
                            ''
                          )}`}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='inline-flex items-center px-2 py-1 bg-green-50 text-green-700 text-xs rounded-full hover:bg-green-100 transition-colors border border-green-200'
                        >
                          <MessageCircle className='w-3 h-3 mr-1' />
                          WhatsApp
                        </a>
                      </div>
                    )}
                  </div>

                  {dateTime.isRecent && (
                    <div className='flex items-center space-x-1'>
                      <AlertTriangle className='w-3 h-3 text-blue-500' />
                      <span className='text-xs text-blue-600 font-medium'>
                        Baru masuk
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop view */}
      <div className='hidden lg:block'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-[200px]'>Waktu</TableHead>
              <TableHead>Laporan</TableHead>
              <TableHead className='w-[180px]'>Pembuat</TableHead>
              <TableHead className='w-[220px]'>Kontak</TableHead>
              <TableHead className='w-[120px]'>Status</TableHead>
              <TableHead className='w-[120px]'>Prioritas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className='h-32 text-center'>
                  <div className='w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                    <Clock className='w-8 h-8 text-gray-400' />
                  </div>
                  <h3 className='text-lg font-medium text-gray-900 mb-2'>
                    Tidak ada laporan masuk
                  </h3>
                  <p className='text-gray-500'>
                    Belum ada laporan baru yang masuk hari ini
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              sortedReports.map((report) => {
                const dateTime = formatDateTime(report.createdAt);
                const creatorPhone = getCreatorPhone(report);
                return (
                  <TableRow key={report.id} className='group'>
                    <TableCell>
                      <div className='flex items-center space-x-3'>
                        <div className='w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center'>
                          <Calendar className='w-4 h-4 text-gray-500' />
                        </div>
                        <div>
                          <p
                            className={`text-sm font-medium ${
                              dateTime.isRecent
                                ? 'text-blue-600'
                                : 'text-gray-900'
                            }`}
                          >
                            {dateTime.display}
                          </p>
                          {dateTime.isRecent && (
                            <div className='flex items-center space-x-1 mt-1'>
                              <AlertTriangle className='w-3 h-3 text-blue-500' />
                              <span className='text-xs text-blue-600 font-medium'>
                                Baru masuk
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Link
                          href={`${basePath}/${report.id}`}
                          className='text-blue-600 hover:text-blue-800 font-semibold text-sm group-hover:underline transition-colors'
                        >
                          {report.title}
                        </Link>
                        <p className='text-sm text-gray-600 line-clamp-2 mt-1 leading-relaxed'>
                          {report.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center space-x-3'>
                        <div className='w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center'>
                          <User className='w-4 h-4 text-blue-600' />
                        </div>
                        <div>
                          <p className='text-sm font-medium text-gray-900'>
                            {getCreatorName(report)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='space-y-2'>
                        {/* Phone/WhatsApp contact */}
                        {creatorPhone && (
                          <div className='flex items-center space-x-2'>
                            <div className='w-6 h-6 bg-green-100 rounded-full flex items-center justify-center'>
                              <Phone className='w-3 h-3 text-green-600' />
                            </div>
                            <div className='flex items-center space-x-2'>
                              <span className='text-sm text-gray-700 font-medium'>
                                {creatorPhone}
                              </span>
                              {/* WhatsApp link */}
                              <a
                                href={`https://wa.me/${creatorPhone.replace(
                                  /\D/g,
                                  ''
                                )}`}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='inline-flex items-center px-2 py-1 bg-green-50 text-green-700 text-xs rounded-full hover:bg-green-100 transition-colors border border-green-200'
                              >
                                <MessageCircle className='w-3 h-3 mr-1' />
                                WhatsApp
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Email contact */}
                        <div className='flex items-center space-x-2'>
                          <div className='w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center'>
                            <Mail className='w-3 h-3 text-gray-500' />
                          </div>
                          <span className='text-sm text-gray-600'>
                            {getCreatorEmail(report)}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(report.status)}</TableCell>
                    <TableCell>{getPriorityBadge(report.priority)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

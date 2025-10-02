'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, Edit, Trash2, Lock, Unlock, ArrowUpDown } from 'lucide-react';
import type { Report, PaginationInfo } from '@/types';

interface ReportsTableNewProps {
  reports: Report[];
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  onReportUpdate?: (id: string, data: Partial<Report>) => void;
  onEditReport?: (report: Report) => void;
  onDeleteReport?: (report: Report) => void;
  showAssignedTo?: boolean;
  showCreatedBy?: boolean;
  showActions?: boolean;
  isLoading?: boolean;
}

export function ReportsTableNew({
  reports,
  pagination,
  onPageChange,
  onReportUpdate,
  onEditReport,
  onDeleteReport,
  showAssignedTo = true,
  showCreatedBy = true,
  showActions = true,
  isLoading = false,
}: ReportsTableNewProps) {
  const router = useRouter();

  const handleViewReport = (report: Report) => {
    console.log('Viewing report:', report);

    router.push(`/dashboard/reports/${report.id}`);
  };

  const getStatusBadge = (status: Report['status']) => {
    const statusConfig = {
      PENDING: {
        label: 'Pending',
        variant: 'secondary' as const,
        className: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      },
      IN_PROGRESS: {
        label: 'Dikerjakan',
        variant: 'default' as const,
        className: 'bg-blue-100 text-blue-800 border-blue-200',
      },
      RESOLVED: {
        label: 'Terselesaikan',
        variant: 'outline' as const,
        className: 'bg-green-100 text-green-800 border-green-200',
      },
      CLOSED: {
        label: 'Ditutup',
        variant: 'outline' as const,
        className: 'bg-gray-100 text-gray-800 border-gray-200',
      },
      ON_HOLD: {
        label: 'Ditahan',
        variant: 'outline' as const,
        className: 'bg-gray-100 text-gray-800 border-orange-200',
      },
    };

    const config = statusConfig[status] || {
      label: status,
      variant: 'secondary' as const,
      className: '',
    };

    return (
      <Badge
        variant={config.variant}
        className={`whitespace-nowrap ${config.className}`}
      >
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd MMM yyyy, HH:mm', { locale: id });
    } catch {
      return dateString;
    }
  };

  const truncateText = (text: string, maxLength: number = 50) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const generatePageNumbers = () => {
    const { currentPage, totalPages } = pagination;
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('ellipsis');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('ellipsis');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Memuat data...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex items-center justify-center py-8'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600'></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <CardTitle>Daftar Laporan</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Mobile View */}
          <div className='block lg:hidden space-y-4'>
            {reports.length === 0 ? (
              <div className='text-center py-8'>
                <p className='text-muted-foreground'>Tidak ada data laporan.</p>
              </div>
            ) : (
              reports.map((report, index) => (
                <div
                  key={report.id}
                  className='border rounded-lg p-4 space-y-3'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1 min-w-0'>
                      <h3 className='font-semibold text-sm truncate'>
                        {report.title}
                      </h3>
                      <p className='text-xs text-muted-foreground mt-1 line-clamp-2'>
                        {report.description}
                      </p>
                    </div>
                    <div className='flex items-center space-x-1 ml-2'>
                      {getStatusBadge(report.status)}
                    </div>
                  </div>

                  {showCreatedBy && (
                    <div className='flex items-center space-x-2'>
                      <div className='w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center'>
                        <span className='text-xs font-medium text-blue-600'>
                          {report.user.name.charAt(0)}
                        </span>
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='text-sm font-medium truncate'>
                          {report.user.name}
                        </p>
                        <p className='text-xs text-muted-foreground truncate'>
                          {report.user.email}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className='flex items-center justify-between text-xs text-muted-foreground'>
                    <span>{formatDate(report.createdAt)}</span>
                    <span>
                      #
                      {(pagination.currentPage - 1) * pagination.itemsPerPage +
                        index +
                        1}
                    </span>
                  </div>

                  {showActions && (
                    <div className='flex items-center justify-end space-x-2 pt-2 border-t'>
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() => handleViewReport(report)}
                      >
                        <Eye className='h-4 w-4 mr-1' />
                        <span className='text-xs'>Lihat</span>
                      </Button>
                      {onEditReport && (
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => onEditReport(report)}
                        >
                          <Edit className='h-4 w-4 mr-1' />
                          <span className='text-xs'>Edit</span>
                        </Button>
                      )}
                      {onDeleteReport && (
                        <Button
                          variant='ghost'
                          size='sm'
                          className='text-destructive hover:text-destructive'
                          onClick={() => onDeleteReport(report)}
                        >
                          <Trash2 className='h-4 w-4 mr-1' />
                          <span className='text-xs'>Hapus</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop View */}
          <div className='hidden lg:block rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[50px]'>No</TableHead>
                  <TableHead>Judul Laporan</TableHead>
                  <TableHead className='max-w-[200px]'>Deskripsi</TableHead>
                  <TableHead>Status</TableHead>
                  {showCreatedBy && <TableHead>Pelapor</TableHead>}
                  <TableHead>Tanggal</TableHead>
                  {showActions && <TableHead>Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        showActions
                          ? showCreatedBy
                            ? 6
                            : 5
                          : showCreatedBy
                          ? 5
                          : 4
                      }
                      className='h-24 text-center'
                    >
                      Tidak ada data laporan.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report, index) => (
                    <TableRow key={report.id} className='hover:bg-muted/50'>
                      <TableCell className='font-medium'>
                        {(pagination.currentPage - 1) *
                          pagination.itemsPerPage +
                          index +
                          1}
                      </TableCell>
                      <TableCell className='font-medium'>
                        <div className='max-w-[250px]'>
                          <p className='font-semibold text-sm'>
                            {truncateText(report.title, 40)}
                          </p>
                          {report.images && report.images.length > 0 && (
                            <p className='text-xs text-muted-foreground mt-1'>
                              📎 {report.images.length} lampiran
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='max-w-[200px]'>
                          <p className='text-sm text-muted-foreground'>
                            {truncateText(report.description, 60)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(report.status)}</TableCell>
                      {showCreatedBy && (
                        <TableCell>
                          <div className='space-y-1'>
                            <p className='font-medium text-sm'>
                              {report.user.name}
                            </p>
                            <p className='text-xs text-muted-foreground'>
                              {report.user.email}
                            </p>
                            <Badge variant='outline' className='text-xs'>
                              {report.user.role.name}
                            </Badge>
                          </div>
                        </TableCell>
                      )}
                      <TableCell>
                        <div className='space-y-1'>
                          <p className='text-sm'>
                            {formatDate(report.createdAt)}
                          </p>
                          {report.updatedAt !== report.createdAt && (
                            <p className='text-xs text-muted-foreground'>
                              Diperbarui: {formatDate(report.updatedAt)}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      {showActions && (
                        <TableCell className='text-right'>
                          <div className='flex items-center justify-end space-x-2'>
                            <Button
                              variant='ghost'
                              size='sm'
                              onClick={() => handleViewReport(report)}
                              title='Lihat Detail'
                            >
                              <Eye className='h-4 w-4' />
                            </Button>
                            {onEditReport && (
                              <Button
                                variant='ghost'
                                size='sm'
                                onClick={() => onEditReport(report)}
                                title='Edit Laporan'
                              >
                                <Edit className='h-4 w-4' />
                              </Button>
                            )}
                            {onDeleteReport && (
                              <Button
                                variant='ghost'
                                size='sm'
                                className='text-destructive hover:text-destructive'
                                onClick={() => onDeleteReport(report)}
                                title='Hapus Laporan'
                              >
                                <Trash2 className='h-4 w-4' />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className='flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0'>
          <div className='text-sm text-muted-foreground text-center sm:text-left'>
            Menampilkan{' '}
            {(pagination.currentPage - 1) * pagination.itemsPerPage + 1} -{' '}
            {Math.min(
              pagination.currentPage * pagination.itemsPerPage,
              pagination.totalItems
            )}{' '}
            dari {pagination.totalItems} laporan
          </div>

          <Pagination className='justify-center sm:justify-end'>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => onPageChange(pagination.currentPage - 1)}
                  className={
                    pagination.currentPage === 1
                      ? 'pointer-events-none opacity-50'
                      : 'cursor-pointer'
                  }
                />
              </PaginationItem>

              {generatePageNumbers().map((page, index) => (
                <PaginationItem key={index}>
                  {page === 'ellipsis' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      onClick={() => onPageChange(page as number)}
                      isActive={pagination.currentPage === page}
                      className='cursor-pointer'
                    >
                      {page}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  onClick={() => onPageChange(pagination.currentPage + 1)}
                  className={
                    pagination.currentPage === pagination.totalPages
                      ? 'pointer-events-none opacity-50'
                      : 'cursor-pointer'
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}

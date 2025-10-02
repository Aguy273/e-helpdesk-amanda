'use client';

import { useState, useEffect } from 'react';
import { getReports } from '@/services/reports';
import { getAllUsers } from '@/services/users';
import { exportToCSV, exportToExcel } from '@/lib/exportUtils';
import { exportReportsWithDrive, getExportStatus } from '@/services/reports';

export function useReportExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [isDriveEnabled, setIsDriveEnabled] = useState(false);

  useEffect(() => {
    const checkDriveStatus = async () => {
      const status = await getExportStatus();
      if (status.success && status.data) {
        setIsDriveEnabled(status.data.googleDriveEnabled);
      }
    };
    checkDriveStatus();
  }, []);

  const exportData = async (
    format: 'csv' | 'excel',
    filters?: {
      status?: string;
      dateFrom?: string;
      dateTo?: string;
      userId?: string;
    },
    useGoogleDrive = false
  ) => {
    setIsExporting(true);
    setExportProgress(10);

    try {
      if (useGoogleDrive && isDriveEnabled) {
        setExportProgress(20);

        const driveResponse: any = await exportReportsWithDrive(filters);

        if (!driveResponse.success) {
          throw new Error(
            driveResponse.message || 'Failed to export with Google Drive'
          );
        }

        setExportProgress(60);

        const reportsWithLinks = driveResponse.data;
        const exportData = {
          reports: reportsWithLinks,
          users: [],
        };

        setExportProgress(80);

        if (format === 'csv') {
          exportToCSV(exportData);
        } else {
          exportToExcel(exportData);
        }

        setExportProgress(100);

        return {
          success: true,
          message: `Data berhasil diexport dengan Google Drive links dalam format ${format.toUpperCase()}`,
          exportedCount: reportsWithLinks.length,
          stats: driveResponse.stats,
        };
      }

      setExportProgress(30);
      const reportsResponse = await getReports(
        1,
        10000,
        filters?.status,
        filters?.userId
      );

      if (!reportsResponse.success) {
        throw new Error(reportsResponse.message || 'Failed to fetch reports');
      }

      let reports = reportsResponse.data;

      if (filters?.dateFrom || filters?.dateTo) {
        reports = reports.filter((report) => {
          const reportDate = new Date(report.createdAt);

          if (filters.dateFrom) {
            const fromDate = new Date(filters.dateFrom);
            if (reportDate < fromDate) return false;
          }

          if (filters.dateTo) {
            const toDate = new Date(filters.dateTo);
            toDate.setHours(23, 59, 59, 999);
            if (reportDate > toDate) return false;
          }

          return true;
        });
      }

      setExportProgress(60);

      const usersResponse = await getAllUsers({ limit: 10000 });
      const users = usersResponse.success ? usersResponse.data : [];

      setExportProgress(80);

      const exportDataWithoutDrive = { reports, users };

      if (format === 'csv') {
        exportToCSV(exportDataWithoutDrive);
      } else {
        exportToExcel(exportDataWithoutDrive);
      }

      setExportProgress(100);

      return {
        success: true,
        message: `Data berhasil diexport dalam format ${format.toUpperCase()}`,
        exportedCount: reports.length,
      };
    } catch (error) {
      console.error('Export error:', error);
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to export data',
        exportedCount: 0,
      };
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportProgress(0), 1000);
    }
  };

  const exportAllReports = async (
    format: 'csv' | 'excel',
    useGoogleDrive = false
  ) => {
    return exportData(format, undefined, useGoogleDrive);
  };

  const exportFilteredReports = async (
    format: 'csv' | 'excel',
    filters: {
      status?: string;
      dateFrom?: string;
      dateTo?: string;
      userId?: string;
    },
    useGoogleDrive = false
  ) => {
    return exportData(format, filters, useGoogleDrive);
  };

  return {
    exportAllReports,
    exportFilteredReports,
    isExporting,
    exportProgress,
    isDriveEnabled,
  };
}

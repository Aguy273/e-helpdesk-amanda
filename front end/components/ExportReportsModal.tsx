"use client"

import { useState, useEffect } from "react"
import { Download, FileSpreadsheet, Filter, Calendar, X, Loader2 } from "lucide-react"
import { useReportExport } from "@/hooks/useReportExport"
import { getAllUsers } from "@/services/users"
import type { User } from "@/types"

interface ExportReportsModalProps {
  isOpen: boolean
  onClose: () => void
  currentFilters?: {
    status?: string
    userId?: string
  }
}

export function ExportReportsModal({ isOpen, onClose, currentFilters }: ExportReportsModalProps) {
  const { exportFilteredReports, isExporting, exportProgress, isDriveEnabled } = useReportExport()
  const [format, setFormat] = useState<"csv" | "excel">("csv")
  const [useGoogleDrive, setUseGoogleDrive] = useState(false)
  const [filters, setFilters] = useState({
    status: currentFilters?.status || "all",
    dateFrom: "",
    dateTo: "",
    userId: currentFilters?.userId || "",
  })
  const [users, setUsers] = useState<User[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [exportMessage, setExportMessage] = useState("")
  const [exportSuccess, setExportSuccess] = useState<boolean | null>(null)

  useEffect(() => {
    if (isOpen) {
      fetchUsers()
    }
  }, [isOpen])

  const fetchUsers = async () => {
    setIsLoadingUsers(true)
    try {
      const response = await getAllUsers({ limit: 1000 })
      if (response.success) {
        setUsers(response.data)
      }
    } catch (error) {
      console.error("Error fetching users:", error)
    } finally {
      setIsLoadingUsers(false)
    }
  }

  const handleExport = async () => {
    try {
      const exportFilters = {
        ...filters,
        status: filters.status === "all" ? undefined : filters.status,
        userId: filters.userId === "" ? undefined : filters.userId,
      }

      const result = await exportFilteredReports(format, exportFilters, useGoogleDrive)

      setExportSuccess(result.success)
      let message = result.message
      if (result.success && result.stats) {
        message += ` (${result.stats.imagesUploaded} gambar berhasil diupload ke Google Drive)`
      }
      setExportMessage(message)

      if (result.success) {
        setTimeout(() => {
          onClose()
        }, 2000)
      }
    } catch (error) {
      setExportSuccess(false)
      setExportMessage("Terjadi kesalahan saat export data")
    }
  }

  const resetAndClose = () => {
    setExportMessage("")
    setExportSuccess(null)
    setFilters({
      status: "all",
      dateFrom: "",
      dateTo: "",
      userId: "",
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Export Laporan</h3>
          <button onClick={resetAndClose} disabled={isExporting} className="text-gray-400 hover:text-gray-600">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Format Export</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setFormat("csv")}
                disabled={isExporting}
                className={`p-4 border rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                  format === "csv"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-300 hover:border-gray-400"
                }`}
              >
                <FileSpreadsheet className="h-8 w-8" />
                <span className="text-sm font-medium">CSV</span>
              </button>
              <button
                onClick={() => setFormat("excel")}
                disabled={isExporting}
                className={`p-4 border rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                  format === "excel"
                    ? "border-green-500 bg-green-50 text-green-700"
                    : "border-gray-300 hover:border-gray-400"
                }`}
              >
                <FileSpreadsheet className="h-8 w-8" />
                <span className="text-sm font-medium">Excel</span>
              </button>
            </div>
          </div>

          {/* Google Drive Option */}
          {isDriveEnabled && (
            <div className="border-t pt-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="useGoogleDrive"
                  checked={useGoogleDrive}
                  onChange={(e) => setUseGoogleDrive(e.target.checked)}
                  disabled={isExporting}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="useGoogleDrive" className="text-sm font-medium text-gray-700">
                  Upload gambar ke Google Drive dan sertakan link
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2 ml-6">
                Gambar dari laporan akan diupload ke Google Drive dan link-nya akan disertakan dalam file export
              </p>
            </div>
          )}

          {/* Filters */}
          <div className="border-t pt-6">
            <div className="flex items-center space-x-2 mb-4">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filter Data</span>
            </div>

            {/* Status Filter */}
            <div className="mb-4">
              <label className="block text-sm text-gray-600 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                disabled={isExporting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Status</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">Dikerjakan</option>
                <option value="RESOLVED">Terselesaikan</option>
                <option value="CLOSED">Ditutup</option>
                <option value="REJECTED">Ditolak</option>
                <option value="ON_HOLD">Ditahan</option>
              </select>
            </div>

            {/* User Filter */}
            <div className="mb-4">
              <label className="block text-sm text-gray-600 mb-2">Pelapor</label>
              <select
                value={filters.userId}
                onChange={(e) => setFilters((prev) => ({ ...prev, userId: e.target.value }))}
                disabled={isExporting || isLoadingUsers}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Pelapor</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.role?.name || "No Role"})
                  </option>
                ))}
              </select>
              {isLoadingUsers && <p className="text-xs text-gray-500 mt-1">Memuat data pengguna...</p>}
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-600 mb-2">Dari Tanggal</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        dateFrom: e.target.value,
                      }))
                    }
                    disabled={isExporting}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-2">Sampai Tanggal</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        dateTo: e.target.value,
                      }))
                    }
                    disabled={isExporting}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {isExporting && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Export Progress</span>
                <span className="text-sm text-gray-600">{exportProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Export Message */}
          {exportMessage && (
            <div
              className={`p-4 rounded-md ${
                exportSuccess
                  ? "bg-green-50 border border-green-200 text-green-800"
                  : "bg-red-50 border border-red-200 text-red-800"
              }`}
            >
              <p className="text-sm">{exportMessage}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={resetAndClose}
            disabled={isExporting}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-6 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>{isExporting ? "Mengexport..." : `Export ${format.toUpperCase()}`}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

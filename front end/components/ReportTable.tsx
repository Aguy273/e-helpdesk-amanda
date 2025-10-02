"use client"
import { useRouter } from "next/navigation"
import { useUserStore } from "@/store/userStore"
import {
  Eye,
  Lock,
  User,
  Phone,
  Tag,
  Calendar,
  AlertTriangle,
  ChevronDown,
  MessageCircle,
  UserCheck,
} from "lucide-react"
import type { Report } from "@/types"
import { useState } from "react"
import { ReportStatusModal } from "./ReportStatusModal"
import { TransferAssignmentModal } from "./TransferAssignmentModal"

interface ReportTableProps {
  reports: Report[]
  showActions?: boolean
  onReportUpdate?: (id: string, data: Partial<Report>) => void
  basePath?: string
  showAssignedTo?: boolean
  showCreatedBy?: boolean
}

export function ReportTable({
  reports,
  showActions = true,
  onReportUpdate,
  basePath,
  showAssignedTo,
  showCreatedBy,
}: ReportTableProps) {
  const { user, getAllUsers, isReportLocked, getReportLockInfo } = useUserStore()
  const router = useRouter()
  const allUsers = getAllUsers()
  const [updatingReports, setUpdatingReports] = useState<Set<string>>(new Set())
  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const [selectedReport, setSelectedReport] = useState<Report | null>(null)
  const [pendingStatusChange, setPendingStatusChange] = useState<"ON_HOLD" | "CLOSED" | null>(null)
  const [transferModalOpen, setTransferModalOpen] = useState(false)

  const sortedReports = [...reports].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const getStatusBadge = (status: Report["status"]) => {
    const baseClasses = "inline-flex px-3 py-1 text-xs font-semibold rounded-full"
    switch (status) {
      case "RESOLVED":
        return `${baseClasses} bg-green-100 text-green-800 border border-green-200`
      case "IN_PROGRESS":
        return `${baseClasses} bg-blue-100 text-blue-800 border border-blue-200`
      case "PENDING":
        return `${baseClasses} bg-red-100 text-red-800 border border-red-200`
      case "ON_HOLD":
        return `${baseClasses} bg-orange-100 text-orange-800 border border-orange-200`
      case "CLOSED":
        return `${baseClasses} bg-gray-100 text-gray-800 border border-gray-200`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 border border-gray-200`
    }
  }

  const getStatusText = (status: Report["status"]) => {
    switch (status) {
      case "RESOLVED":
        return "Selesai"
      case "IN_PROGRESS":
        return "Dikerjakan"
      case "PENDING":
        return "Pending"
      case "ON_HOLD":
        return "Ditahan"
      case "CLOSED":
        return "Ditolak"
      default:
        return "Unknown"
    }
  }

  const getPriorityBadge = (priority?: string) => {
    if (!priority) return null
    const baseClasses = "inline-flex px-3 py-1 text-xs font-semibold rounded-full border"
    switch (priority) {
      case "high":
        return `${baseClasses} bg-red-50 text-red-700 border-red-200`
      case "medium":
        return `${baseClasses} bg-yellow-50 text-yellow-700 border-yellow-200`
      case "low":
        return `${baseClasses} bg-green-50 text-green-700 border-green-200`
      default:
        return null
    }
  }

  const getPriorityText = (priority?: string) => {
    switch (priority) {
      case "high":
        return "Tinggi"
      case "medium":
        return "Sedang"
      case "low":
        return "Rendah"
      default:
        return ""
    }
  }

  const getUserName = (userId: string) => {
    const foundUser = allUsers.find((u) => u.id === userId)
    return foundUser ? foundUser.name : "Unknown User"
  }

  const getUserPhone = (userId: string) => {
    const foundUser = allUsers.find((u) => u.id === userId)
    return foundUser?.phoneNumber || null
  }

  const getDetailPath = (reportId: string) => {
    return `/dashboard/reports/${reportId}`
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return {
        date: "Hari ini",
        time: date.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isRecent: diffInHours < 2,
      }
    } else if (diffInHours < 48) {
      return {
        date: "Kemarin",
        time: date.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isRecent: false,
      }
    } else {
      return {
        date: date.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        time: date.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isRecent: false,
      }
    }
  }

  const handleStatusChange = async (reportId: string, newStatus: Report["status"]) => {
    if (!onReportUpdate || updatingReports.has(reportId)) return

    const report = sortedReports.find((r) => r.id === reportId)
    if (!report) return

    // Check if report is locked by another user
    const isLocked = isReportLocked(reportId)
    const lockInfo = getReportLockInfo(reportId)

    if (isLocked && lockInfo && lockInfo.lockedBy !== user?.id) {
      const lockedUser = allUsers.find((u) => u.id === lockInfo.lockedBy)
      alert(`Laporan sedang dikerjakan oleh ${lockedUser?.name || "admin lain"}. Tidak dapat mengubah status.`)
      return
    }

    if (newStatus === "ON_HOLD" || newStatus === "CLOSED") {
      setSelectedReport(report)
      setPendingStatusChange(newStatus)
      setStatusModalOpen(true)
      return
    }

    // Lock the report when changing to IN_PROGRESS
    if (newStatus === "IN_PROGRESS") {
      const lockSuccess = useUserStore.getState().lockReport(reportId, user?.id || "")
      if (!lockSuccess) {
        alert("Gagal mengunci laporan. Laporan mungkin sedang dikerjakan oleh admin lain.")
        return
      }
    }

    // For other status changes, proceed normally
    setUpdatingReports((prev) => new Set(prev).add(reportId))
    try {
      await onReportUpdate(reportId, {
        status: newStatus,
        assignedTo: user?.id, // Assign to current user when changing status
      })
    } finally {
      setUpdatingReports((prev) => {
        const newSet = new Set(prev)
        newSet.delete(reportId)
        return newSet
      })
    }
  }

  const handleModalClose = () => {
    setStatusModalOpen(false)
    setSelectedReport(null)
    setPendingStatusChange(null)
  }

  const handleTransferAssignment = (report: Report) => {
    setSelectedReport(report)
    setTransferModalOpen(true)
  }

  const handleTransferSubmit = async (reportId: string, newAssigneeId: string, note: string) => {
    if (!onReportUpdate) return

    setUpdatingReports((prev) => new Set(prev).add(reportId))
    try {
      // Unlock from current user and assign to new user
      useUserStore.getState().unlockReport(reportId, user?.id || "")

      const now = new Date().toISOString()
      const transferEntry = {
        id: `transfer-${Date.now()}`,
        status: "IN_PROGRESS" as Report["status"],
        changedBy: user?.id || "",
        changedAt: now,
        note: `Transfer tugas ke admin lain: ${note}`,
      }

      await onReportUpdate(reportId, {
        assignedTo: newAssigneeId,
        lockedBy: newAssigneeId,
        lockedAt: now,
        statusHistory: [...(selectedReport?.statusHistory || []), transferEntry],
        updatedAt: now,
      })

      // Send notification to new assignee
      const newAssignee = allUsers.find((u) => u.id === newAssigneeId)
      if (newAssignee) {
        useUserStore.getState().addNotification({
          userId: newAssigneeId,
          title: "Tugas Laporan Baru",
          message: `Anda mendapat tugas laporan "${selectedReport?.title}" dari ${user?.name}`,
          type: "info",
          read: false,
          actionUrl: `/dashboard/reports/${reportId}`,
        })
      }

      setTransferModalOpen(false)
    } finally {
      setUpdatingReports((prev) => {
        const newSet = new Set(prev)
        newSet.delete(reportId)
        return newSet
      })
    }
  }

  const handlePriorityChange = async (reportId: string, newPriority: Report["priority"]) => {
    if (!onReportUpdate || updatingReports.has(reportId)) return

    setUpdatingReports((prev) => new Set(prev).add(reportId))
    try {
      await onReportUpdate(reportId, { priority: newPriority })
    } finally {
      setUpdatingReports((prev) => {
        const newSet = new Set(prev)
        newSet.delete(reportId)
        return newSet
      })
    }
  }

  const canEditReports = user?.role?.name === "ADMIN" || user?.role?.name === "MASTER"

  if (sortedReports.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Tag className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada laporan</h3>
        <p className="text-gray-500 mb-6">Belum ada laporan yang tersedia untuk ditampilkan</p>
        {user?.role?.name === "STAFF" && (
          <button
            onClick={() => router.push("/dashboard/create-report")}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
          >
            Buat Laporan Pertama
          </button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Informasi Laporan
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status & Prioritas
                </th>
                {canEditReports && (
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Admin Penanganan
                  </th>
                )}
                {user?.role?.name !== "STAFF" && (
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Pelapor
                  </th>
                )}
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Kontak
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Waktu
                </th>
                {showActions && (
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Aksi
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {sortedReports.map((report) => {
                const isLocked = isReportLocked(report.id)
                const lockInfo = getReportLockInfo(report.id)
                const lockedUser = lockInfo ? allUsers.find((u) => u.id === lockInfo.lockedBy) : null
                const dateTime = formatDateTime(report.createdAt)
                const isUpdating = updatingReports.has(report.id)
                const assignedUser = report.assignedTo ? allUsers.find((u) => u.id === report.assignedTo) : null
                const creatorPhone = report.createdBy ? getUserPhone(report.createdBy) : null

                return (
                  <tr
                    key={report.id}
                    // Staff sekarang bisa klik baris untuk melihat detail laporan mereka
                    className="hover:bg-gray-50 transition-colors duration-200 group cursor-pointer"
                    onClick={() => router.push(getDetailPath(report.id))}
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-start space-x-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                              {report.title}
                            </h3>
                            {isLocked && (
                              <div className="flex items-center space-x-1 bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full text-xs border border-yellow-200">
                                <Lock className="w-3 h-3" />
                                <span>{lockedUser?.name || "Unknown"}</span>
                              </div>
                            )}
                            {dateTime.isRecent && (
                              <div className="flex items-center space-x-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs border border-blue-200">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Baru</span>
                              </div>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-2 mb-3 leading-relaxed">
                            {report.description}
                          </p>
                          {report.problemType && (
                            <div className="flex items-center space-x-2">
                              <Tag className="w-4 h-4 text-gray-400" />
                              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md capitalize">
                                {report.problemType}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col space-y-2">
                        {canEditReports && onReportUpdate ? (
                          <div className="relative">
                            <select
                              value={report.status}
                              onChange={(e) => handleStatusChange(report.id, e.target.value as Report["status"])}
                              disabled={isUpdating}
                              className={`${getStatusBadge(
                                report.status,
                              )} cursor-pointer hover:opacity-80 transition-opacity appearance-none pr-6 ${
                                isUpdating ? "opacity-50 cursor-not-allowed" : ""
                              }`}
                            >
                              <option value="PENDING">Pending</option>
                              <option value="IN_PROGRESS">Dikerjakan</option>
                              <option value="ON_HOLD">Ditahan</option>
                              <option value="RESOLVED">Selesai</option>
                              <option value="CLOSED">Ditutup</option>
                            </select>
                            <ChevronDown className="absolute right-1 top-1/2 transform -translate-y-1/2 w-3 h-3 pointer-events-none" />
                          </div>
                        ) : (
                          <span className={getStatusBadge(report.status)}>{getStatusText(report.status)}</span>
                        )}

                        {canEditReports && onReportUpdate ? (
                          <div className="relative">
                            <select
                              value={report.priority || "medium"}
                              onChange={(e) => handlePriorityChange(report.id, e.target.value as Report["priority"])}
                              disabled={isUpdating}
                              className={`${getPriorityBadge(
                                report.priority || "medium",
                              )} cursor-pointer hover:opacity-80 transition-opacity appearance-none pr-6 ${
                                isUpdating ? "opacity-50 cursor-not-allowed" : ""
                              }`}
                            >
                              <option value="low">Rendah</option>
                              <option value="medium">Sedang</option>
                              <option value="high">Tinggi</option>
                            </select>
                            <ChevronDown className="absolute right-1 top-1/2 transform -translate-y-1/2 w-3 h-3 pointer-events-none" />
                          </div>
                        ) : (
                          report.priority && (
                            <span className={getPriorityBadge(report.priority) || ""}>
                              {getPriorityText(report.priority)}
                            </span>
                          )
                        )}
                      </div>
                    </td>
                    {canEditReports && (
                      <td className="px-6 py-5">
                        {assignedUser ? (
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="w-3 h-3 text-blue-600" />
                            </div>
                            <span className="text-sm font-medium text-gray-900">{assignedUser.name}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">Belum ditugaskan</span>
                        )}
                      </td>
                    )}
                    {user?.role?.name !== "STAFF" && (
                      <td className="px-6 py-5">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {report.user?.name || (report.createdBy ? getUserName(report.createdBy) : "Unknown")}
                            </p>
                            {report.reporterName &&
                              report.reporterName !==
                                (report.user?.name || (report.createdBy ? getUserName(report.createdBy) : "")) && (
                                <p className="text-xs text-gray-500">Pelapor: {report.reporterName}</p>
                              )}
                          </div>
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-5">
                      <div className="space-y-2">
                        {(report.phoneNumber || creatorPhone) && (
                          <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 bg-green-100 rounded-full flex items-center justify-center">
                              <Phone className="w-2 h-2 text-green-600" />
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-gray-700">
                                {report.phoneNumber || creatorPhone}
                              </span>
                              <a
                                href={`https://wa.me/${(report.phoneNumber || creatorPhone)?.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-1.5 py-0.5 bg-green-50 text-green-700 text-xs rounded-full hover:bg-green-100 transition-colors border border-green-200"
                              >
                                <MessageCircle className="w-2.5 h-2.5 mr-1" />
                                WA
                              </a>
                            </div>
                          </div>
                        )}
                        {report.reporterName && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <User className="w-4 h-4 text-gray-400" />
                            <span>{report.reporterName}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                          <Calendar className="w-4 h-4 text-gray-500" />
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${dateTime.isRecent ? "text-blue-600" : "text-gray-900"}`}>
                            {dateTime.date}
                          </p>
                          <p className="text-xs text-gray-500">{dateTime.time}</p>
                        </div>
                      </div>
                    </td>
                    {showActions && (
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => router.push(getDetailPath(report.id))}
                            className="flex items-center space-x-2 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 transition-colors duration-200 px-3 py-2 rounded-lg text-sm font-medium border border-blue-200"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Detail</span>
                          </button>

                          {/* Transfer button - only show for assigned reports by current user or master */}
                          {canEditReports && report.assignedTo === user?.id && report.status === "IN_PROGRESS" && (
                            <button
                              onClick={() => handleTransferAssignment(report)}
                              className="flex items-center space-x-2 bg-orange-50 text-orange-700 hover:bg-orange-100 hover:text-orange-800 transition-colors duration-200 px-3 py-2 rounded-lg text-sm font-medium border border-orange-200"
                              disabled={updatingReports.has(report.id)}
                            >
                              <UserCheck className="w-4 h-4" />
                              <span>Transfer</span>
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReport && pendingStatusChange && (
        <ReportStatusModal
          isOpen={statusModalOpen}
          onClose={handleModalClose}
          report={selectedReport}
          actionType={pendingStatusChange}
          onStatusChange={async (reportId, status, note) => {
            if (onReportUpdate) {
              setUpdatingReports((prev) => new Set(prev).add(reportId))
              try {
                const now = new Date().toISOString()
                const newStatusEntry = {
                  id: `status-${Date.now()}`,
                  status,
                  changedBy: user?.id || "",
                  changedAt: now,
                  note: note?.trim() || "",
                }
                await onReportUpdate(reportId, {
                  status,
                  assignedTo: user?.id,
                  statusHistory: [...(selectedReport.statusHistory || []), newStatusEntry],
                  updatedAt: now,
                })
                handleModalClose()
              } finally {
                setUpdatingReports((prev) => {
                  const newSet = new Set(prev)
                  newSet.delete(reportId)
                  return newSet
                })
              }
            }
          }}
        />
      )}

      {selectedReport && (
        <TransferAssignmentModal
          isOpen={transferModalOpen}
          onClose={() => setTransferModalOpen(false)}
          report={selectedReport}
          onTransfer={handleTransferSubmit}
        />
      )}
    </>
  )
}

"use client"

import { useEffect, useState, useCallback } from "react"
import { useUserStore } from "@/store/userStore"
import { Lock, Clock, User, ArrowRight, X, Shield } from "lucide-react"

interface ReportLockIndicatorProps {
  reportId: string
  className?: string
  showTransferOption?: boolean
}

export function ReportLockIndicator({ reportId, className = "", showTransferOption = true }: ReportLockIndicatorProps) {
  const { isReportLocked, getReportLockInfo, getAllUsers, user, unlockReport, lockReport, addNotification } =
    useUserStore()

  const [lockInfo, setLockInfo] = useState<{ lockedBy: string; lockedAt: string } | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<string>("")
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [selectedTransferUser, setSelectedTransferUser] = useState<string>("")
  const [isTransferring, setIsTransferring] = useState(false)

  const checkLockStatus = useCallback(() => {
    if (isReportLocked(reportId)) {
      const info = getReportLockInfo(reportId)
      setLockInfo(info)

      if (info) {
        const lockTime = new Date(info.lockedAt).getTime()
        const now = new Date().getTime()
        const thirtyMinutes = 30 * 60 * 1000
        const remaining = thirtyMinutes - (now - lockTime)

        if (remaining > 0) {
          const minutes = Math.floor(remaining / 60000)
          const seconds = Math.floor((remaining % 60000) / 1000)
          setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, "0")}`)
        } else {
          setTimeRemaining("0:00")
        }
      }
    } else {
      setLockInfo(null)
      setTimeRemaining("")
    }
  }, [reportId, isReportLocked, getReportLockInfo])

  useEffect(() => {
    checkLockStatus()
    const interval = setInterval(checkLockStatus, 1000)

    return () => clearInterval(interval)
  }, [checkLockStatus])

  const handleTransferLock = async () => {
    if (!user || !selectedTransferUser || isTransferring) return

    setIsTransferring(true)
    try {
      const success = unlockReport(reportId, user.id)
      if (success) {
        const lockSuccess = lockReport(reportId, selectedTransferUser)
        if (lockSuccess) {
          // Send notification to the new user
          const targetUser = getAllUsers().find((u) => u.id === selectedTransferUser)
          if (targetUser) {
            addNotification({
              userId: selectedTransferUser,
              title: "Laporan Dialihkan",
              message: `${user.name} telah mengalihkan laporan kepada Anda`,
              type: "info",
              read: false,
              actionUrl: `/${targetUser.role}/reports/${reportId}`,
            })
          }

          setShowTransferModal(false)
          setSelectedTransferUser("")
        } else {
          alert("Gagal mengalihkan laporan. Silakan coba lagi.")
        }
      } else {
        alert("Tidak dapat mengalihkan laporan. Anda tidak memiliki akses.")
      }
    } catch (error) {
      console.error("Error transferring lock:", error)
      alert("Terjadi kesalahan saat mengalihkan laporan.")
    } finally {
      setIsTransferring(false)
    }
  }

  const handleReleaseLock = () => {
    if (user) {
      const success = unlockReport(reportId, user.id)
      if (!success) {
        alert("Tidak dapat melepas kunci laporan.")
      }
    }
  }

  if (!lockInfo) return null

  const lockedUser = getAllUsers().find((u) => u.id === lockInfo.lockedBy)
  const isLockedByCurrentUser = user?.id === lockInfo.lockedBy
  const availableUsers = getAllUsers().filter(
    (u) => u.id !== user?.id && (u.role === "admin" || u.role === "master") && u.id !== lockInfo.lockedBy,
  )

  return (
    <>
      <div
        className={`flex items-center justify-between p-4 rounded-lg border-2 ${
          isLockedByCurrentUser
            ? "bg-blue-50 border-blue-300 text-blue-900"
            : "bg-amber-50 border-amber-300 text-amber-900"
        } ${className}`}
      >
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-full ${isLockedByCurrentUser ? "bg-blue-100" : "bg-amber-100"}`}>
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4" />
              <span className="font-semibold">
                {isLockedByCurrentUser ? "Anda" : lockedUser?.name || "User Tidak Dikenal"}
              </span>
              <span className="text-sm font-medium">
                {isLockedByCurrentUser ? "sedang mengedit laporan ini" : "sedang mengedit laporan ini"}
              </span>
            </div>
            {timeRemaining && (
              <div className="flex items-center space-x-1 mt-1 text-sm">
                <Clock className="w-3 h-3" />
                <span>Otomatis terbuka dalam: {timeRemaining}</span>
              </div>
            )}
            <div className="flex items-center space-x-1 mt-1 text-xs opacity-75">
              <Shield className="w-3 h-3" />
              <span>Laporan terkunci untuk mencegah konflik pengeditan</span>
            </div>
          </div>
        </div>

        {isLockedByCurrentUser && showTransferOption && (
          <div className="flex items-center space-x-2">
            {availableUsers.length > 0 && (
              <button
                onClick={() => setShowTransferModal(true)}
                disabled={isTransferring}
                className="flex items-center space-x-1 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowRight className="w-3 h-3" />
                <span>{isTransferring ? "Mengalihkan..." : "Alihkan Tugas"}</span>
              </button>
            )}
            <button
              onClick={handleReleaseLock}
              disabled={isTransferring}
              className="flex items-center space-x-1 px-4 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-3 h-3" />
              <span>Lepas Kunci</span>
            </button>
          </div>
        )}
      </div>

      {showTransferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <ArrowRight className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Alihkan Tugas Laporan</h3>
              </div>
              <button
                onClick={() => setShowTransferModal(false)}
                disabled={isTransferring}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Perhatian:</strong> Setelah dialihkan, Anda tidak akan bisa mengedit laporan ini lagi kecuali
                  penerima mengalihkannya kembali kepada Anda.
                </p>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                Pilih admin atau master yang akan mengambil alih penanganan laporan ini:
              </p>

              <div className="space-y-3 max-h-60 overflow-y-auto">
                {availableUsers.map((availableUser) => (
                  <label
                    key={availableUser.id}
                    className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="radio"
                      name="transferUser"
                      value={availableUser.id}
                      checked={selectedTransferUser === availableUser.id}
                      onChange={(e) => setSelectedTransferUser(e.target.value)}
                      disabled={isTransferring}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">
                          {availableUser.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{availableUser.name}</p>
                        <p className="text-sm text-gray-500 capitalize">{availableUser.role}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowTransferModal(false)}
                disabled={isTransferring}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button
                onClick={handleTransferLock}
                disabled={!selectedTransferUser || isTransferring}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isTransferring ? "Mengalihkan..." : "Alihkan Tugas"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

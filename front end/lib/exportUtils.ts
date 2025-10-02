import type { Report, User } from "@/types"

export interface ReportWithDriveLinks extends Report {
  imageLinks?: Array<{
    originalPath: string
    fileName: string
    driveLink: string
    directLink?: string
  }>
}

export interface ExportData {
  reports: Report[]
  users: User[]
}

export function exportToCSV(data: ExportData): void {
  const { reports, users } = data

  const userMap = new Map(users.map((user) => [user.id, user]))

  const headers = [
    "Timestamp / Waktu",
    "ID Laporan",
    "Judul Laporan",
    "Nama Pelapor",
    "Email Pelapor",
    "Role Pelapor",
    "Nomor HP/Whatsapp Pelapor",
    "Kota/Alamat",
    "Deskripsi Masalah",
    "Status",
    "Prioritas",
    "Kategori",
    "Admin yang Mengerjakan",
    "Tanggal Dibuat",
    "Terakhir Update",
    "Total Response",
    "Link Gambar",
  ]

  const statusLabel = (s: Report["status"]) =>
    s === "RESOLVED"
      ? "Selesai"
      : s === "ON_HOLD"
        ? "Ditahan"
        : s === "IN_PROGRESS"
          ? "Dikerjakan"
          : s === "CLOSED"
            ? "Ditutup"
            : "Pending"

  const priorityLabel = (p?: string) =>
    p === "high" ? "Tinggi" : p === "medium" ? "Sedang" : p === "low" ? "Rendah" : "Normal"

  const rows = reports.map((report) => {
    const creator = report.user || (report.createdBy ? userMap.get(report.createdBy) : undefined)
    const assignee = report.assignedTo ? userMap.get(report.assignedTo) : undefined

    const adminWhoWorked = assignee?.name || "Belum ditugaskan"

    const namaPelapor = creator?.name || report.reporterName || "Unknown"
    const emailPelapor = creator?.email || ""
    const rolePelapor = creator?.role?.name || ""
    const hp = (creator as any)?.phone || report.phoneNumber || ""
    const alamat = (creator as any)?.address || ""
    const status = statusLabel(report.status)
    const prioritas = priorityLabel(report.priority)
    const kategori = report.category || ""
    const detail = (report.description || "").replace(/"/g, '""')
    const ts = new Date(report.createdAt).toLocaleString("id-ID")
    const lastUpdate = new Date(report.updatedAt).toLocaleString("id-ID")
    const totalResponse = report.responses?.length || 0

    let imageLinksStr = "Tidak ada gambar"
    const reportWithLinks = report as ReportWithDriveLinks
    if (reportWithLinks.imageLinks && reportWithLinks.imageLinks.length > 0) {
      imageLinksStr = reportWithLinks.imageLinks
        .map((img, idx) => `${idx + 1}. ${img.fileName}: ${img.driveLink}`)
        .join(" | ")
    } else if (report.images && report.images.length > 0) {
      // Fallback to original paths if Drive links not available
      imageLinksStr = report.images.map((img, idx) => `${idx + 1}. ${img}`).join(" | ")
    }

    return [
      ts,
      report.id,
      `"${report.title.replace(/"/g, '""')}"`,
      `"${namaPelapor.replace(/"/g, '""')}"`,
      `"${emailPelapor.replace(/"/g, '""')}"`,
      `"${rolePelapor.replace(/"/g, '""')}"`,
      `"${hp.replace(/"/g, '""')}"`,
      `"${alamat.replace(/"/g, '""')}"`,
      `"${detail}"`,
      `"${status.replace(/"/g, '""')}"`,
      `"${prioritas.replace(/"/g, '""')}"`,
      `"${kategori.replace(/"/g, '""')}"`,
      `"${(adminWhoWorked || "").replace(/"/g, '""')}"`,
      ts,
      lastUpdate,
      totalResponse.toString(),
      `"${imageLinksStr.replace(/"/g, '""')}"`,
    ]
  })

  const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `laporan_${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function exportToExcel(data: ExportData): void {
  const { reports, users } = data

  const userMap = new Map(users.map((user) => [user.id, user]))

  const statusLabel = (s: Report["status"]) =>
    s === "RESOLVED"
      ? "Selesai"
      : s === "ON_HOLD"
        ? "Ditahan"
        : s === "IN_PROGRESS"
          ? "Dikerjakan"
          : s === "CLOSED"
            ? "Ditutup"
            : "Pending"

  const priorityLabel = (p?: string) =>
    p === "high" ? "Tinggi" : p === "medium" ? "Sedang" : p === "low" ? "Rendah" : "Normal"

  const excelData = reports.map((report) => {
    const creator = report.user || (report.createdBy ? userMap.get(report.createdBy) : undefined)
    const assignee = report.assignedTo ? userMap.get(report.assignedTo) : undefined

    const adminWhoWorked = assignee?.name || "Belum ditugaskan"
    const namaPelapor = creator?.name || report.reporterName || "Unknown"
    const emailPelapor = creator?.email || ""
    const rolePelapor = creator?.role?.name || ""
    const hp = (creator as any)?.phone || report.phoneNumber || ""
    const alamat = (creator as any)?.address || ""
    const status = statusLabel(report.status)
    const prioritas = priorityLabel(report.priority)
    const kategori = report.category || ""

    let imageLinksStr = "Tidak ada gambar"
    const reportWithLinks = report as ReportWithDriveLinks
    if (reportWithLinks.imageLinks && reportWithLinks.imageLinks.length > 0) {
      imageLinksStr = reportWithLinks.imageLinks
        .map((img, idx) => `${idx + 1}. ${img.fileName}: ${img.driveLink}`)
        .join("\n")
    } else if (report.images && report.images.length > 0) {
      // Fallback to original paths if Drive links not available
      imageLinksStr = report.images.map((img, idx) => `${idx + 1}. ${img}`).join("\n")
    }

    return {
      "Timestamp / Waktu": new Date(report.createdAt).toLocaleString("id-ID"),
      "ID Laporan": report.id,
      "Judul Laporan": report.title,
      "Nama Pelapor": namaPelapor,
      "Email Pelapor": emailPelapor,
      "Role Pelapor": rolePelapor,
      "Nomor HP/Whatsapp Pelapor": hp,
      "Kota/Alamat": alamat,
      "Deskripsi Masalah": report.description || "",
      Status: status,
      Prioritas: prioritas,
      Kategori: kategori,
      "Admin yang Mengerjakan": adminWhoWorked,
      "Tanggal Dibuat": new Date(report.createdAt).toLocaleString("id-ID"),
      "Terakhir Update": new Date(report.updatedAt).toLocaleString("id-ID"),
      "Total Response": report.responses?.length || 0,
      "Link Gambar": imageLinksStr,
    }
  })

  const headers = Object.keys(excelData[0] || {})
  const csvContent = [
    headers.join(","),
    ...excelData.map((row) =>
      headers
        .map((header) => {
          const value = row[header as keyof typeof row] ?? ""
          const str = String(value)
          return str.includes(",") || /"/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
        })
        .join(","),
    ),
  ].join("\n")

  const blob = new Blob([csvContent], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `laporan_${new Date().toISOString().split("T")[0]}.xlsx`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function getCompletedReports(reports: Report[]): Report[] {
  return reports.filter((report) => report.status === "RESOLVED")
}

export function generateExportSummary(reports: Report[]): string {
  const total = reports.length
  const byStatus = reports.reduce(
    (acc, report) => {
      acc[report.status] = (acc[report.status] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const statusLabels = {
    PENDING: "Pending",
    IN_PROGRESS: "Sedang Dikerjakan",
    RESOLVED: "Selesai",
    CLOSED: "Ditutup",
    ON_HOLD: "Ditahan",
  }

  const summary = [
    `Total Laporan: ${total}`,
    ...Object.entries(byStatus).map(
      ([status, count]) => `${statusLabels[status as keyof typeof statusLabels] || status}: ${count}`,
    ),
  ].join("\n")

  return summary
}

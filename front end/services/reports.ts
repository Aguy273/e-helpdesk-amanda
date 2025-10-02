import axios from "axios"
import type { ReportsApiResponse, ApiResponse } from "@/types"

const URL = process.env.NEXT_PUBLIC_API

export async function getReports(
  page = 1,
  limit = 10,
  status?: string,
  userId?: string,
  search?: string,
): Promise<ReportsApiResponse> {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: [],
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: limit,
        },
      }
    }

    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    })

    if (status && status !== "all") {
      params.append("status", status)
    }

    if (userId) {
      params.append("userId", userId)
    }

    if (search) {
      params.append("search", search)
    }

    const response = await axios.get(`${URL}/reports?${params}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
    return response.data
  } catch (error) {
    console.error("Error fetching reports:", error)
    return {
      success: false,
      message: "Failed to fetch reports",
      data: [],
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: limit,
      },
    }
  }
}

export async function getReportById(id: string) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const response = await axios.get(`${URL}/reports/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
    return response.data
  } catch (error) {
    return {
      success: false,
      message: "Failed to fetch report",
      data: null,
    }
  }
}

export async function editReport(
  id: string,
  data: {
    title?: string
    description?: string
    status?: string
    images?: string[]
  },
  files?: File[],
  keepExistingFiles?: boolean,
) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const formData = new FormData()

    // Append updated fields
    if (data.title) {
      formData.append("title", data.title)
    }

    if (data.description) {
      formData.append("description", data.description)
    }

    if (data.status) {
      formData.append("status", data.status)
    }

    // Handle keepExistingFiles flag
    if (keepExistingFiles !== undefined) {
      formData.append("keepExistingFiles", keepExistingFiles.toString())
    }

    // Append new files if provided (using 'reportFiles' as fieldname)
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append("reportFiles", file)
      })
    }

    const response = await axios.put(`${URL}/reports/${id}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    })
    return response.data
  } catch (error) {
    console.error("Error updating report:", error)
    return {
      success: false,
      message: "Failed to edit report",
      data: null,
    }
  }
}

export async function deleteReport(id: string) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const response = await axios.delete(`${URL}/reports/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
    return response.data
  } catch (error) {
    return {
      success: false,
      message: "Failed to delete report",
      data: null,
    }
  }
}

export async function createReport(
  data: {
    title: string
    description: string
    userId: string
  },
  files?: File[],
) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const formData = new FormData()

    // Append basic fields
    formData.append("title", data.title)
    formData.append("description", data.description)
    formData.append("userId", data.userId)

    // Append files if provided (using 'reportFiles' as fieldname)
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append("reportFiles", file)
      })
    }

    const response = await axios.post(`${URL}/reports`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    })
    return response.data
  } catch (error) {
    console.error("Error creating report:", error)
    return {
      success: false,
      message: "Failed to create report",
      data: null,
    }
  }
}

export async function updateReportStatus(id: string, status: string) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    // Use the same update endpoint, just pass status field
    const response = await axios.put(
      `${URL}/reports/${id}`,
      { status },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    )
    return response.data
  } catch (error) {
    console.error("Error updating report status:", error)
    return {
      success: false,
      message: "Failed to update report status",
      data: null,
    }
  }
}

export async function addReportResponse(
  reportId: string,
  data: {
    message: string
    adminId: string
  },
  files?: File[],
) {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const formData = new FormData()

    // Append basic fields
    formData.append("message", data.message)
    formData.append("adminId", data.adminId)

    // Append files if provided (using 'responseFiles' as fieldname)
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append("responseFiles", file)
      })
    }

    const response = await axios.post(`${URL}/reports/${reportId}/responses`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    })
    return response.data
  } catch (error) {
    console.error("Error adding report response:", error)
    return {
      success: false,
      message: "Failed to add report response",
      data: null,
    }
  }
}

// Utility function for staff to get their own reports
export async function getMyReports(userId: string, page = 1, limit = 10, status?: string): Promise<ReportsApiResponse> {
  return getReports(page, limit, status, userId)
}

// Utility function for search reports
export async function searchReports(
  query: string,
  page = 1,
  limit = 10,
  status?: string,
  userId?: string,
): Promise<ReportsApiResponse> {
  return getReports(page, limit, status, userId, query)
}

export async function exportReportsWithDrive(filters?: {
  status?: string
  dateFrom?: string
  dateTo?: string
  userId?: string
  search?: string
}): Promise<ApiResponse<any>> {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const params = new URLSearchParams()

    if (filters?.status && filters.status !== "all") {
      params.append("status", filters.status)
    }

    if (filters?.userId) {
      params.append("userId", filters.userId)
    }

    if (filters?.dateFrom) {
      params.append("dateFrom", filters.dateFrom)
    }

    if (filters?.dateTo) {
      params.append("dateTo", filters.dateTo)
    }

    if (filters?.search) {
      params.append("search", filters.search)
    }

    const response = await axios.get(`${URL}/reports/export/drive?${params}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
      stats: response.data.stats,
    }
  } catch (error) {
    console.error("Error exporting reports with Drive:", error)
    return {
      success: false,
      message: "Failed to export reports with Google Drive",
      data: null,
    }
  }
}

export async function getExportStatus(): Promise<ApiResponse<any>> {
  try {
    const token = localStorage.getItem("authToken")

    if (!token) {
      return {
        success: false,
        message: "No authentication token found",
        data: null,
      }
    }

    const response = await axios.get(`${URL}/reports/export/status`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    return response.data
  } catch (error) {
    console.error("Error checking export status:", error)
    return {
      success: false,
      message: "Failed to check export status",
      data: null,
    }
  }
}

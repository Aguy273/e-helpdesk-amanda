const prisma = require("../../database/db")
const { getFileUrls, deleteFiles } = require("../../utils/fileUpload")

module.exports = {
  // Get all reports
  getAll: async (req, res) => {
    try {
      const { status, search, userId, page = 1, limit = 10 } = req.query

      // Convert to integers
      const pageNum = Number.parseInt(page)
      const limitNum = Number.parseInt(limit)

      const whereClause = {
        deletedAt: null,
      }

      // Filter by status if provided
      if (status) {
        whereClause.status = status
      }

      // Filter by userId if provided (for staff to see their own reports)
      if (userId) {
        whereClause.userId = userId
      }

      // Search in title and description if search query provided
      if (search) {
        whereClause.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ]
      }

      // Get total count for pagination metadata
      const totalCount = await prisma.report.count({
        where: whereClause,
      })

      // Calculate pagination values
      const totalPages = Math.ceil(totalCount / limitNum)
      const skip = (pageNum - 1) * limitNum

      // Fetch paginated data
      const reports = await prisma.report.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          responses: {
            where: { deletedAt: null },
            include: {
              admin: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        take: limitNum,
        skip: skip,
        orderBy: { createdAt: "desc" },
      })

      console.log("fetch reports:", reports)

      return res.json({
        success: true,
        message: "Reports retrieved successfully",
        data: reports,
        pagination: {
          currentPage: pageNum,
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: limitNum,
        },
      })
    } catch (error) {
      console.error("Error fetching reports:", error)
      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },

  // Get report by ID
  getById: async (req, res) => {
    try {
      const { id } = req.params
      const currentUserId = req.user?.id
      const currentUserRole = req.user?.role?.name

      const report = await prisma.report.findFirst({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          responses: {
            where: { deletedAt: null },
            include: {
              admin: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      })

      if (!report) {
        return res.status(404).json({
          success: false,
          message: "Report not found",
        })
      }

      // Admin dan Master bisa akses semua laporan
      if (currentUserRole === "STAFF" && report.userId !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: "You can only access your own reports",
        })
      }

      return res.json({
        success: true,
        message: "Report retrieved successfully",
        data: report,
      })
    } catch (error) {
      console.error("Error fetching report:", error)
      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },

  // Create new report
  create: async (req, res) => {
    try {
      const { title, description, userId, images } = req.body

      // Validate required fields
      if (!title || !description || !userId) {
        return res.status(400).json({
          success: false,
          message: "Title, description, and userId are required",
        })
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
      })

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        })
      }

      // Handle file uploads
      let fileUrls = []
      if (req.files && req.files.length > 0) {
        fileUrls = getFileUrls(req.files, `${req.protocol}://${req.get("host")}`)
      }

      // Use uploaded files or existing images from body
      const finalImages = fileUrls.length > 0 ? fileUrls : images || []

      const newReport = await prisma.report.create({
        data: {
          title,
          description,
          status: "PENDING",
          userId,
          images: finalImages,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      })

      return res.status(201).json({
        success: true,
        message: "Report created successfully",
        data: newReport,
      })
    } catch (error) {
      console.error("Error creating report:", error)

      // Delete uploaded files if report creation fails
      if (req.files && req.files.length > 0) {
        const fileUrls = getFileUrls(req.files)
        deleteFiles(fileUrls)
      }

      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },

  // Update report (status, etc.)
  update: async (req, res) => {
    try {
      const { id } = req.params
      const { title, description, status, images, keepExistingFiles } = req.body

      console.log("Update report data:", req.body)
      console.log("Update report files:", req.files?.length || 0)

      // Check if report exists
      const existingReport = await prisma.report.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      })

      if (!existingReport) {
        return res.status(404).json({
          success: false,
          message: "Report not found",
        })
      }

      // Validate status if provided
      const validStatuses = ["PENDING", "IN_PROGRESS", "RESOLVED", "CLOSED", "ON_HOLD"]
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status. Valid statuses: PENDING, IN_PROGRESS, RESOLVED, CLOSED, ON_HOLD",
        })
      }

      const updateData = {}
      if (title) updateData.title = title
      if (description) updateData.description = description
      if (status) updateData.status = status

      // Handle file uploads
      let newFileUrls = []
      if (req.files && req.files.length > 0) {
        newFileUrls = getFileUrls(req.files, `${req.protocol}://${req.get("host")}`)
      }

      // Determine final images array
      let finalImages = []
      if (keepExistingFiles === "true" && existingReport.images) {
        // Keep existing images and add new ones
        finalImages = [...existingReport.images, ...newFileUrls]
      } else if (newFileUrls.length > 0) {
        // Replace all images with new ones
        if (existingReport.images && existingReport.images.length > 0) {
          deleteFiles(existingReport.images)
        }
        finalImages = newFileUrls
      } else if (images && Array.isArray(images)) {
        // Use images from body (for direct URL updates)
        finalImages = images
      } else if (keepExistingFiles !== "true") {
        // Remove all images if keepExistingFiles is not true and no new files
        if (existingReport.images && existingReport.images.length > 0) {
          deleteFiles(existingReport.images)
        }
        finalImages = []
      } else {
        // Keep existing images only
        finalImages = existingReport.images || []
      }

      updateData.images = finalImages

      const updatedReport = await prisma.report.update({
        where: { id },
        data: updateData,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          responses: {
            where: { deletedAt: null },
            include: {
              admin: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      })

      return res.json({
        success: true,
        message: "Report updated successfully",
        data: updatedReport,
      })
    } catch (error) {
      console.error("Error updating report:", error)

      // Delete uploaded files if update fails
      if (req.files && req.files.length > 0) {
        const fileUrls = getFileUrls(req.files)
        deleteFiles(fileUrls)
      }

      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },

  // Add response to report
  addResponse: async (req, res) => {
    try {
      const { id } = req.params
      const { message, adminId, images } = req.body

      if (!message || !adminId) {
        return res.status(400).json({
          success: false,
          message: "Message and adminId are required",
        })
      }

      // Check if report exists
      const existingReport = await prisma.report.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      })

      if (!existingReport) {
        return res.status(404).json({
          success: false,
          message: "Report not found",
        })
      }

      // Check if admin exists
      const admin = await prisma.user.findFirst({
        where: {
          id: adminId,
          role: {
            name: { in: ["ADMIN", "MASTER"] },
          },
        },
      })

      if (!admin) {
        return res.status(404).json({
          success: false,
          message: "Admin not found or insufficient permissions",
        })
      }

      // Handle file uploads
      let fileUrls = []
      if (req.files && req.files.length > 0) {
        fileUrls = getFileUrls(req.files, `${req.protocol}://${req.get("host")}`)
      }

      // Use uploaded files or existing images from body
      const finalImages = fileUrls.length > 0 ? fileUrls : images || []

      const response = await prisma.reportResponse.create({
        data: {
          message,
          reportId: id,
          adminId,
          images: finalImages,
        },
        include: {
          admin: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      })

      // Update report status to IN_PROGRESS if it's still PENDING
      if (existingReport.status === "PENDING") {
        await prisma.report.update({
          where: { id },
          data: { status: "IN_PROGRESS" },
        })
      }

      return res.status(201).json({
        success: true,
        message: "Response added successfully",
        data: response,
      })
    } catch (error) {
      console.error("Error adding response:", error)

      // Delete uploaded files if response creation fails
      if (req.files && req.files.length > 0) {
        const fileUrls = getFileUrls(req.files)
        deleteFiles(fileUrls)
      }

      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },

  // Soft delete report
  destroy: async (req, res) => {
    try {
      const { id } = req.params

      // Check if report exists and get all related responses
      const existingReport = await prisma.report.findFirst({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          responses: {
            where: { deletedAt: null },
          },
        },
      })

      if (!existingReport) {
        return res.status(404).json({
          success: false,
          message: "Report not found",
        })
      }

      // Delete associated files from report
      if (existingReport.images && existingReport.images.length > 0) {
        deleteFiles(existingReport.images)
      }

      // Delete associated files from responses
      if (existingReport.responses && existingReport.responses.length > 0) {
        existingReport.responses.forEach((response) => {
          if (response.images && response.images.length > 0) {
            deleteFiles(response.images)
          }
        })

        // Soft delete all responses
        await prisma.reportResponse.updateMany({
          where: {
            reportId: id,
            deletedAt: null,
          },
          data: { deletedAt: new Date() },
        })
      }

      // Soft delete the report
      await prisma.report.update({
        where: { id },
        data: { deletedAt: new Date() },
      })

      return res.json({
        success: true,
        message: "Report and associated files deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting report:", error)
      return res.status(500).json({
        success: false,
        error: "Internal server error",
      })
    }
  },
}

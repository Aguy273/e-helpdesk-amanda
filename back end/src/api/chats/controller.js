const prisma = require("../../database/db")

/**
 * Get all chats (Admin/Master only)
 * Returns all chat conversations grouped by user in format expected by frontend
 * Perbaikan: Admin sekarang bisa melihat SEMUA chat dari staff, tidak hanya yang mereka balas
 */
const getAllChats = async (req, res) => {
  try {
    const { search } = req.query
    const userId = req.user?.id
    const userRole = req.user?.role?.name

    if (!userId || !userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    let chatsToReturn = []

    if (userRole === "MASTER") {
      const whereClause = {
        deletedAt: null,
      }

      if (search) {
        whereClause.OR = [
          { message: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
        ]
      }

      const chats = await prisma.chat.findMany({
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
                  role: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      })

      // Group chats by user
      const groupedChats = {}
      chats.forEach((chat) => {
        const chatUserId = chat.user.id
        if (!groupedChats[chatUserId]) {
          groupedChats[chatUserId] = {
            user: chat.user,
            messages: [],
          }
        }

        // Add user message
        groupedChats[chatUserId].messages.push({
          id: chat.id,
          message: chat.message,
          isFromUser: true,
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt,
        })

        // Add admin responses
        chat.responses.forEach((response) => {
          groupedChats[chatUserId].messages.push({
            id: response.id,
            message: response.message,
            isFromUser: false,
            admin: response.admin,
            createdAt: response.createdAt,
            updatedAt: response.updatedAt,
          })
        })
      })

      // Sort messages in each conversation by date
      Object.keys(groupedChats).forEach((chatUserId) => {
        groupedChats[chatUserId].messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      })

      chatsToReturn = Object.values(groupedChats)
    } else if (userRole === "ADMIN") {
      // Ini memungkinkan admin manapun untuk membalas chat staff
      const whereClause = {
        deletedAt: null,
        user: {
          role: {
            name: "STAFF", // Hanya tampilkan chat dari STAFF
          },
        },
      }

      if (search) {
        whereClause.OR = [
          { message: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
        ]
      }

      const chats = await prisma.chat.findMany({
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
                  role: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      })

      // Group chats by user
      const groupedChats = {}
      chats.forEach((chat) => {
        const chatUserId = chat.user.id
        if (!groupedChats[chatUserId]) {
          groupedChats[chatUserId] = {
            user: chat.user,
            messages: [],
          }
        }

        // Add user message
        groupedChats[chatUserId].messages.push({
          id: chat.id,
          message: chat.message,
          isFromUser: true,
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt,
        })

        // Ini memungkinkan admin melihat response dari admin lain
        chat.responses.forEach((response) => {
          groupedChats[chatUserId].messages.push({
            id: response.id,
            message: response.message,
            isFromUser: false,
            admin: response.admin,
            createdAt: response.createdAt,
            updatedAt: response.updatedAt,
          })
        })
      })

      // Sort messages in each conversation by date
      Object.keys(groupedChats).forEach((chatUserId) => {
        groupedChats[chatUserId].messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      })

      chatsToReturn = Object.values(groupedChats)
    } else {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      })
    }

    return res.json({
      success: true,
      message: "Chats retrieved successfully",
      data: chatsToReturn,
    })
  } catch (error) {
    console.error("Error fetching chats:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Get user's own conversations (All authenticated users)
 * Returns chats created by the authenticated user in format expected by frontend
 */
const getMyConversations = async (req, res) => {
  try {
    const userId = req.user.id
    const userRole = req.user?.role?.name

    if (!userId || !userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    if (userRole === "STAFF") {
      // Staff only sees their own conversation
      const userChats = await prisma.chat.findMany({
        where: {
          userId: userId,
          deletedAt: null,
        },
        include: {
          responses: {
            where: { deletedAt: null },
            include: {
              admin: {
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
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      })

      const allMessages = []

      userChats.forEach((chat) => {
        // Add user message
        allMessages.push({
          id: chat.id,
          message: chat.message,
          isFromUser: true,
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt,
        })

        // Add admin responses
        chat.responses.forEach((response) => {
          allMessages.push({
            id: response.id,
            message: response.message,
            isFromUser: false,
            admin: response.admin,
            createdAt: response.createdAt,
            updatedAt: response.updatedAt,
          })
        })
      })

      allMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

      return res.json({
        success: true,
        message: "My conversations retrieved successfully",
        data: {
          messages: allMessages,
        },
      })
    } else {
      // For admin/master, redirect to getAllChats
      return getAllChats(req, res)
    }
  } catch (error) {
    console.error("Error fetching my conversations:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Get conversation with a specific user (Admin/Master only)
 * Returns all chat messages for a specific user in format expected by frontend
 * Perbaikan: Admin sekarang bisa melihat semua response dari admin lain juga
 */
const getUserConversation = async (req, res) => {
  try {
    const { userId } = req.params
    const currentUserId = req.user?.id
    const currentUserRole = req.user?.role?.name

    if (!currentUserId || !currentUserRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    // Authorization check
    if (currentUserRole === "STAFF" && userId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: "Staff can only access their own conversations",
      })
    }

    if (currentUserRole === "ADMIN") {
      // Cek apakah target user adalah STAFF
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
        },
      })

      if (!targetUser || targetUser.role.name !== "STAFF") {
        return res.status(403).json({
          success: false,
          message: "Admin can only access STAFF conversations",
        })
      }
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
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
    })

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    // Get user messages
    const userChats = await prisma.chat.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
    })

    // Ini memungkinkan admin melihat response dari admin lain
    const adminResponses = await prisma.chatResponse.findMany({
      where: {
        deletedAt: null,
        chat: { userId },
      },
      include: {
        admin: {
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
      orderBy: { createdAt: "asc" },
    })

    // Combine and sort all messages
    const allMessages = []

    userChats.forEach((chat) => {
      allMessages.push({
        id: chat.id,
        message: chat.message,
        isFromUser: true,
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
      })
    })

    adminResponses.forEach((response) => {
      allMessages.push({
        id: response.id,
        message: response.message,
        isFromUser: false,
        admin: response.admin,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
      })
    })

    allMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    return res.json({
      success: true,
      message: "Conversation retrieved successfully",
      data: {
        user,
        messages: allMessages,
      },
    })
  } catch (error) {
    console.error("Error fetching conversation:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Send a new chat message (Staff only)
 * Creates a new chat message from staff to admin/master
 */
const sendMessage = async (req, res) => {
  try {
    const { message } = req.body
    const userId = req.user.id
    const userRole = req.user?.role?.name

    if (!userId || !message) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      })
    }

    // Only staff can send initial messages
    if (userRole !== "STAFF") {
      return res.status(403).json({
        success: false,
        message: "Only staff members can send messages",
      })
    }

    // Check if user exists and is staff
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        role: {
          name: "STAFF",
        },
        deletedAt: null,
      },
    })

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Staff user not found",
      })
    }

    const newChat = await prisma.chat.create({
      data: {
        userId,
        message,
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
      message: "Message sent successfully",
      data: newChat,
    })
  } catch (error) {
    console.error("Error sending message:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Send response to a chat (Admin/Master only)
 * Adds a response to an existing chat conversation
 * Admin manapun sekarang bisa membalas chat staff, tidak harus admin yang sama
 */
const sendResponse = async (req, res) => {
  try {
    const { chatId, message } = req.body
    const adminId = req.user.id
    const adminRole = req.user?.role?.name

    if (!chatId || !adminId || !message) {
      return res.status(400).json({
        success: false,
        message: "ChatId and message are required",
      })
    }

    // Only admin and master can send responses
    if (!["ADMIN", "MASTER"].includes(adminRole)) {
      return res.status(403).json({
        success: false,
        message: "Only admin or master can send responses",
      })
    }

    // Check if chat exists
    const chat = await prisma.chat.findFirst({
      where: {
        id: chatId,
        deletedAt: null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      })
    }

    // Check if admin exists
    const admin = await prisma.user.findFirst({
      where: {
        id: adminId,
        role: {
          name: { in: ["ADMIN", "MASTER"] },
        },
        deletedAt: null,
      },
    })

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found or insufficient permissions",
      })
    }

    const response = await prisma.chatResponse.create({
      data: {
        message,
        chatId,
        adminId,
      },
      include: {
        admin: {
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
        chat: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    })

    return res.status(201).json({
      success: true,
      message: "Response sent successfully",
      data: response,
    })
  } catch (error) {
    console.error("Error sending response:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Get chat statistics (Master only)
 * Returns statistics in format expected by frontend
 */
const getChatStats = async (req, res) => {
  try {
    const userId = req.user?.id
    const userRole = req.user?.role?.name

    if (!userId || !userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    // Only master can access full chat statistics
    if (userRole !== "MASTER") {
      return res.status(403).json({
        success: false,
        message: "Only master can access chat statistics",
      })
    }

    const totalChats = await prisma.chat.count({
      where: { deletedAt: null },
    })

    const totalResponses = await prisma.chatResponse.count({
      where: { deletedAt: null },
    })

    const activeUsers = await prisma.chat.groupBy({
      by: ["userId"],
      where: {
        deletedAt: null,
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
        },
      },
    })

    const recentChats = await prisma.chat.findMany({
      where: { deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    })

    return res.json({
      success: true,
      message: "Chat statistics retrieved successfully",
      data: {
        totalChats,
        totalResponses,
        activeUsersThisWeek: activeUsers.length,
        recentChats,
      },
    })
  } catch (error) {
    console.error("Error fetching chat stats:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Delete a chat message (Admin/Master only)
 * Soft delete with proper authorization
 */
const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params
    const { type } = req.query // 'chat' or 'response'
    const userId = req.user?.id
    const userRole = req.user?.role?.name

    if (!userId || !userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    if (type === "response") {
      const response = await prisma.chatResponse.findFirst({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          admin: {
            select: {
              id: true,
            },
          },
        },
      })

      if (!response) {
        return res.status(404).json({
          success: false,
          message: "Response not found",
        })
      }

      // Only the admin who sent the response or master can delete it
      if (response.admin.id !== userId && userRole !== "MASTER") {
        return res.status(403).json({
          success: false,
          message: "You can only delete your own responses",
        })
      }

      await prisma.chatResponse.update({
        where: { id },
        data: { deletedAt: new Date() },
      })
    } else {
      const chat = await prisma.chat.findFirst({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          user: {
            select: {
              id: true,
            },
          },
        },
      })

      if (!chat) {
        return res.status(404).json({
          success: false,
          message: "Chat not found",
        })
      }

      // Only the user who sent the message or master can delete it
      if (chat.user.id !== userId && userRole !== "MASTER") {
        return res.status(403).json({
          success: false,
          message: "You can only delete your own messages",
        })
      }

      await prisma.chat.update({
        where: { id },
        data: { deletedAt: new Date() },
      })
    }

    return res.json({
      success: true,
      message: "Message deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting message:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Mark chat as read (Update last read timestamp)
 * Helper endpoint for frontend to track read status
 */
const markAsRead = async (req, res) => {
  try {
    const { chatId } = req.params
    const userId = req.user.id

    // Verify chat exists and user has access
    const chat = await prisma.chat.findFirst({
      where: {
        id: chatId,
        deletedAt: null,
      },
      include: {
        user: { select: { id: true } },
      },
    })

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      })
    }

    // Authorization check
    const userRole = req.user?.role?.name
    if (userRole === "STAFF" && chat.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: "You can only mark your own chats as read",
      })
    }

    // For simplicity, we'll just return success
    // In a real app, you might want to store read timestamps in a separate table
    return res.json({
      success: true,
      message: "Chat marked as read",
      data: {
        chatId,
        readAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("Error marking chat as read:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

/**
 * Get unread messages count for current user
 * Helper endpoint to show notification badges
 */
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id
    const userRole = req.user?.role?.name

    if (!userId || !userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    let unreadCount = 0

    if (userRole === "STAFF") {
      // Count admin responses to staff's messages
      const responses = await prisma.chatResponse.findMany({
        where: {
          deletedAt: null,
          chat: {
            userId: userId,
            deletedAt: null,
          },
        },
        select: {
          id: true,
          createdAt: true,
          chat: { select: { userId: true } },
        },
      })

      // In a real app, you'd compare with last read timestamp
      // For now, we'll just return the count of responses in last 24 hours
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
      unreadCount = responses.filter((r) => new Date(r.createdAt) > yesterday).length
    } else if (["ADMIN", "MASTER"].includes(userRole)) {
      // Count new staff messages that need response
      const newMessages = await prisma.chat.findMany({
        where: {
          deletedAt: null,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
          responses:
            userRole === "ADMIN"
              ? {
                  none: {
                    adminId: userId,
                    deletedAt: null,
                  },
                }
              : undefined, // Master sees all, Admin only sees unanswered by them
        },
      })

      unreadCount = newMessages.length
    }

    return res.json({
      success: true,
      data: {
        unreadCount,
      },
    })
  } catch (error) {
    console.error("Error getting unread count:", error)
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    })
  }
}

module.exports = {
  getAllChats,
  getUserConversation,
  sendMessage,
  sendResponse,
  getChatStats,
  deleteMessage,
  getMyConversations,
  markAsRead,
  getUnreadCount,
}

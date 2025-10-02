# router.js

const router = require('express').Router();
const rateLimit = require('express-rate-limit');

const {
getAllBroadcasts,
getBroadcastById,
createBroadcast,
updateBroadcast,
deleteBroadcast,
getBroadcastStats,
getBroadcastsByUser,
} = require('./controller');

// Import middleware functions
const { authenticateToken } = require('../../utils/authMiddleware');
const { upload } = require('../../utils/fileUpload');

// Rate limiting untuk prevent spam
const broadcastLimit = rateLimit({
windowMs: 5 _ 60 _ 1000, // 5 menit
max: 10, // 10 broadcast per 5 menit
message: { success: false, message: 'Too many broadcasts created' },
});

// Validation middleware
const validateBroadcastMessage = (req, res, next) => {
const { message } = req.body;

if (!message || typeof message !== 'string') {
return res.status(400).json({
success: false,
message: 'Message is required and must be a string',
});
}

if (message.trim().length === 0) {
return res.status(400).json({
success: false,
message: 'Message cannot be empty',
});
}

if (message.length > 2000) {
return res.status(400).json({
success: false,
message: 'Message cannot exceed 2000 characters',
});
}

next();
};

// Authorization middleware
const authorize = (roles) => {
return (req, res, next) => {
const userRole = req.user?.role?.name;

    if (!userRole) {
      return res.status(401).json({
        success: false,
        message: 'User role not found',
      });
    }

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}`,
      });
    }

    next();

};
};

// Broadcast routes

// GET /broadcasts - Get all broadcasts (All authenticated users)
router.get('/broadcasts', authenticateToken, getAllBroadcasts);

// GET /broadcasts/stats - Get broadcast statistics (Master only)
router.get(
'/broadcasts/stats',
authenticateToken,
authorize(['MASTER']),
getBroadcastStats
);

// GET /broadcasts/user/:userId - Get broadcasts by specific user
router.get('/broadcasts/user/:userId', authenticateToken, getBroadcastsByUser);

// GET /broadcasts/:id - Get broadcast by ID (All authenticated users)
router.get('/broadcasts/:id', authenticateToken, getBroadcastById);

// POST /broadcasts - Create new broadcast (Admin/Master only)
router.post(
'/broadcasts',
authenticateToken,
authorize(['ADMIN', 'MASTER']),
broadcastLimit,
upload.array('files', 10), // Allow up to 10 files
validateBroadcastMessage,
createBroadcast
);

// PUT /broadcasts/:id - Update broadcast (Admin/Master only, own broadcasts or Master can edit any)
router.put(
'/broadcasts/:id',
authenticateToken,
authorize(['ADMIN', 'MASTER']),
upload.array('files', 10), // Allow up to 10 files
validateBroadcastMessage,
updateBroadcast
);

// DELETE /broadcasts/:id - Delete broadcast (Admin/Master only, own broadcasts or Master can delete any)
router.delete(
'/broadcasts/:id',
authenticateToken,
authorize(['ADMIN', 'MASTER']),
deleteBroadcast
);

module.exports = router;

# controller

const prisma = require('../../database/db');
const { getFileUrls, deleteFiles } = require('../../utils/fileUpload');

/\*\*

- Get all broadcasts (All authenticated users)
- Returns all broadcast messages ordered by creation date
  \*/
  const getAllBroadcasts = async (req, res) => {
  try {
  const { page = 1, limit = 20, search } = req.query;
  const userId = req.user?.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Convert to integers
      const pageNum = Number.parseInt(page);
      const limitNum = Number.parseInt(limit);

      const whereClause = {
        deletedAt: null,
      };

      // Search in message if search query provided
      if (search) {
        whereClause.OR = [
          { message: { contains: search, mode: 'insensitive' } },
          { user: { name: { contains: search, mode: 'insensitive' } } },
        ];
      }

      // Get total count for pagination metadata
      const totalCount = await prisma.broadcast.count({
        where: whereClause,
      });

      // Calculate pagination values
      const totalPages = Math.ceil(totalCount / limitNum);
      const skip = (pageNum - 1) * limitNum;

      // Fetch paginated data
      const broadcasts = await prisma.broadcast.findMany({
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
        },
        take: limitNum,
        skip: skip,
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        success: true,
        message: 'Broadcasts retrieved successfully',
        data: broadcasts,
        pagination: {
          currentPage: pageNum,
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: limitNum,
        },
      });

  } catch (error) {
  console.error('Error fetching broadcasts:', error);
  return res.status(500).json({
  success: false,
  message: 'Internal server error',
  error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
  }
  };

/\*\*

- Get broadcast by ID (All authenticated users)
- Returns specific broadcast message with full details
  \*/
  const getBroadcastById = async (req, res) => {
  try {
  const { id } = req.params;
  const userId = req.user?.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      const broadcast = await prisma.broadcast.findFirst({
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
        },
      });

      if (!broadcast) {
        return res.status(404).json({
          success: false,
          message: 'Broadcast not found',
        });
      }

      return res.json({
        success: true,
        message: 'Broadcast retrieved successfully',
        data: broadcast,
      });

  } catch (error) {
  console.error('Error fetching broadcast:', error);
  return res.status(500).json({
  success: false,
  message: 'Internal server error',
  error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
  }
  };

/\*\*

- Create new broadcast (Admin/Master only)
- Creates a new broadcast message that all users can see
  \*/
  const createBroadcast = async (req, res) => {
  try {
  const { message, files } = req.body;
  const userId = req.user.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Only admin and master can create broadcasts
      if (!['ADMIN', 'MASTER'].includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Only admin or master can create broadcasts',
        });
      }

      // Validate required fields
      if (!message) {
        return res.status(400).json({
          success: false,
          message: 'Message is required',
        });
      }

      // Check if user exists and has proper role
      const user = await prisma.user.findFirst({
        where: {
          id: userId,
          role: {
            name: { in: ['ADMIN', 'MASTER'] },
          },
          deletedAt: null,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found or insufficient permissions',
        });
      }

      // Handle file uploads
      let fileUrls = [];
      if (req.files && req.files.length > 0) {
        fileUrls = getFileUrls(req.files, `${req.protocol}://${req.get('host')}`);
      }

      // Use uploaded files or existing files from body
      const finalFiles = fileUrls.length > 0 ? fileUrls : files || [];

      const newBroadcast = await prisma.broadcast.create({
        data: {
          message,
          userId,
          files: finalFiles,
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
      });

      return res.status(201).json({
        success: true,
        message: 'Broadcast created successfully',
        data: newBroadcast,
      });

  } catch (error) {
  console.error('Error creating broadcast:', error);

      // Delete uploaded files if broadcast creation fails
      if (req.files && req.files.length > 0) {
        const fileUrls = getFileUrls(req.files);
        deleteFiles(fileUrls);
      }

      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });

  }
  };

/\*\*

- Update broadcast (Admin/Master only - only own broadcasts or Master can edit any)
- Updates broadcast message and files
  \*/
  const updateBroadcast = async (req, res) => {
  try {
  const { id } = req.params;
  const { message, files, keepExistingFiles } = req.body;
  const userId = req.user?.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Only admin and master can update broadcasts
      if (!['ADMIN', 'MASTER'].includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Only admin or master can update broadcasts',
        });
      }

      // Check if broadcast exists
      const existingBroadcast = await prisma.broadcast.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!existingBroadcast) {
        return res.status(404).json({
          success: false,
          message: 'Broadcast not found',
        });
      }

      // Authorization check: only the creator or master can update
      if (existingBroadcast.userId !== userId && userRole !== 'MASTER') {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own broadcasts',
        });
      }

      const updateData = {};
      if (message) updateData.message = message;

      // Handle file uploads
      let newFileUrls = [];
      if (req.files && req.files.length > 0) {
        newFileUrls = getFileUrls(
          req.files,
          `${req.protocol}://${req.get('host')}`
        );
      }

      // Determine final files array
      let finalFiles = [];
      if (keepExistingFiles === 'true' && existingBroadcast.files) {
        // Keep existing files and add new ones
        finalFiles = [...existingBroadcast.files, ...newFileUrls];
      } else if (newFileUrls.length > 0) {
        // Replace all files with new ones
        if (existingBroadcast.files && existingBroadcast.files.length > 0) {
          deleteFiles(existingBroadcast.files);
        }
        finalFiles = newFileUrls;
      } else if (files && Array.isArray(files)) {
        // Use files from body (for direct URL updates)
        finalFiles = files;
      } else if (keepExistingFiles !== 'true') {
        // Remove all files if keepExistingFiles is not true and no new files
        if (existingBroadcast.files && existingBroadcast.files.length > 0) {
          deleteFiles(existingBroadcast.files);
        }
        finalFiles = [];
      } else {
        // Keep existing files only
        finalFiles = existingBroadcast.files || [];
      }

      updateData.files = finalFiles;

      const updatedBroadcast = await prisma.broadcast.update({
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
        },
      });

      return res.json({
        success: true,
        message: 'Broadcast updated successfully',
        data: updatedBroadcast,
      });

  } catch (error) {
  console.error('Error updating broadcast:', error);

      // Delete uploaded files if update fails
      if (req.files && req.files.length > 0) {
        const fileUrls = getFileUrls(req.files);
        deleteFiles(fileUrls);
      }

      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });

  }
  };

/\*\*

- Delete broadcast (Admin/Master only - only own broadcasts or Master can delete any)
- Soft delete broadcast and cleanup associated files
  \*/
  const deleteBroadcast = async (req, res) => {
  try {
  const { id } = req.params;
  const userId = req.user?.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Only admin and master can delete broadcasts
      if (!['ADMIN', 'MASTER'].includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Only admin or master can delete broadcasts',
        });
      }

      // Check if broadcast exists
      const existingBroadcast = await prisma.broadcast.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!existingBroadcast) {
        return res.status(404).json({
          success: false,
          message: 'Broadcast not found',
        });
      }

      // Authorization check: only the creator or master can delete
      if (existingBroadcast.userId !== userId && userRole !== 'MASTER') {
        return res.status(403).json({
          success: false,
          message: 'You can only delete your own broadcasts',
        });
      }

      // Delete associated files
      if (existingBroadcast.files && existingBroadcast.files.length > 0) {
        deleteFiles(existingBroadcast.files);
      }

      // Soft delete the broadcast
      await prisma.broadcast.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      return res.json({
        success: true,
        message: 'Broadcast deleted successfully',
      });

  } catch (error) {
  console.error('Error deleting broadcast:', error);
  return res.status(500).json({
  success: false,
  message: 'Internal server error',
  error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
  }
  };

/\*\*

- Get broadcast statistics (Master only)
- Returns statistics about broadcast usage
  \*/
  const getBroadcastStats = async (req, res) => {
  try {
  const userId = req.user?.id;
  const userRole = req.user?.role?.name;

      if (!userId || !userRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Only master can access full broadcast statistics
      if (userRole !== 'MASTER') {
        return res.status(403).json({
          success: false,
          message: 'Only master can access broadcast statistics',
        });
      }

      const totalBroadcasts = await prisma.broadcast.count({
        where: { deletedAt: null },
      });

      const broadcastsToday = await prisma.broadcast.count({
        where: {
          deletedAt: null,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      });

      const broadcastsThisWeek = await prisma.broadcast.count({
        where: {
          deletedAt: null,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      });

      const authorStats = await prisma.broadcast.groupBy({
        by: ['userId'],
        where: { deletedAt: null },
        _count: {
          id: true,
        },
      });

      const recentBroadcasts = await prisma.broadcast.findMany({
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
        orderBy: { createdAt: 'desc' },
        take: 5,
      });

      return res.json({
        success: true,
        message: 'Broadcast statistics retrieved successfully',
        data: {
          totalBroadcasts,
          broadcastsToday,
          broadcastsThisWeek,
          totalAuthors: authorStats.length,
          recentBroadcasts,
          authorStats,
        },
      });

  } catch (error) {
  console.error('Error fetching broadcast stats:', error);
  return res.status(500).json({
  success: false,
  message: 'Internal server error',
  error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
  }
  };

/\*\*

- Get broadcasts by user (Admin/Master only for others, Staff can only see their own)
- Returns broadcasts created by a specific user
  \*/
  const getBroadcastsByUser = async (req, res) => {
  try {
  const { userId: targetUserId } = req.params;
  const { page = 1, limit = 10 } = req.query;
  const currentUserId = req.user?.id;
  const currentUserRole = req.user?.role?.name;

      if (!currentUserId || !currentUserRole) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Authorization check
      if (currentUserRole === 'STAFF' && targetUserId !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: 'Staff can only access their own broadcasts',
        });
      }

      // Convert to integers
      const pageNum = Number.parseInt(page);
      const limitNum = Number.parseInt(limit);

      const whereClause = {
        userId: targetUserId,
        deletedAt: null,
      };

      // Get total count for pagination
      const totalCount = await prisma.broadcast.count({
        where: whereClause,
      });

      // Calculate pagination values
      const totalPages = Math.ceil(totalCount / limitNum);
      const skip = (pageNum - 1) * limitNum;

      // Fetch data
      const broadcasts = await prisma.broadcast.findMany({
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
        },
        take: limitNum,
        skip: skip,
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        success: true,
        message: 'User broadcasts retrieved successfully',
        data: broadcasts,
        pagination: {
          currentPage: pageNum,
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: limitNum,
        },
      });

  } catch (error) {
  console.error('Error fetching user broadcasts:', error);
  return res.status(500).json({
  success: false,
  message: 'Internal server error',
  error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
  }
  };

module.exports = {
getAllBroadcasts,
getBroadcastById,
createBroadcast,
updateBroadcast,
deleteBroadcast,
getBroadcastStats,
getBroadcastsByUser,
};

# schema prisma

// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

// Looking for ways to speed up your queries, or scale easily with your serverless or edge functions?
// Try Prisma Accelerate: https://pris.ly/cli/accelerate-init

generator client {
provider = "prisma-client-js"
}

datasource db {
provider = "postgresql"
url = env("DATABASE_URL")
}

enum FAQType {
TEXT
ARTICLE
FILE
}

model Role {
id String @id @default(cuid())
name String @unique
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

users User[]

@@map("roles")
}

model User {
id String @id @default(uuid())
name String
email String @unique
phone String?
password String
roleId String @map("role_id")
hireDate DateTime @map("hire_date") @default(now())
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

// Relations
role Role @relation(fields: [roleId], references: [id])
chats Chat[]
reports Report[]
reportResponses ReportResponse[] @relation("ReportResponses")
chatResponses ChatResponse[] @relation("ChatResponses")
broadcasts Broadcast[]
@@map("users")
}

model FAQ {
id String @id @default(cuid())
question String
answer String
type FAQType
files String[] @default([])
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

@@map("faqs")
}

model Report {
id String @id @default(cuid())
title String
description String
status String @default("PENDING")
userId String @map("user_id")
images String[] @default([])
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

// Relations
user User @relation(fields: [userId], references: [id])
responses ReportResponse[]

@@map("reports")
}

model ReportResponse {
id String @id @default(cuid())
message String
reportId String @map("report_id")
adminId String @map("admin_id")
images String[] @default([])
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

// Relations
report Report @relation(fields: [reportId], references: [id])
admin User @relation("ReportResponses", fields: [adminId], references: [id])

@@map("report_responses")
}

model Chat {
id String @id @default(cuid())
userId String @map("user_id")
message String
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

user User @relation(fields: [userId], references: [id])
responses ChatResponse[]

@@map("chats")
}

model ChatResponse {
id String @id @default(cuid())
message String
chatId String @map("chat_id")
adminId String @map("admin_id")
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

// Relations
chat Chat @relation(fields: [chatId], references: [id])
admin User @relation("ChatResponses", fields: [adminId], references: [id])

@@map("chat_responses")
}

model Broadcast {
id String @id @default(cuid())
message String
userId String @map("user_id")
files String[] @default([])
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")
deletedAt DateTime? @map("deleted_at")

// Relations
user User @relation(fields: [userId], references: [id])

@@map("broadcasts")
}

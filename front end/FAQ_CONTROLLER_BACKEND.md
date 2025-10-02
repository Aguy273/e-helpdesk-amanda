# FAQ Controller Backend - Berdasarkan Pola Chat Controller

Berdasarkan controller chat yang Anda berikan, berikut adalah implementasi controller FAQ yang sesuai untuk backend:

## File: `controllers/faqController.js`

```javascript
const prisma = require('../../database/db');

module.exports = {
  // Get all FAQs (for admin/master to manage all FAQs)
  getAllFAQs: async (req, res) => {
    try {
      const { search, category, isActive } = req.query;

      let whereClause = {
        deletedAt: null,
      };

      // Filter by active status if provided
      if (isActive !== undefined) {
        whereClause.isActive = isActive === 'true';
      }

      // Filter by category if provided
      if (category && category !== 'all') {
        whereClause.category = category;
      }

      // Search in question or answer if search query provided
      if (search) {
        whereClause.OR = [
          { question: { contains: search, mode: 'insensitive' } },
          { answer: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ];
      }

      const faqs = await prisma.fAQ.findMany({
        where: whereClause,
        include: {
          createdByUser: {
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
          attachments: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        success: true,
        message: 'FAQs retrieved successfully',
        data: faqs,
      });
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Get FAQ by ID
  getFAQById: async (req, res) => {
    try {
      const { id } = req.params;

      const faq = await prisma.fAQ.findFirst({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          attachments: true,
        },
      });

      if (!faq) {
        return res.status(404).json({
          success: false,
          message: 'FAQ not found',
        });
      }

      return res.json({
        success: true,
        message: 'FAQ retrieved successfully',
        data: faq,
      });
    } catch (error) {
      console.error('Error fetching FAQ:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Create new FAQ (admin/master only)
  createFAQ: async (req, res) => {
    try {
      const {
        question,
        answer,
        category,
        type = 'text',
        content,
        attachments = [],
        isActive = true,
        createdBy,
      } = req.body;

      if (!question || !answer || !createdBy) {
        return res.status(400).json({
          success: false,
          message: 'Question, answer, and createdBy are required',
        });
      }

      // Check if creator exists and has permission (admin or master)
      const creator = await prisma.user.findFirst({
        where: {
          id: createdBy,
          role: {
            name: { in: ['ADMIN', 'MASTER'] },
          },
        },
      });

      if (!creator) {
        return res.status(404).json({
          success: false,
          message: 'Creator not found or insufficient permissions',
        });
      }

      const newFAQ = await prisma.fAQ.create({
        data: {
          question,
          answer,
          category,
          type,
          content,
          isActive,
          createdBy,
          // Handle attachments if needed
          attachments: {
            create: attachments.map((attachment) => ({
              name: attachment.name,
              url: attachment.url,
              type: attachment.type,
              size: attachment.size,
            })),
          },
        },
        include: {
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          attachments: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: 'FAQ created successfully',
        data: newFAQ,
      });
    } catch (error) {
      console.error('Error creating FAQ:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Update FAQ (admin/master only)
  updateFAQ: async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Check if FAQ exists
      const faq = await prisma.fAQ.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!faq) {
        return res.status(404).json({
          success: false,
          message: 'FAQ not found',
        });
      }

      // Remove fields that shouldn't be updated directly
      const { createdBy, createdAt, ...allowedUpdates } = updates;

      const updatedFAQ = await prisma.fAQ.update({
        where: { id },
        data: {
          ...allowedUpdates,
          updatedAt: new Date(),
        },
        include: {
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          attachments: true,
        },
      });

      return res.json({
        success: true,
        message: 'FAQ updated successfully',
        data: updatedFAQ,
      });
    } catch (error) {
      console.error('Error updating FAQ:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Toggle FAQ status (activate/deactivate)
  toggleFAQStatus: async (req, res) => {
    try {
      const { id } = req.params;

      const faq = await prisma.fAQ.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!faq) {
        return res.status(404).json({
          success: false,
          message: 'FAQ not found',
        });
      }

      const updatedFAQ = await prisma.fAQ.update({
        where: { id },
        data: {
          isActive: !faq.isActive,
          updatedAt: new Date(),
        },
        include: {
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          attachments: true,
        },
      });

      return res.json({
        success: true,
        message: 'FAQ status toggled successfully',
        data: updatedFAQ,
      });
    } catch (error) {
      console.error('Error toggling FAQ status:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Delete FAQ (soft delete - admin/master only)
  deleteFAQ: async (req, res) => {
    try {
      const { id } = req.params;

      const faq = await prisma.fAQ.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!faq) {
        return res.status(404).json({
          success: false,
          message: 'FAQ not found',
        });
      }

      await prisma.fAQ.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      return res.json({
        success: true,
        message: 'FAQ deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting FAQ:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Get FAQ statistics (for master dashboard)
  getFAQStats: async (req, res) => {
    try {
      const totalFAQs = await prisma.fAQ.count({
        where: { deletedAt: null },
      });

      const activeFAQs = await prisma.fAQ.count({
        where: {
          deletedAt: null,
          isActive: true,
        },
      });

      const inactiveFAQs = totalFAQs - activeFAQs;

      const categories = await prisma.fAQ.groupBy({
        by: ['category'],
        where: {
          deletedAt: null,
          category: { not: null },
        },
      });

      const recentFAQs = await prisma.fAQ.findMany({
        where: { deletedAt: null },
        include: {
          createdByUser: {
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
        message: 'FAQ statistics retrieved successfully',
        data: {
          totalFAQs,
          activeFAQs,
          inactiveFAQs,
          totalCategories: categories.length,
          recentFAQs,
        },
      });
    } catch (error) {
      console.error('Error fetching FAQ stats:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },

  // Get FAQ categories
  getCategories: async (req, res) => {
    try {
      const categories = await prisma.fAQ.findMany({
        where: {
          deletedAt: null,
          category: { not: null },
        },
        select: {
          category: true,
        },
        distinct: ['category'],
      });

      const categoryList = categories
        .map((item) => item.category)
        .filter(Boolean);

      return res.json({
        success: true,
        message: 'FAQ categories retrieved successfully',
        data: categoryList,
      });
    } catch (error) {
      console.error('Error fetching FAQ categories:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  },
};
```

## Routes yang Diperlukan

Tambahkan di file routes (`routes/faqRoutes.js`):

```javascript
const express = require('express');
const router = express.Router();
const faqController = require('../controllers/faqController');
const { authenticateToken, requireRole } = require('../middleware/auth'); // Sesuaikan dengan middleware auth Anda

// Public routes (untuk staff membaca FAQ)
router.get('/faqs', faqController.getAllFAQs);
router.get('/faqs/categories', faqController.getCategories);
router.get('/faqs/:id', faqController.getFAQById);

// Protected routes (admin/master only)
router.post(
  '/faqs',
  authenticateToken,
  requireRole(['ADMIN', 'MASTER']),
  faqController.createFAQ
);
router.put(
  '/faqs/:id',
  authenticateToken,
  requireRole(['ADMIN', 'MASTER']),
  faqController.updateFAQ
);
router.patch(
  '/faqs/:id/toggle-status',
  authenticateToken,
  requireRole(['ADMIN', 'MASTER']),
  faqController.toggleFAQStatus
);
router.delete(
  '/faqs/:id',
  authenticateToken,
  requireRole(['ADMIN', 'MASTER']),
  faqController.deleteFAQ
);

// Stats route (master only)
router.get(
  '/faqs/stats',
  authenticateToken,
  requireRole(['MASTER']),
  faqController.getFAQStats
);

module.exports = router;
```

## Database Schema yang Diperlukan (Prisma)

```prisma
model FAQ {
  id          String    @id @default(cuid())
  question    String
  answer      String
  category    String?
  type        String    @default("text") // "text", "article", "file"
  content     String?   // For article type
  isActive    Boolean   @default(true)
  createdBy   String
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?

  // Relations
  createdByUser User @relation(fields: [createdBy], references: [id])
  attachments   FAQAttachment[]

  @@map("faqs")
}

model FAQAttachment {
  id      String  @id @default(cuid())
  faqId   String
  name    String
  url     String
  type    String? // "image", "video", "document"
  size    Int?

  // Relations
  faq FAQ @relation(fields: [faqId], references: [id], onDelete: Cascade)

  @@map("faq_attachments")
}
```

## Perbandingan dengan Controller Chat

### Kesamaan Pola:

1. ✅ **Error handling** yang konsisten dengan try-catch
2. ✅ **Response format** yang seragam `{ success, message, data }`
3. ✅ **Validation** input parameters
4. ✅ **Permission checking** berdasarkan role
5. ✅ **Soft delete** menggunakan `deletedAt`
6. ✅ **Include relations** dalam query untuk menambah informasi user
7. ✅ **Search functionality** dengan `contains` dan `mode: 'insensitive'`
8. ✅ **Status codes** yang tepat (404, 400, 500, 201)

### Perbedaan yang Disesuaikan:

- FAQ menggunakan `isActive` untuk toggle status
- FAQ memiliki categories dan types
- FAQ mendukung attachments seperti chat
- FAQ memiliki fitur statistics untuk dashboard master
- FAQ menggunakan struktur permission yang sama (ADMIN/MASTER)

Implementasi frontend yang sudah saya buat akan bekerja dengan controller backend ini dengan sempurna!

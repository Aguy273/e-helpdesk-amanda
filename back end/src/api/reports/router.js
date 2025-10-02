const router = require('express').Router();
const { uploadMiddleware } = require('../../utils/fileUpload');
const {
  authenticateToken,
  requireAdmin,
  requireOwnerOrAdmin,
} = require('../../utils/authMiddleware');

const {
  getAll,
  getById,
  create,
  update,
  addResponse,
  destroy,
} = require('./controller');

// Report routes - staff can create, admin can manage
router.get('/reports', authenticateToken, getAll);
router.get('/reports/:id', authenticateToken, getById); // Authenticated users
router.post(
  '/reports',
  authenticateToken,
  uploadMiddleware.reportFiles,
  create
); // Any authenticated user
router.put(
  '/reports/:id',
  authenticateToken,
  requireOwnerOrAdmin,
  uploadMiddleware.reportFiles,
  update
); // Owner or admin
router.post(
  '/reports/:id/responses',
  authenticateToken,
  requireAdmin,
  uploadMiddleware.responseFiles,
  addResponse
); // Admin only
router.delete('/reports/:id', authenticateToken, requireAdmin, destroy);

module.exports = router;

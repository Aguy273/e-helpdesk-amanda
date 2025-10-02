const router = require('express').Router();
const {
  authenticateToken,
  requireAdmin,
  requireMaster,
} = require('../../utils/authMiddleware');

const { get, create, destroy } = require('./controller');

// All user routes require authentication
router.get('/users', authenticateToken, requireAdmin, get);
router.post('/users', authenticateToken, requireMaster, create);
router.delete('/users/:id', authenticateToken, requireMaster, destroy);

module.exports = router;

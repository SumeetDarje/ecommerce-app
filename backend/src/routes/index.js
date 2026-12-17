import { Router } from 'express';
import authRoutes from './auth.routes.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.use('/auth', authRoutes);

// TEMPORARY: proves admin middleware works. Real admin routes come in Stage 7+.
router.get('/admin/ping', authenticate, requireAdmin, (req, res) =>
  sendSuccess(res, { admin: req.user.email }, 'Admin access granted')
);

// Stage 7:  router.use('/products', productRoutes);

export default router;
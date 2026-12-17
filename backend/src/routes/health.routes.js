import { Router } from 'express';
import { checkConnection } from '../config/db.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';

const router = Router();

// Cheap check: is the Node process alive? (Render pings this one.)
router.get('/', (req, res) => {
  sendSuccess(
    res,
    {
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    'API is running'
  );
});

// Deeper check: can we reach PostgreSQL?
router.get(
  '/db',
  asyncHandler(async (req, res) => {
    const start = Date.now();
    try {
      await checkConnection();
    } catch (err) {
      console.error('Database health check failed:', err.message);
      throw new ApiError(503, 'Database unavailable');
    }
    sendSuccess(
      res,
      { database: 'connected', latencyMs: Date.now() - start },
      'Database is healthy'
    );
  })
);

export default router;
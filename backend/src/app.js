import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';

const app = express();

// Secure HTTP headers
app.use(helmet());

// Allow only our frontend to call this API, and allow cookies
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// Request logging (concise in production, colorful in dev)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Parse JSON bodies (limit size to block huge payloads)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Parse cookies (needed for the refresh token later)
app.use(cookieParser());

// Routes
app.use('/api/health', healthRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Temporary error handler (replaced by a full global handler in Stage 4)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

export default app;
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import gameRoutes from './routes/game';
import adminRoutes from './routes/admin';
import phase2Routes from './routes/phase2';
import { errorHandler } from './middleware/errorHandler';
import rateLimit from 'express-rate-limit';

const app = express();

app.use(cors());
app.use(express.json());

// Basic rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000, // relaxed for active admin polling
});
app.use(limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/phase2', phase2Routes);

// Error handler
app.use(errorHandler);

export default app;

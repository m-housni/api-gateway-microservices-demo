import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import usersRouter from './routes/users.js';
import ordersRouter from './routes/orders.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware order: cors → morgan → helmet → rate-limit → routes → error handler
app.use(cors());
app.use(morgan('combined'));
app.use(helmet());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests' },
    },
  }),
);

// Health check (no auth)
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// Proxy routes
app.use('/api/users', usersRouter);
app.use('/api/orders', ordersRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Gateway listening on port ${PORT}`);
});

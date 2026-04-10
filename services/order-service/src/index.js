import express from 'express';
import morgan from 'morgan';
import ordersRouter from './routes/orders.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3002;

app.use(morgan('combined'));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// Routes
app.use('/', ordersRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Order service listening on port ${PORT}`);
});

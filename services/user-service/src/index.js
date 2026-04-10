import express from 'express';
import morgan from 'morgan';
import usersRouter from './routes/users.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(morgan('combined'));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

// Routes
app.use('/', usersRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`User service listening on port ${PORT}`);
});

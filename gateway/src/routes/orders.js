import { Router } from 'express';
import proxy from 'express-http-proxy';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const ORDER_SERVICE_URL =
  process.env.ORDER_SERVICE_URL || 'http://order-service:3002';

router.use(
  '/',
  authenticate,
  proxy(ORDER_SERVICE_URL, {
    proxyReqOptDecorator(proxyReqOpts, srcReq) {
      if (srcReq.user) {
        proxyReqOpts.headers['x-user-id'] = String(srcReq.user.id);
        proxyReqOpts.headers['x-user-role'] = String(srcReq.user.role);
      }
      return proxyReqOpts;
    },
    proxyErrorHandler(err, res) {
      res.status(502).json({
        success: false,
        error: { code: 'BAD_GATEWAY', message: 'Order service unavailable' },
      });
    },
  }),
);

export default router;

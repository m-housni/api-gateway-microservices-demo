import { Router } from 'express';
import proxy from 'express-http-proxy';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const USER_SERVICE_URL =
  process.env.USER_SERVICE_URL || 'http://user-service:3001';

router.use(
  '/',
  authenticate,
  proxy(USER_SERVICE_URL, {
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
        error: { code: 'BAD_GATEWAY', message: 'User service unavailable' },
      });
    },
  }),
);

export default router;

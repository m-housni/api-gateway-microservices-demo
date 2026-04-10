export function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  const message =
    process.env.NODE_ENV === 'development'
      ? err.message
      : 'Internal server error';

  res.status(status).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message },
  });
}

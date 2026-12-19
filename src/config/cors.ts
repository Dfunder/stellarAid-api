/** Explicit CORS policy, so what browsers may send and read is auditable. */
export const CORS_POLICY = {
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Accept',
    'Authorization',
    'Content-Type',
    'If-None-Match',
    'X-API-Key',
    'X-Request-Id',
  ],
  exposedHeaders: ['ETag', 'X-Request-Id'],
  maxAge: 600,
  credentials: false,
};

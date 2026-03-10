/**
 * Parse CORS_ORIGINS env var (comma-separated) into an array.
 * No trailing slashes — browser sends Origin without trailing slash.
 * If unset or empty, returns true to allow all origins (e.g. local dev).
 */
function getCorsOrigins(): string[] | true {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) return true;
  const origins = raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, '')) // trim and strip trailing slashes
    .filter(Boolean);
  return origins.length > 0 ? origins : true;
}

export default () => ({
  environment: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '8080', 10),
  logLevel: process.env.LOG_LEVEL,
  corsOrigins: getCorsOrigins(),

  database: {
    url: process.env.DATABASE_URL,
    host: process.env.DATABASE_HOST,
    port: parseInt(process.env.DATABASE_PORT || '5432', 10),
    username: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    name: process.env.DATABASE_NAME,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
  },

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
  },

  http: {
    timeout: parseInt(process.env.HTTP_TIMEOUT || '5000', 10),
    maxRedirects: parseInt(process.env.HTTP_MAX_REDIRECTS || '5', 10),
    retryAttempts: parseInt(process.env.HTTP_RETRY_ATTEMPTS || '3', 10),
    retryDelay: parseInt(process.env.HTTP_RETRY_DELAY || '1000', 10),
  },

  d365: {
    tenantId: process.env.D365_TENANT_ID,
    clientId: process.env.D365_CLIENT_ID,
    clientSecret: process.env.D365_CLIENT_SECRET,
    baseUrl: process.env.D365_BASE_URL,
    tokenBufferSeconds: parseInt(
      process.env.D365_TOKEN_BUFFER_SECONDS || '300',
      10,
    ),
    timeout: parseInt(process.env.D365_TIMEOUT || '90000', 10), // 90s default; D365 F&O/sandbox can be slow
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  aws: {
    region: process.env.AWS_REGION,
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    s3Bucket: process.env.AWS_BUCKET_NAME || process.env.AWS_S3_BUCKET,
    presignedUrlExpiresIn: parseInt(
      process.env.AWS_PRESIGNED_URL_EXPIRES_IN || '900',
      10,
    ),
  },
});

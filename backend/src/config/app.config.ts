import authConfig from './auth.config';
import databaseConfig from './database.config';

export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  env: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  ...authConfig(),
  ...databaseConfig(),
});

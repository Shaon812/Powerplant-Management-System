import express, { type Express } from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.ts';
import { openapiDocument } from './docs/openapi.ts';
import { logger } from './lib/logger.ts';
import { errorHandler } from './middleware/error-handler.ts';
import { notFound } from './middleware/not-found.ts';
import { originGuard } from './middleware/origin-guard.ts';
import { createRateLimiters } from './middleware/rate-limit.ts';
import { requestId } from './middleware/request-id.ts';
import { authRoutes } from './modules/auth/auth.routes.ts';
import { userRoutes } from './modules/users/users.routes.ts';
import { rbacRoutes } from './modules/rbac/rbac.routes.ts';
import { departmentRoutes } from './modules/departments/departments.routes.ts';
import { plantRoutes } from './modules/plants/plants.routes.ts';
import { unitRoutes } from './modules/units/units.routes.ts';
import { equipmentRoutes } from './modules/equipment/equipment.routes.ts';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.ts';
import { auditRoutes } from './modules/audit/audit.routes.ts';
import { healthRoutes } from './modules/health/health.routes.ts';
import { operationRoutes } from './modules/operations/operations.routes.ts';
import { maintenanceRoutes } from './modules/maintenance/maintenance.routes.ts';
import { inventoryRoutes } from './modules/inventory/inventory.routes.ts';
import { procurementRoutes } from './modules/procurement/procurement.routes.ts';
import { workforceRoutes } from './modules/workforce/workforce.routes.ts';
import { safetyRoutes } from './modules/safety/safety.routes.ts';
import { documentRoutes } from './modules/documents/documents.routes.ts';
import { notificationRoutes } from './modules/notifications/notifications.routes.ts';
import { settingRoutes } from './modules/settings/settings.routes.ts';
import { workflowRoutes } from './modules/workflows/workflows.routes.ts';
import { searchRoutes } from './modules/search/search.routes.ts';
import { reportRoutes } from './modules/reports/reports.routes.ts';
import { jobRoutes } from './modules/jobs/jobs.routes.ts';

export async function createApp(): Promise<Express> {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }
  app.disable('x-powered-by');

  const rateLimiters = await createRateLimiters();

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).requestId,
      autoLogging: {
        ignore: (req) => req.url === '/api/v1/health/live' || req.url === '/api/v1/health/ready',
      },
    }),
  );
  app.use(helmet());
  app.use(compression());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(originGuard);
  app.use(rateLimiters.global);

  app.get('/api/v1/openapi.json', (_req, res) => {
    res.json(openapiDocument);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

  app.use('/api/v1/health', healthRoutes);
  app.use('/api/v1/internal/jobs', jobRoutes);
  app.use('/api/v1/auth', rateLimiters.auth, authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/rbac', rbacRoutes);
  app.use('/api/v1/departments', departmentRoutes);
  app.use('/api/v1/plants', plantRoutes);
  app.use('/api/v1/units', unitRoutes);
  app.use('/api/v1', equipmentRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/audit-logs', auditRoutes);
  app.use('/api/v1', operationRoutes);
  app.use('/api/v1', maintenanceRoutes);
  app.use('/api/v1', inventoryRoutes);
  app.use('/api/v1', procurementRoutes);
  app.use('/api/v1', workforceRoutes);
  app.use('/api/v1', safetyRoutes);
  app.use('/api/v1', documentRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/settings', settingRoutes);
  app.use('/api/v1', workflowRoutes);
  app.use('/api/v1/search', searchRoutes);
  app.use('/api/v1/reports', reportRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

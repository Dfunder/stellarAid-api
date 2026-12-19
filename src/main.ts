import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { validateEnvironment } from './config/environment';
import {
  MetricsService,
  isMetricsEnabled,
  startMetricsServer,
} from './metrics/metrics.module';

async function bootstrap() {
  const env = validateEnvironment();
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  configureApp(app, env);
  app.enableShutdownHooks();

  await app.listen(env.PORT);

  if (env.METRICS_PORT !== undefined && isMetricsEnabled()) {
    const server = await startMetricsServer(
      app.get(MetricsService),
      env.METRICS_PORT,
    );
    process.once('SIGTERM', () => server.close());
    process.once('SIGINT', () => server.close());
    new Logger('Metrics').log(
      `Serving GET /metrics on port ${env.METRICS_PORT}`,
    );
  }
}

bootstrap().catch((err: unknown) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    'Failed to start application',
    err instanceof Error ? err.stack : String(err),
  );
  process.exit(1);
});

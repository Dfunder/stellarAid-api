import { createConfiguredApp } from './bootstrap';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { validateEnvironment } from './config/environment';

async function bootstrap() {
  const env = validateEnvironment();
  const app = await createConfiguredApp();
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  configureApp(app, env);
  app.enableShutdownHooks();

  await app.listen(env.PORT);
}

bootstrap().catch((err: unknown) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    'Failed to start application',
    err instanceof Error ? err.stack : String(err),
  );
  process.exit(1);
});

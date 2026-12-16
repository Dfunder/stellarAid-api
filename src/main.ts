import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { validateEnvironment } from './config/environment';

async function bootstrap() {
  const env = validateEnvironment();
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  configureApp(app, env);
  app.enableShutdownHooks();

  await app.listen(env.PORT);
}

bootstrap().catch((err) => {
  console.error('Failed to start application', err);
  process.exit(1);
});

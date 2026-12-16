import { createConfiguredApp } from './bootstrap';
import { validateEnvironment } from './config/environment';

async function bootstrap() {
  const env = validateEnvironment();
  const app = await createConfiguredApp();
  app.enableShutdownHooks();

  await app.listen(env.PORT);
}

bootstrap().catch((err) => {
  console.error('Failed to start application', err);
  process.exit(1);
});

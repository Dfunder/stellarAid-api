import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

type AppInitializer = () => INestApplication | Promise<INestApplication>;

async function createNestApp(): Promise<INestApplication> {
  return NestFactory.create(AppModule, { bodyParser: false });
}

export async function createConfiguredApp(
  initialize: AppInitializer = createNestApp,
): Promise<INestApplication> {
  const app = await initialize();
  configureApp(app);
  return app;
}

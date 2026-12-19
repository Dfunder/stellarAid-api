import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { validateEnvironment } from '../../config/environment';
import {
  attachPrismaQueryLogging,
  DEFAULT_SLOW_QUERY_MS,
  PrismaQueryEmitter,
} from './prisma-query-logging';

export interface PrismaClientLike extends PrismaQueryEmitter {
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
}

export type PrismaClientFactory = (logQueries: boolean) => PrismaClientLike;

/** `@prisma/client` is loaded lazily: it is not a dependency of this project yet. */
const defaultFactory: PrismaClientFactory = (logQueries) => {
  let PrismaClient: new (options?: object) => PrismaClientLike;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ({ PrismaClient } = require('@prisma/client') as {
      PrismaClient: new (options?: object) => PrismaClientLike;
    });
  } catch {
    throw new Error(
      'DATABASE_URL is set but @prisma/client is not installed. Run "npm install @prisma/client prisma" and "npx prisma generate".',
    );
  }
  return new PrismaClient(
    logQueries ? { log: [{ emit: 'event', level: 'query' }] } : undefined,
  );
};

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private connected: PrismaClientLike | undefined;

  constructor(
    private readonly factory: PrismaClientFactory = defaultFactory,
  ) {}

  get client(): PrismaClientLike {
    if (!this.connected) {
      throw new Error('Database is not connected. Is DATABASE_URL set?');
    }
    return this.connected;
  }

  async onModuleInit(): Promise<void> {
    const env = validateEnvironment();
    if (!env.DATABASE_URL) return;

    const slowQueryMs = env.PRISMA_SLOW_QUERY_MS;
    const logQueries =
      process.env.PRISMA_QUERY_LOGGING === 'true' || slowQueryMs !== undefined;
    const client = this.factory(logQueries);
    if (logQueries) {
      attachPrismaQueryLogging(client, {
        enabled: true,
        slowQueryMs: slowQueryMs ?? DEFAULT_SLOW_QUERY_MS,
        logger: (message) => this.logger.warn(message),
      });
    }
    await client.$connect();
    this.connected = client;
  }

  async onModuleDestroy(): Promise<void> {
    const client = this.connected;
    this.connected = undefined;
    await client?.$disconnect();
  }
}

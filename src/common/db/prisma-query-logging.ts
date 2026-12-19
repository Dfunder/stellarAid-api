import { Logger } from '@nestjs/common';

export interface PrismaQueryEvent {
    query: string;
    params: string;
    duration: number;
    target?: string;
}

export interface PrismaQueryEmitter {
    $on(event: 'query', listener: (event: PrismaQueryEvent) => void): void;
}

export interface PrismaQueryLoggingOptions {
    enabled?: boolean;
    slowQueryMs?: number;
    logger?: (message: string) => void;
}

/** Default slow-query threshold, used when PRISMA_SLOW_QUERY_MS is unset. */
export const DEFAULT_SLOW_QUERY_MS = 250;

export function resolveSlowQueryMs(value: string | number | undefined): number {
    if (value === undefined || value === '') return DEFAULT_SLOW_QUERY_MS;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
        throw new Error(
            `Invalid PRISMA_SLOW_QUERY_MS environment variable: "${value}". Expected a positive integer.`,
        );
    }
    return parsed;
}

export function attachPrismaQueryLogging(
    client: PrismaQueryEmitter,
    options: PrismaQueryLoggingOptions = {},
): void {
    const enabled = options.enabled ?? process.env.PRISMA_QUERY_LOGGING === 'true';
    if (!enabled) return;

    const slowQueryMs = resolveSlowQueryMs(
        options.slowQueryMs ?? process.env.PRISMA_SLOW_QUERY_MS,
    );
    const nestLogger = new Logger('Prisma');
    const logger =
        options.logger ?? ((message: string) => nestLogger.warn(message));

    client.$on('query', (event) => {
        if (event.duration < slowQueryMs) return;
        logger(
            `[prisma] slow query (${event.duration}ms): ${event.query}` +
            (event.target ? ` [${event.target}]` : ''),
        );
    });
}
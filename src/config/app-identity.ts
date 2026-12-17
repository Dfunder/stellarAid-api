import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface AppIdentity {
  name: string;
  version: string;
  environment: string;
}

function readPackageMetadata(): { name: string; version: string } {
  try {
    const raw = readFileSync(join(process.cwd(), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { name?: unknown; version?: unknown };
    return {
      name:
        typeof parsed.name === 'string' && parsed.name.length > 0
          ? parsed.name
          : 'stellarAid-api',
      version:
        typeof parsed.version === 'string' && parsed.version.length > 0
          ? parsed.version
          : '0.0.1',
    };
  } catch {
    return { name: 'stellarAid-api', version: '0.0.1' };
  }
}

export function getAppIdentity(): AppIdentity {
  const metadata = readPackageMetadata();
  return {
    name: metadata.name,
    version: metadata.version,
    environment: process.env.NODE_ENV ?? 'development',
  };
}

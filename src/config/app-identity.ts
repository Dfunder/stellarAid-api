import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface AppIdentity {
  name: string;
  version: string;
  environment: string;
}

interface PackageMetadata {
  name: string;
  version: string;
}

let cachedPackageMetadata: PackageMetadata | null = null;

function readPackageMetadata(): PackageMetadata {
  if (cachedPackageMetadata !== null) {
    return cachedPackageMetadata;
  }

  try {
    const raw = readFileSync(join(process.cwd(), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { name?: unknown; version?: unknown };
    cachedPackageMetadata = {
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
    cachedPackageMetadata = { name: 'stellarAid-api', version: '0.0.1' };
  }

  return cachedPackageMetadata;
}

export function resetPackageMetadataCache(): void {
  cachedPackageMetadata = null;
}

export function getAppIdentity(): AppIdentity {
  const metadata = readPackageMetadata();
  return {
    name: metadata.name,
    version: metadata.version,
    environment: process.env.NODE_ENV ?? 'development',
  };
}

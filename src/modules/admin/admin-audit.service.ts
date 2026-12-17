import { Injectable, Logger } from '@nestjs/common';

export interface AdminAuditRecord {
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  requestId?: string;
}

/** Scaffold: writes structured log lines. Swap for durable storage later. */
@Injectable()
export class AdminAuditService {
  private readonly logger = new Logger('AdminAudit');

  record(entry: Omit<AdminAuditRecord, 'timestamp'>): AdminAuditRecord {
    const record = { ...entry, timestamp: new Date().toISOString() };
    this.logger.log(JSON.stringify(record));
    return record;
  }
}

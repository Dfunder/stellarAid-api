import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Import this module in any feature module that needs the database. */
@Module({
  providers: [
    { provide: PrismaService, useFactory: () => new PrismaService() },
  ],
  exports: [PrismaService],
})
export class PrismaModule {}

import { Module } from '@nestjs/common';
import { DsdController } from './dsd.controller';
import { DsdService } from './dsd.service';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [DsdController],
  providers: [DsdService],
  exports: [DsdService],
})
export class DsdModule {}

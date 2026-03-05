import { Module } from '@nestjs/common';
import { DsdController } from './dsd.controller';
import { DsdService } from './dsd.service';
import { PrismaModule } from '../prisma';
import { DsdUploadsController } from './uploads/uploads.controller';
import { DsdUploadsService } from './uploads/uploads.service';

@Module({
  imports: [PrismaModule],
  controllers: [DsdController, DsdUploadsController],
  providers: [DsdService, DsdUploadsService],
  exports: [DsdService, DsdUploadsService],
})
export class DsdModule {}

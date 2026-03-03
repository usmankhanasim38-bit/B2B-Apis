import { Module } from '@nestjs/common';
import { CumulativeProgressController } from './cumulative-progress.controller';
import { CumulativeProgressService } from './cumulative-progress.service';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [CumulativeProgressController],
  providers: [CumulativeProgressService],
  exports: [CumulativeProgressService],
})
export class CumulativeProgressModule {}

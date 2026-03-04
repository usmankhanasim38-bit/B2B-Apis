import { Module } from '@nestjs/common';
import { ActivityProgressController } from './activity-progress.controller';
import { ActivityProgressService } from './activity-progress.service';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [ActivityProgressController],
  providers: [ActivityProgressService],
  exports: [ActivityProgressService],
})
export class ActivityProgressModule {}

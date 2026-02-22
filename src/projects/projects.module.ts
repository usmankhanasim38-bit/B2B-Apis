import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectSyncProcessor } from './project-sync.processor';
import { QueueModule } from './queue/queue.module';
import { PrismaModule } from '../prisma';
import { DynamicsModule } from '../dynamics/dynamics.module';

@Module({
  imports: [QueueModule, PrismaModule, DynamicsModule],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectSyncProcessor],
  exports: [ProjectsService],
})
export class ProjectsModule {}

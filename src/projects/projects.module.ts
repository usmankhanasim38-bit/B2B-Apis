import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectSyncProcessor } from './project-sync.processor';
import { ProjectUploadsController } from './uploads/uploads.controller';
import { ProjectUploadsService } from './uploads/uploads.service';
import { QueueModule } from './queue/queue.module';
import { PrismaModule } from '../prisma';
import { DynamicsModule } from '../dynamics/dynamics.module';

@Module({
  imports: [QueueModule, PrismaModule, DynamicsModule],
  controllers: [ProjectsController, ProjectUploadsController],
  providers: [ProjectsService, ProjectSyncProcessor, ProjectUploadsService],
  exports: [ProjectsService, ProjectUploadsService],
})
export class ProjectsModule {}

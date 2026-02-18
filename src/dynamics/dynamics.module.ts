import { Module } from '@nestjs/common';
import { DynamicsAuthService } from './dynamics-auth.service';
import { DynamicsHttpService } from './dynamics-http.service';
import { DynamicsController } from './dynamics.controller';
import { DynamicsService } from './dynamics.service';

@Module({
  controllers: [DynamicsController],
  providers: [DynamicsService, DynamicsHttpService, DynamicsAuthService],
  exports: [DynamicsService],
})
export class DynamicsModule {}

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppHttpModule } from './common';
import { configuration, getLoggerConfig, validate } from './config';
import { DynamicsModule } from './dynamics/dynamics.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma';
import { CaslModule } from './casl/casl.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { ProjectsModule } from './projects/projects.module';
import { ProjectAssignmentsModule } from './project-assignments/assignments.module';
import { DsdModule } from './dsd/dsd.module';
import { ActivityProgressModule } from './activity-progress/activity-progress.module';
import { EmployeesModule } from './employees/employees.module';
import { AssetsModule } from './D365assets/assets.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `${process.env.NODE_ENV || 'development'}.env`,
      load: [configuration],
      validate,
    }),
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const environment = config.get<string>('environment')!;
        const logLevel = config.get<string>('logLevel');
        return getLoggerConfig(environment, logLevel);
      },
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('throttle.ttl')!,
            limit: config.get<number>('throttle.limit')!,
          },
        ],
      }),
    }),
    AppHttpModule,
    PrismaModule,
    CaslModule,
    AuditModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    HealthModule,
    DynamicsModule,
    ProjectsModule,
    ProjectAssignmentsModule,
    DsdModule,
    ActivityProgressModule,
    EmployeesModule,
    AssetsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

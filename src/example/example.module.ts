import { Module } from '@nestjs/common';
import { ExampleHttpService } from './example-http.service';
import { ExampleController } from './example.controller';
import { ExampleService } from './example.service';

@Module({
  controllers: [ExampleController],
  providers: [ExampleService, ExampleHttpService],
})
export class ExampleModule {}

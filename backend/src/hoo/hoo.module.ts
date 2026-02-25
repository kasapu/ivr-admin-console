import { Module } from '@nestjs/common';
import { HooService } from './hoo.service';
import { HooController } from './hoo.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  controllers: [HooController],
  providers: [HooService],
  exports: [HooService],
})
export class HooModule {}

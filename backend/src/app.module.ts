import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { MessagesModule } from './messages/messages.module';
import { HooModule } from './hoo/hoo.module';
import { PhoneNumbersModule } from './phone-numbers/phone-numbers.module';
import { QueuesModule } from './queues/queues.module';
import { AuditModule } from './audit/audit.module';
import { ActiveConfigModule } from './active-config/active-config.module';
import { ApprovalsModule } from './approvals/approvals.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { StatesModule } from './states/states.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    MessagesModule,
    HooModule,
    PhoneNumbersModule,
    QueuesModule,
    AuditModule,
    ActiveConfigModule,
    ApprovalsModule,
    HealthModule,
    StatesModule,
  ],
})
export class AppModule {}

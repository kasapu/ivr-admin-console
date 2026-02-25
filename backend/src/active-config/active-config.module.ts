import { Module } from '@nestjs/common';
import { ActiveConfigService } from './active-config.service';
import { ActiveConfigController } from './active-config.controller';
import { MessagesModule } from '../messages/messages.module';
import { HooModule } from '../hoo/hoo.module';
import { PhoneNumbersModule } from '../phone-numbers/phone-numbers.module';

@Module({
  imports: [MessagesModule, HooModule, PhoneNumbersModule],
  controllers: [ActiveConfigController],
  providers: [ActiveConfigService],
})
export class ActiveConfigModule {}

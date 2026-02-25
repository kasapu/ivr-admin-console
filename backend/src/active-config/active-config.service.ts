import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MessagesService } from '../messages/messages.service';
import { HooService } from '../hoo/hoo.service';
import { PhoneNumbersService } from '../phone-numbers/phone-numbers.service';

@Injectable()
export class ActiveConfigService {
  constructor(
    private prisma: PrismaService,
    private messagesService: MessagesService,
    private hooService: HooService,
    private phoneNumbersService: PhoneNumbersService,
  ) {}

  async getActiveConfig(params: {
    state: string;
    queueId?: string;
    datetime?: string;
    timezone?: string;
  }) {
    const datetime = params.datetime ? new Date(params.datetime) : new Date();
    const timezone = params.timezone || 'America/New_York';

    // Get active messages (highest priority PROD message)
    const messages = await this.messagesService.previewActive(params.state, params.datetime);
    const activeMessage = messages.length > 0 ? messages[0] : null;

    // Get HOO status if queueId provided
    let hooStatus: any = null;
    if (params.queueId) {
      hooStatus = await this.hooService.isOpen(params.queueId, datetime, timezone);
    }

    // Get applicable phone numbers
    const phoneResult = await this.phoneNumbersService.getActiveForState(params.state);

    return {
      timestamp: datetime.toISOString(),
      state: params.state,
      queueId: params.queueId,
      activeMessage: activeMessage
        ? {
            id: activeMessage.id,
            title: activeMessage.title,
            content: activeMessage.content,
            language: activeMessage.language,
            priority: activeMessage.priority,
            audioFile: activeMessage.audioFile,
          }
        : null,
      hoursOfOperation: hooStatus,
      phoneNumbers: phoneResult,
      allMessages: messages.map((m) => ({
        id: m.id,
        title: m.title,
        type: m.type,
        priority: m.priority,
        state: m.state,
      })),
    };
  }

  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', db: 'connected', timestamp: new Date().toISOString() };
    } catch (e) {
      return { status: 'unhealthy', db: 'disconnected', error: e.message };
    }
  }
}

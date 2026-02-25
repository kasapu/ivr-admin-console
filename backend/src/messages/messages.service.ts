import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { QueryMessageDto } from './dto/query-message.dto';
import { MessageStatus } from '@prisma/client';

@Injectable()
export class MessagesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(dto: CreateMessageDto, user: any, ip?: string) {
    const message = await this.prisma.message.create({
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        status: dto.status || MessageStatus.DRAFT,
        createdBy: user.email || user.username,
        version: 1,
      },
    });

    // Create initial version snapshot
    await this.prisma.messageVersion.create({
      data: {
        messageId: message.id,
        version: 1,
        snapshot: message as any,
        createdBy: user.email || user.username,
      },
    });

    // Audit log
    await this.auditService.log({
      entityType: 'Message',
      entityId: message.id,
      action: 'CREATE',
      after: message,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: dto.changeNote,
    });

    return message;
  }

  async findAll(query: QueryMessageDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { content: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.type) where.type = query.type;
    if (query.state !== undefined) where.state = query.state || null;
    if (query.status) where.status = query.status;
    if (query.tags) {
      const tagList = query.tags.split(',').map((t) => t.trim());
      where.tags = { hasSome: tagList };
    }
    if (query.from || query.to) {
      where.updatedAt = {};
      if (query.from) where.updatedAt.gte = new Date(query.from);
      if (query.to) where.updatedAt.lte = new Date(query.to);
    }

    const sortBy = query.sortBy || 'updatedAt';
    const sortOrder = query.sortOrder || 'desc';

    const [data, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      this.prisma.message.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const message = await this.prisma.message.findUnique({
      where: { id },
      include: {
        versions: { orderBy: { version: 'desc' } },
        approvals: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!message) throw new NotFoundException(`Message ${id} not found`);
    return message;
  }

  async update(id: string, dto: UpdateMessageDto, user: any, ip?: string) {
    const existing = await this.findOne(id);

    if (existing.status === MessageStatus.PROD && !dto.changeNote) {
      throw new BadRequestException('Change note is required when updating a PROD message');
    }

    const newVersion = existing.version + 1;

    const updated = await this.prisma.message.update({
      where: { id },
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        version: newVersion,
        updatedBy: user.email || user.username,
      },
    });

    // Save version snapshot
    await this.prisma.messageVersion.create({
      data: {
        messageId: id,
        version: newVersion,
        snapshot: updated as any,
        createdBy: user.email || user.username,
      },
    });

    // Audit log
    await this.auditService.log({
      entityType: 'Message',
      entityId: id,
      action: 'UPDATE',
      before: existing,
      after: updated,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: dto.changeNote,
    });

    return updated;
  }

  async promote(id: string, targetStatus: MessageStatus, changeNote: string, user: any, ip?: string) {
    const message = await this.findOne(id);

    const validTransitions: Record<string, string[]> = {
      DRAFT: ['TEST'],
      TEST: ['PROD', 'DRAFT'],
      PROD: ['DRAFT'],
    };

    const allowed = validTransitions[message.status] || [];
    if (!allowed.includes(targetStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${message.status} to ${targetStatus}. Valid transitions: ${allowed.join(', ')}`,
      );
    }

    // TEST->PROD requires an approved ApprovalRequest
    if (message.status === 'TEST' && targetStatus === 'PROD') {
      const pendingApproval = await this.prisma.approvalRequest.findFirst({
        where: { entityId: id, entityType: 'Message', status: 'APPROVED' },
      });
      const roles: string[] = user.roles || [];
      const isApprover = roles.some((r) => ['ivr-admin', 'ivr-approver'].includes(r));
      if (!pendingApproval && !isApprover) {
        throw new ForbiddenException('Promoting to PROD requires an approved request or Approver role');
      }
    }

    const updated = await this.prisma.message.update({
      where: { id },
      data: {
        status: targetStatus,
        version: message.version + 1,
        updatedBy: user.email || user.username,
      },
    });

    await this.prisma.messageVersion.create({
      data: {
        messageId: id,
        version: updated.version,
        snapshot: updated as any,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'Message',
      entityId: id,
      action: 'PROMOTE',
      before: { status: message.status },
      after: { status: targetStatus },
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote,
    });

    return updated;
  }

  async rollback(id: string, targetVersion: number, user: any, ip?: string) {
    const message = await this.findOne(id);
    const versionRecord = await this.prisma.messageVersion.findUnique({
      where: { messageId_version: { messageId: id, version: targetVersion } },
    });

    if (!versionRecord) {
      throw new NotFoundException(`Version ${targetVersion} not found for message ${id}`);
    }

    const snapshot = versionRecord.snapshot as any;
    const newVersion = message.version + 1;

    const restored = await this.prisma.message.update({
      where: { id },
      data: {
        title: snapshot.title,
        type: snapshot.type,
        state: snapshot.state,
        language: snapshot.language,
        channel: snapshot.channel,
        content: snapshot.content,
        priority: snapshot.priority,
        hoursStart: snapshot.hoursStart,
        hoursEnd: snapshot.hoursEnd,
        timezone: snapshot.timezone,
        tags: snapshot.tags,
        status: MessageStatus.DRAFT, // always rollback to draft
        version: newVersion,
        updatedBy: user.email || user.username,
      },
    });

    await this.prisma.messageVersion.create({
      data: {
        messageId: id,
        version: newVersion,
        snapshot: restored as any,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'Message',
      entityId: id,
      action: 'ROLLBACK',
      before: message,
      after: restored,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: `Rolled back to version ${targetVersion}`,
    });

    return restored;
  }

  async remove(id: string, user: any, ip?: string) {
    const existing = await this.findOne(id);
    const updated = await this.prisma.message.update({
      where: { id },
      data: { isActive: false, updatedBy: user.email || user.username },
    });

    await this.auditService.log({
      entityType: 'Message',
      entityId: id,
      action: 'DELETE',
      before: existing,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
    });

    return { success: true };
  }

  async getVersions(id: string) {
    return this.prisma.messageVersion.findMany({
      where: { messageId: id },
      orderBy: { version: 'desc' },
    });
  }

  async previewActive(state: string, datetime?: string) {
    const now = datetime ? new Date(datetime) : new Date();
    const messages = await this.prisma.message.findMany({
      where: {
        status: MessageStatus.PROD,
        isActive: true,
        OR: [{ state: null }, { state }],
        AND: [
          { OR: [{ startDate: null }, { startDate: { lte: now } }] },
          { OR: [{ endDate: null }, { endDate: { gte: now } }] },
        ],
      },
      orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }],
    });
    return messages;
  }
}

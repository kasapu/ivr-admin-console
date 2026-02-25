import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditCreateParams {
  entityType: string;
  entityId: string;
  action: string;
  before?: any;
  after?: any;
  actor: string;
  actorIp?: string;
  actorEmail?: string;
  environment?: string;
  changeNote?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: AuditCreateParams) {
    const diff = this.computeDiff(params.before, params.after);
    return this.prisma.auditLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        before: params.before || undefined,
        after: params.after || undefined,
        diff: diff || undefined,
        actor: params.actor,
        actorIp: params.actorIp,
        actorEmail: params.actorEmail,
        environment: params.environment || 'production',
        changeNote: params.changeNote,
      },
    });
  }

  private computeDiff(before: any, after: any): Record<string, { from: any; to: any }> | null {
    if (!before || !after) return null;
    const diff: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of allKeys) {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        diff[key] = { from: before[key], to: after[key] };
      }
    }
    return Object.keys(diff).length > 0 ? diff : null;
  }

  async findAll(query: {
    entityType?: string;
    entityId?: string;
    actor?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.entityType) where.entityType = query.entityType;
    if (query.entityId) where.entityId = query.entityId;
    if (query.actor) where.actor = { contains: query.actor, mode: 'insensitive' };
    if (query.action) where.action = query.action;
    if (query.from || query.to) {
      where.timestamp = {};
      if (query.from) where.timestamp.gte = new Date(query.from);
      if (query.to) where.timestamp.lte = new Date(query.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByEntity(entityType: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { entityType, entityId },
      orderBy: { timestamp: 'desc' },
    });
  }
}

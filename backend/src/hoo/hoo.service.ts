import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateHooDto } from './dto/create-hoo.dto';
import { HooType } from '@prisma/client';

@Injectable()
export class HooService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(dto: CreateHooDto, user: any, ip?: string) {
    // Validate queue exists
    const queue = await this.prisma.queue.findUnique({ where: { id: dto.queueId } });
    if (!queue) throw new NotFoundException(`Queue ${dto.queueId} not found`);

    // Check for overlapping REGULAR hours on same day
    if (dto.type === HooType.REGULAR && dto.dayOfWeek) {
      const existing = await this.prisma.hoursOfOperation.findFirst({
        where: {
          queueId: dto.queueId,
          dayOfWeek: dto.dayOfWeek,
          type: HooType.REGULAR,
          isActive: true,
          state: dto.state || null,
        },
      });
      if (existing) {
        throw new BadRequestException(
          `Regular hours already exist for ${dto.dayOfWeek} on queue ${queue.name}. Update the existing record instead.`,
        );
      }
    }

    const hoo = await this.prisma.hoursOfOperation.create({
      data: {
        ...dto,
        effectiveDate: dto.effectiveDate ? new Date(dto.effectiveDate) : undefined,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
        createdBy: user.email || user.username,
        version: 1,
      },
      include: { queue: true },
    });

    await this.prisma.hoursOfOperationVersion.create({
      data: {
        hooId: hoo.id,
        version: 1,
        snapshot: hoo as any,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'HoursOfOperation',
      entityId: hoo.id,
      action: 'CREATE',
      after: hoo,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: dto.changeNote,
    });

    return hoo;
  }

  async findAll(query: {
    queueId?: string;
    state?: string;
    type?: HooType;
    dayOfWeek?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 50, 200);
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };
    if (query.queueId) where.queueId = query.queueId;
    if (query.state !== undefined) where.state = query.state || null;
    if (query.type) where.type = query.type;
    if (query.dayOfWeek) where.dayOfWeek = query.dayOfWeek;

    const [data, total] = await Promise.all([
      this.prisma.hoursOfOperation.findMany({
        where,
        include: { queue: { select: { id: true, name: true, state: true, timezone: true } } },
        orderBy: [{ queueId: 'asc' }, { dayOfWeek: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.hoursOfOperation.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const hoo = await this.prisma.hoursOfOperation.findUnique({
      where: { id },
      include: {
        queue: true,
        versions: { orderBy: { version: 'desc' } },
      },
    });
    if (!hoo) throw new NotFoundException(`HOO ${id} not found`);
    return hoo;
  }

  async findByQueue(queueId: string, date?: Date) {
    const hoo = await this.prisma.hoursOfOperation.findMany({
      where: { queueId, isActive: true },
      orderBy: [{ type: 'asc' }, { dayOfWeek: 'asc' }],
    });
    return hoo;
  }

  async update(id: string, dto: Partial<CreateHooDto>, user: any, ip?: string) {
    const existing = await this.findOne(id);
    const newVersion = existing.version + 1;

    const updated = await this.prisma.hoursOfOperation.update({
      where: { id },
      data: {
        ...dto,
        effectiveDate: dto.effectiveDate ? new Date(dto.effectiveDate) : undefined,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
        version: newVersion,
        updatedBy: user.email || user.username,
      },
      include: { queue: true },
    });

    await this.prisma.hoursOfOperationVersion.create({
      data: {
        hooId: id,
        version: newVersion,
        snapshot: updated as any,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'HoursOfOperation',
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

  async rollback(id: string, targetVersion: number, user: any, ip?: string) {
    const existing = await this.findOne(id);
    const versionRecord = await this.prisma.hoursOfOperationVersion.findUnique({
      where: { hooId_version: { hooId: id, version: targetVersion } },
    });
    if (!versionRecord) throw new NotFoundException(`Version ${targetVersion} not found`);

    const snap = versionRecord.snapshot as any;
    const newVersion = existing.version + 1;

    const restored = await this.prisma.hoursOfOperation.update({
      where: { id },
      data: {
        openTime: snap.openTime,
        closeTime: snap.closeTime,
        dayOfWeek: snap.dayOfWeek,
        type: snap.type,
        isClosed: snap.isClosed,
        label: snap.label,
        timezone: snap.timezone,
        version: newVersion,
        updatedBy: user.email || user.username,
      },
    });

    await this.prisma.hoursOfOperationVersion.create({
      data: {
        hooId: id,
        version: newVersion,
        snapshot: restored as any,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'HoursOfOperation',
      entityId: id,
      action: 'ROLLBACK',
      before: existing,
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
    await this.prisma.hoursOfOperation.update({
      where: { id },
      data: { isActive: false, updatedBy: user.email || user.username },
    });
    await this.auditService.log({
      entityType: 'HoursOfOperation',
      entityId: id,
      action: 'DELETE',
      before: existing,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
    });
    return { success: true };
  }

  // Check if a queue is open at a given time
  async isOpen(queueId: string, datetime: Date, timezone: string): Promise<{ open: boolean; nextOpen?: string; currentHours?: any }> {
    const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const dayOfWeek = dayNames[datetime.getDay()];
    const timeStr = `${String(datetime.getHours()).padStart(2, '0')}:${String(datetime.getMinutes()).padStart(2, '0')}`;
    const dateOnly = new Date(datetime.getFullYear(), datetime.getMonth(), datetime.getDate());

    // Check holiday exceptions first
    const holiday = await this.prisma.hoursOfOperation.findFirst({
      where: {
        queueId,
        type: { in: ['HOLIDAY', 'SPECIAL'] },
        effectiveDate: dateOnly,
        isActive: true,
      },
    });

    if (holiday) {
      if (holiday.isClosed) return { open: false };
      const isOpen = holiday.openTime <= timeStr && timeStr < holiday.closeTime;
      return { open: isOpen, currentHours: holiday };
    }

    // Check regular hours
    const regular = await this.prisma.hoursOfOperation.findFirst({
      where: {
        queueId,
        type: HooType.REGULAR,
        dayOfWeek: dayOfWeek as any,
        isActive: true,
      },
    });

    if (!regular) return { open: false };
    if (regular.isClosed) return { open: false };

    const isOpen = regular.openTime <= timeStr && timeStr < regular.closeTime;
    return {
      open: isOpen,
      currentHours: regular,
      nextOpen: isOpen ? undefined : regular.openTime,
    };
  }
}

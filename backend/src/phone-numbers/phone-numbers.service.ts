import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreatePhoneNumberDto } from './dto/create-phone-number.dto';
import { PhoneCategory } from '@prisma/client';

@Injectable()
export class PhoneNumbersService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(dto: CreatePhoneNumberDto, user: any, ip?: string) {
    const phone = await this.prisma.phoneNumber.create({
      data: {
        ...dto,
        activeFrom: dto.activeFrom ? new Date(dto.activeFrom) : undefined,
        activeTo: dto.activeTo ? new Date(dto.activeTo) : undefined,
        createdBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'PhoneNumber',
      entityId: phone.id,
      action: 'CREATE',
      after: phone,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: dto.changeNote,
    });

    return phone;
  }

  async findAll(query: {
    category?: PhoneCategory;
    state?: string;
    isReadToCustomer?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };
    if (query.category) where.category = query.category;
    if (query.state !== undefined) where.state = query.state || null;
    if (query.isReadToCustomer !== undefined) where.isReadToCustomer = query.isReadToCustomer;
    if (query.search) {
      where.OR = [
        { label: { contains: query.search, mode: 'insensitive' } },
        { number: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.phoneNumber.findMany({
        where,
        orderBy: [{ category: 'asc' }, { state: 'asc' }, { label: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.phoneNumber.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const phone = await this.prisma.phoneNumber.findUnique({ where: { id } });
    if (!phone) throw new NotFoundException(`Phone number ${id} not found`);
    return phone;
  }

  async update(id: string, dto: Partial<CreatePhoneNumberDto>, user: any, ip?: string) {
    const existing = await this.findOne(id);
    const updated = await this.prisma.phoneNumber.update({
      where: { id },
      data: {
        ...dto,
        activeFrom: dto.activeFrom ? new Date(dto.activeFrom) : undefined,
        activeTo: dto.activeTo ? new Date(dto.activeTo) : undefined,
        updatedBy: user.email || user.username,
      },
    });

    await this.auditService.log({
      entityType: 'PhoneNumber',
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

  async remove(id: string, user: any, ip?: string) {
    const existing = await this.findOne(id);
    await this.prisma.phoneNumber.update({
      where: { id },
      data: { isActive: false, updatedBy: user.email || user.username },
    });
    await this.auditService.log({
      entityType: 'PhoneNumber',
      entityId: id,
      action: 'DELETE',
      before: existing,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
    });
    return { success: true };
  }

  async getActiveForState(state: string, category?: PhoneCategory) {
    const now = new Date();
    const where: any = {
      isActive: true,
      isReadToCustomer: true,
      OR: [{ state: null }, { state }],
      AND: [
        { OR: [{ activeFrom: null }, { activeFrom: { lte: now } }] },
        { OR: [{ activeTo: null }, { activeTo: { gte: now } }] },
      ],
    };
    if (category) where.category = category;
    return this.prisma.phoneNumber.findMany({
      where,
      orderBy: [{ category: 'asc' }, { state: 'asc' }],
    });
  }
}

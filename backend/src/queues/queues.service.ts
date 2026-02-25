import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export class CreateQueueDto {
  name: string;
  description?: string;
  state?: string;
  timezone?: string;
}

@Injectable()
export class QueuesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateQueueDto, user: any) {
    return this.prisma.queue.create({
      data: { ...dto, createdBy: user.email || user.username },
    });
  }

  async findAll(query: { state?: string; search?: string }) {
    const where: any = { isActive: true };
    if (query.state !== undefined) where.state = query.state || null;
    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }
    return this.prisma.queue.findMany({ where, orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const q = await this.prisma.queue.findUnique({ where: { id }, include: { hoursOfOperation: { where: { isActive: true } } } });
    if (!q) throw new NotFoundException(`Queue ${id} not found`);
    return q;
  }

  async update(id: string, dto: Partial<CreateQueueDto>, user: any) {
    return this.prisma.queue.update({ where: { id }, data: { ...dto } });
  }

  async remove(id: string) {
    return this.prisma.queue.update({ where: { id }, data: { isActive: false } });
  }
}

import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ApprovalStatus } from '@prisma/client';

@Injectable()
export class ApprovalsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async requestApproval(dto: {
    entityType: string;
    entityId: string;
    fromStatus: string;
    toStatus: string;
    notes?: string;
  }, user: any, ip?: string) {
    // Check if there's already a pending request
    const existing = await this.prisma.approvalRequest.findFirst({
      where: { entityType: dto.entityType, entityId: dto.entityId, status: ApprovalStatus.PENDING },
    });

    if (existing) {
      throw new BadRequestException('There is already a pending approval request for this entity');
    }

    const approval = await this.prisma.approvalRequest.create({
      data: {
        ...dto,
        requestedBy: user.email || user.username,
        status: ApprovalStatus.PENDING,
      },
    });

    await this.auditService.log({
      entityType: dto.entityType,
      entityId: dto.entityId,
      action: 'APPROVAL_REQUESTED',
      after: approval,
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: `Approval requested: ${dto.fromStatus} -> ${dto.toStatus}. ${dto.notes || ''}`,
    });

    return approval;
  }

  async approve(id: string, notes: string, user: any, ip?: string) {
    const approval = await this.prisma.approvalRequest.findUnique({ where: { id } });
    if (!approval) throw new NotFoundException(`Approval request ${id} not found`);
    if (approval.status !== ApprovalStatus.PENDING) {
      throw new BadRequestException(`Approval request is already ${approval.status}`);
    }

    // Check user has approver role
    const roles: string[] = user.roles || [];
    const canApprove = roles.some((r) => ['ivr-admin', 'ivr-approver'].includes(r));
    if (!canApprove) throw new ForbiddenException('Only Admins and Approvers can approve requests');

    const updated = await this.prisma.approvalRequest.update({
      where: { id },
      data: {
        status: ApprovalStatus.APPROVED,
        approvedBy: user.email || user.username,
        notes: notes ? `${approval.notes || ''}\nApproval note: ${notes}` : approval.notes,
      },
    });

    await this.auditService.log({
      entityType: approval.entityType,
      entityId: approval.entityId,
      action: 'APPROVAL_APPROVED',
      before: { status: 'PENDING' },
      after: { status: 'APPROVED', approvedBy: user.email },
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: notes,
    });

    return updated;
  }

  async reject(id: string, reason: string, user: any, ip?: string) {
    const approval = await this.prisma.approvalRequest.findUnique({ where: { id } });
    if (!approval) throw new NotFoundException(`Approval request ${id} not found`);
    if (approval.status !== ApprovalStatus.PENDING) {
      throw new BadRequestException(`Approval request is already ${approval.status}`);
    }

    const roles: string[] = user.roles || [];
    const canApprove = roles.some((r) => ['ivr-admin', 'ivr-approver'].includes(r));
    if (!canApprove) throw new ForbiddenException('Only Admins and Approvers can reject requests');

    const updated = await this.prisma.approvalRequest.update({
      where: { id },
      data: {
        status: ApprovalStatus.REJECTED,
        approvedBy: user.email || user.username,
        rejectReason: reason,
      },
    });

    await this.auditService.log({
      entityType: approval.entityType,
      entityId: approval.entityId,
      action: 'APPROVAL_REJECTED',
      before: { status: 'PENDING' },
      after: { status: 'REJECTED', rejectedBy: user.email, reason },
      actor: user.email || user.username,
      actorEmail: user.email,
      actorIp: ip,
      changeNote: `Rejected: ${reason}`,
    });

    return updated;
  }

  async findAll(query: { status?: ApprovalStatus; entityType?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.entityType) where.entityType = query.entityType;

    const [data, total] = await Promise.all([
      this.prisma.approvalRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.approvalRequest.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const approval = await this.prisma.approvalRequest.findUnique({ where: { id } });
    if (!approval) throw new NotFoundException(`Approval request ${id} not found`);
    return approval;
  }
}

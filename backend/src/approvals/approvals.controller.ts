import { Controller, Get, Post, Body, Param, Query, UseGuards, Request, Ip } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ApprovalsService } from './approvals.service';
import { Roles, IvrRole } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalStatus } from '@prisma/client';

class RequestApprovalDto {
  @ApiProperty() @IsString() entityType: string;
  @ApiProperty() @IsString() entityId: string;
  @ApiProperty() @IsString() fromStatus: string;
  @ApiProperty() @IsString() toStatus: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

class ApproveDto {
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

class RejectDto {
  @ApiProperty() @IsString() reason: string;
}

@ApiTags('approvals')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('approvals')
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Post()
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Request approval for promotion' })
  requestApproval(@Body() dto: RequestApprovalDto, @Request() req, @Ip() ip: string) {
    return this.approvalsService.requestApproval(dto, req.user, ip);
  }

  @Get()
  @ApiOperation({ summary: 'List approval requests' })
  findAll(@Query() query: any) {
    return this.approvalsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get approval request by ID' })
  findOne(@Param('id') id: string) {
    return this.approvalsService.findOne(id);
  }

  @Post(':id/approve')
  @Roles(IvrRole.ADMIN, IvrRole.APPROVER)
  @ApiOperation({ summary: 'Approve a request' })
  approve(@Param('id') id: string, @Body() dto: ApproveDto, @Request() req, @Ip() ip: string) {
    return this.approvalsService.approve(id, dto.notes || '', req.user, ip);
  }

  @Post(':id/reject')
  @Roles(IvrRole.ADMIN, IvrRole.APPROVER)
  @ApiOperation({ summary: 'Reject a request' })
  reject(@Param('id') id: string, @Body() dto: RejectDto, @Request() req, @Ip() ip: string) {
    return this.approvalsService.reject(id, dto.reason, req.user, ip);
  }
}

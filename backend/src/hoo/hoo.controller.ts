import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Ip } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { HooService } from './hoo.service';
import { CreateHooDto } from './dto/create-hoo.dto';
import { Roles, IvrRole } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('hours-of-operation')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('hoo')
export class HooController {
  constructor(private readonly hooService: HooService) {}

  @Post()
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Create hours of operation entry' })
  create(@Body() dto: CreateHooDto, @Request() req, @Ip() ip: string) {
    return this.hooService.create(dto, req.user, ip);
  }

  @Get()
  @ApiOperation({ summary: 'List hours of operation' })
  findAll(@Query() query: any) {
    return this.hooService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get HOO entry by ID' })
  findOne(@Param('id') id: string) {
    return this.hooService.findOne(id);
  }

  @Get('queue/:queueId')
  @ApiOperation({ summary: 'Get all HOO for a specific queue' })
  findByQueue(@Param('queueId') queueId: string) {
    return this.hooService.findByQueue(queueId);
  }

  @Put(':id')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Update HOO entry' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateHooDto>, @Request() req, @Ip() ip: string) {
    return this.hooService.update(id, dto, req.user, ip);
  }

  @Post(':id/rollback')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Rollback HOO to previous version' })
  rollback(@Param('id') id: string, @Body() body: { targetVersion: number }, @Request() req, @Ip() ip: string) {
    return this.hooService.rollback(id, body.targetVersion, req.user, ip);
  }

  @Delete(':id')
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete HOO entry' })
  remove(@Param('id') id: string, @Request() req, @Ip() ip: string) {
    return this.hooService.remove(id, req.user, ip);
  }
}

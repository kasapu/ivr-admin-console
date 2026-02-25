import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { QueuesService, CreateQueueDto } from './queues.service';
import { Roles, IvrRole } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('queues')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('queues')
export class QueuesController {
  constructor(private readonly queuesService: QueuesService) {}

  @Post()
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Create a queue' })
  create(@Body() dto: CreateQueueDto, @Request() req) {
    return this.queuesService.create(dto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'List queues' })
  findAll(@Query() query: any) {
    return this.queuesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get queue by ID' })
  findOne(@Param('id') id: string) {
    return this.queuesService.findOne(id);
  }

  @Put(':id')
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Update queue' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateQueueDto>, @Request() req) {
    return this.queuesService.update(id, dto, req.user);
  }

  @Delete(':id')
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Deactivate queue' })
  remove(@Param('id') id: string) {
    return this.queuesService.remove(id);
  }
}

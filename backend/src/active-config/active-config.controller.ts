import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ActiveConfigService } from './active-config.service';

@ApiTags('active-config')
@Controller('active-config')
export class ActiveConfigController {
  constructor(private readonly activeConfigService: ActiveConfigService) {}

  @Get()
  @ApiOperation({
    summary: 'Get effective IVR configuration for a given state/queue/time',
    description: 'Returns active message, HOO status, and phone numbers. This is the endpoint IVR systems call.',
  })
  @ApiQuery({ name: 'state', required: true, example: 'CA' })
  @ApiQuery({ name: 'queueId', required: false })
  @ApiQuery({ name: 'datetime', required: false, description: 'ISO8601 datetime. Defaults to now.' })
  @ApiQuery({ name: 'timezone', required: false, example: 'America/Los_Angeles' })
  getActiveConfig(
    @Query('state') state: string,
    @Query('queueId') queueId?: string,
    @Query('datetime') datetime?: string,
    @Query('timezone') timezone?: string,
  ) {
    return this.activeConfigService.getActiveConfig({ state, queueId, datetime, timezone });
  }

  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  health() {
    return this.activeConfigService.healthCheck();
  }
}

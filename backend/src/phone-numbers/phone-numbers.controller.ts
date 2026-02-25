import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Ip } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PhoneNumbersService } from './phone-numbers.service';
import { CreatePhoneNumberDto } from './dto/create-phone-number.dto';
import { Roles, IvrRole } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('phone-numbers')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('phone-numbers')
export class PhoneNumbersController {
  constructor(private readonly phoneNumbersService: PhoneNumbersService) {}

  @Post()
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Create a phone number' })
  create(@Body() dto: CreatePhoneNumberDto, @Request() req, @Ip() ip: string) {
    return this.phoneNumbersService.create(dto, req.user, ip);
  }

  @Get()
  @ApiOperation({ summary: 'List phone numbers' })
  findAll(@Query() query: any) {
    return this.phoneNumbersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get phone number by ID' })
  findOne(@Param('id') id: string) {
    return this.phoneNumbersService.findOne(id);
  }

  @Put(':id')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Update phone number' })
  update(@Param('id') id: string, @Body() dto: Partial<CreatePhoneNumberDto>, @Request() req, @Ip() ip: string) {
    return this.phoneNumbersService.update(id, dto, req.user, ip);
  }

  @Delete(':id')
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete phone number' })
  remove(@Param('id') id: string, @Request() req, @Ip() ip: string) {
    return this.phoneNumbersService.remove(id, req.user, ip);
  }
}

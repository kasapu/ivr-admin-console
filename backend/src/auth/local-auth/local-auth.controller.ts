import { Controller, Post, Body, Get, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { LocalAuthService } from './local-auth.service';

class LoginDto {
  @IsString() username: string;
  @IsString() password: string;
}

@ApiTags('auth')
@Controller('auth')
export class LocalAuthController {
  constructor(private readonly localAuthService: LocalAuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login with username and password (local auth mode)' })
  @ApiBody({ type: LoginDto })
  async login(@Body() dto: LoginDto) {
    return this.localAuthService.login(dto.username, dto.password);
  }

  @Get('users')
  @ApiOperation({ summary: 'List available demo users (usernames only)' })
  getUsers() {
    return this.localAuthService.getUsers().map((u) => ({
      username: u.username,
      name: u.name,
      role: u.roles[0],
    }));
  }

  @Get('me')
  @ApiOperation({ summary: 'Health/ping for auth module' })
  ping() {
    return { authMode: 'local', status: 'ok' };
  }
}

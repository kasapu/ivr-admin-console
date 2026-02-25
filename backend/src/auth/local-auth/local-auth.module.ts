import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { LocalAuthService } from './local-auth.service';
import { LocalAuthController } from './local-auth.controller';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'ivr-admin-local-secret-change-in-prod',
      signOptions: { expiresIn: '8h' },
    }),
  ],
  controllers: [LocalAuthController],
  providers: [LocalAuthService],
  exports: [LocalAuthService, JwtModule],
})
export class LocalAuthModule {}

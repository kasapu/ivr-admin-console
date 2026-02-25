import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { LocalAuthModule } from './local-auth/local-auth.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    LocalAuthModule,
  ],
  providers: [JwtStrategy],
  exports: [PassportModule, LocalAuthModule],
})
export class AuthModule {}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@nestjs/config';

/**
 * Dual-mode JWT strategy:
 *   AUTH_MODE=local     → validates tokens signed with JWT_SECRET (local auth, no Keycloak needed)
 *   AUTH_MODE=keycloak  → validates tokens from Keycloak JWKS endpoint (enterprise mode)
 *
 * Default is "local" so the app runs on Railway/cloud without Keycloak.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    const authMode = configService.get('AUTH_MODE') || 'local';

    if (authMode === 'keycloak') {
      const keycloakUrl = configService.get('KEYCLOAK_URL') || 'http://localhost:8080';
      const realm = configService.get('KEYCLOAK_REALM') || 'ivr-realm';
      super({
        secretOrKeyProvider: passportJwtSecret({
          cache: true,
          rateLimit: true,
          jwksRequestsPerMinute: 5,
          jwksUri: `${keycloakUrl}/realms/${realm}/protocol/openid-connect/certs`,
        }),
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        audience: configService.get('KEYCLOAK_CLIENT_ID') || 'ivr-backend',
        issuer: `${keycloakUrl}/realms/${realm}`,
        algorithms: ['RS256'],
        ignoreExpiration: false,
      });
    } else {
      // Local mode: simple symmetric JWT
      super({
        secretOrKey: configService.get('JWT_SECRET') || 'ivr-admin-local-secret-change-in-prod',
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        ignoreExpiration: false,
      });
    }
  }

  async validate(payload: any) {
    if (!payload.sub) {
      throw new UnauthorizedException('Invalid token: missing sub');
    }

    const roles: string[] = [
      ...(payload.realm_access?.roles || []),
      ...(payload.resource_access?.['ivr-backend']?.roles || []),
      ...(payload.resource_access?.['ivr-frontend']?.roles || []),
    ].filter((r) => r.startsWith('ivr-'));

    return {
      id: payload.sub,
      email: payload.email || payload.preferred_username,
      name: payload.name || payload.preferred_username,
      username: payload.preferred_username,
      roles,
    };
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@nestjs/config';

/**
 * Build Passport-JWT strategy options before super() is called.
 * TypeScript TS2401: super() must be the first statement in a constructor
 * that has parameter properties, so option-building is extracted here.
 */
function buildStrategyOptions(cs: ConfigService) {
  const authMode = cs.get<string>('AUTH_MODE') || 'local';

  if (authMode === 'keycloak') {
    const keycloakUrl = cs.get<string>('KEYCLOAK_URL') || 'http://localhost:8080';
    const realm = cs.get<string>('KEYCLOAK_REALM') || 'ivr-realm';
    return {
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${keycloakUrl}/realms/${realm}/protocol/openid-connect/certs`,
      }),
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      audience: cs.get<string>('KEYCLOAK_CLIENT_ID') || 'ivr-backend',
      issuer: `${keycloakUrl}/realms/${realm}`,
      algorithms: ['RS256'],
      ignoreExpiration: false,
    };
  }

  // Default: local symmetric JWT — no Keycloak required
  return {
    secretOrKey: cs.get<string>('JWT_SECRET') || 'ivr-admin-local-secret-change-in-prod',
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    ignoreExpiration: false,
  };
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super(buildStrategyOptions(configService));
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

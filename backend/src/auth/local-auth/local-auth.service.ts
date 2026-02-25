import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface LocalUser {
  username: string;
  email: string;
  name: string;
  roles: string[];
}

// Hardcoded demo users – replace with a database in production
const DEMO_USERS: Record<string, { password: string } & LocalUser> = {
  admin: {
    username: 'admin',
    email: 'admin@company.com',
    name: 'System Admin',
    password: 'admin123',
    roles: ['ivr-admin'],
  },
  editor: {
    username: 'editor',
    email: 'editor@company.com',
    name: 'Business Editor',
    password: 'editor123',
    roles: ['ivr-editor'],
  },
  approver: {
    username: 'approver',
    email: 'approver@company.com',
    name: 'Content Approver',
    password: 'approver123',
    roles: ['ivr-approver'],
  },
  viewer: {
    username: 'viewer',
    email: 'viewer@company.com',
    name: 'Read Only',
    password: 'viewer123',
    roles: ['ivr-readonly'],
  },
};

@Injectable()
export class LocalAuthService {
  constructor(private jwtService: JwtService) {}

  async login(username: string, password: string): Promise<{ access_token: string; user: LocalUser }> {
    const user = DEMO_USERS[username.toLowerCase()];
    if (!user || user.password !== password) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const payload = {
      sub: `local-${user.username}`,
      preferred_username: user.username,
      email: user.email,
      name: user.name,
      realm_access: { roles: user.roles },
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        username: user.username,
        email: user.email,
        name: user.name,
        roles: user.roles,
      },
    };
  }

  getUsers(): Omit<LocalUser, 'password'>[] {
    return Object.values(DEMO_USERS).map(({ password, ...u }) => u);
  }
}

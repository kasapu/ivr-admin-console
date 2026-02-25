import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock keycloak
vi.mock('../auth/keycloak', () => ({
  default: {
    init: vi.fn().mockResolvedValue(true),
    token: 'mock-token',
    tokenParsed: {
      sub: 'test-user-id',
      email: 'test@test.com',
      preferred_username: 'testuser',
      name: 'Test User',
      realm_access: { roles: ['ivr-admin'] },
    },
    updateToken: vi.fn().mockResolvedValue(false),
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

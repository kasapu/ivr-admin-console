import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export enum IvrRole {
  ADMIN = 'ivr-admin',
  EDITOR = 'ivr-editor',
  APPROVER = 'ivr-approver',
  READONLY = 'ivr-readonly',
}

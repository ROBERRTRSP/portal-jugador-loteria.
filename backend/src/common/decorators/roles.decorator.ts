import { SetMetadata } from '@nestjs/common';
import { RoleSlug } from '../enums/role.enum';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: RoleSlug[]) => SetMetadata(ROLES_KEY, roles);

import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { Permission } from '../constants/permissions';
import { JwtPayload } from '../decorators/current-user.decorator';
import { RoleSlug } from '../enums/role.enum';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPermissions?.length) return true;

    const { user } = context.switchToHttp().getRequest() as { user: JwtPayload };
    if (!user) {
      throw new ForbiddenException('No autorizado');
    }
    if (user.roleSlug === RoleSlug.ADMIN) return true;
    // TODO: load permissions from RolePermission and check requiredPermissions
    throw new ForbiddenException('No tiene permisos suficientes para esta acción');
  }
}

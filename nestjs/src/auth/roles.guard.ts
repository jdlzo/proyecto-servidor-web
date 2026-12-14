import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { normalizeRole, Role } from './role.enum.js';
import { ROLES_KEY } from './roles.decorator.js';
import { AuthenticatedUser } from './jwt-auth.guard.js';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
        const user = request.user;

        const userRole = normalizeRole(user?.rol);
        if (!userRole || !requiredRoles.includes(userRole)) {
            throw new ForbiddenException('No tienes permisos para ejecutar esta acción');
        }

        return true;
    }
}

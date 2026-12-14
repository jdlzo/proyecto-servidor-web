import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';
import { Role } from './role.enum.js';

function createContext(user?: { sub: number; cedula: string; rol?: string }): ExecutionContext {
    return {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;
}

function createGuard(requiredRoles?: Role[]) {
    const reflector = {
        getAllAndOverride: vi.fn().mockReturnValue(requiredRoles),
    } as unknown as Reflector;
    return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
    it('permite el acceso cuando la ruta no declara roles', () => {
        const guard = createGuard(undefined);
        expect(guard.canActivate(createContext())).toBe(true);
    });

    it('permite el acceso cuando el rol del usuario está autorizado', () => {
        const guard = createGuard([Role.ADMIN]);
        expect(guard.canActivate(createContext({ sub: 1, cedula: '1234567890', rol: Role.ADMIN }))).toBe(true);
    });

    it('normaliza mayúsculas y alias de rol antes de autorizar', () => {
        const guard = createGuard([Role.ESTUDIANTE]);
        expect(guard.canActivate(createContext({
            sub: 1,
            cedula: '1234567890',
            rol: 'Estudiante',
        }))).toBe(true);
    });

    it('rechaza con 403 cuando el rol no está autorizado', () => {
        const guard = createGuard([Role.ADMIN]);
        expect(() => guard.canActivate(createContext({ sub: 1, cedula: '1234567890', rol: Role.ESTUDIANTE })))
            .toThrow(ForbiddenException);
    });

    it('rechaza con 403 cuando no hay usuario autenticado', () => {
        const guard = createGuard([Role.ADMIN]);
        expect(() => guard.canActivate(createContext(undefined))).toThrow(ForbiddenException);
    });
});

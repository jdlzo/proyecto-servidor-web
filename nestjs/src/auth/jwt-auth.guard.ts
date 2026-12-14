import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { normalizeRole, Role } from './role.enum.js';

export interface AuthenticatedUser {
    sub: number;
    cedula: string;
    rol?: Role | string | null;
    rolid?: number | null;
}

interface AuthenticatedRequest {
    headers: { authorization?: string };
    user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const [scheme, token, ...extra] = (request.headers.authorization ?? '').split(' ');

        if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
            throw new UnauthorizedException('Se requiere un token Bearer');
        }

        let payload: AuthenticatedUser;
        try {
            payload = await this.jwtService.verifyAsync<AuthenticatedUser>(token);
        } catch {
            throw new UnauthorizedException('Token inválido o expirado');
        }

        if (typeof payload.sub !== 'number' || typeof payload.cedula !== 'string') {
            throw new UnauthorizedException('Token inválido');
        }

        const role = normalizeRole(payload.rol);
        request.user = role ? { ...payload, rol: role } : payload;
        return true;
    }
}

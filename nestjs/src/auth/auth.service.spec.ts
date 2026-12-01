import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import { usuario } from '../usuario/entities/usuario.entity.js';
import { rol } from '../rol/entities/rol.entity.js';
import { AuthService } from './auth.service.js';

const registerDto = {
    cedula: '1234567890',
    nombreuser: 'Ana',
    apellido: 'Perez',
    contrasena: 'clave-segura',
    cargo: 'Estudiante',
};

function createAuthService() {
    const users = {
        findOneBy: vi.fn(),
        create: vi.fn((value) => value),
        save: vi.fn(async (value) => ({ ...value, id: 7 })),
        createQueryBuilder: vi.fn(),
    } as unknown as Repository<usuario>;
    const roles = {
        findOneBy: vi.fn(),
    } as unknown as Repository<rol>;
    const jwtService = {
        signAsync: vi.fn().mockResolvedValue('signed-token'),
    } as unknown as JwtService;

    return { service: new AuthService(users, roles, jwtService), users, roles, jwtService };
}

function mockLoginQuery(users: Repository<usuario>, result: unknown) {
    const queryBuilder = {
        addSelect: vi.fn().mockReturnThis(),
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(result),
    };
    vi.mocked(users.createQueryBuilder).mockReturnValue(queryBuilder as never);
}

describe('AuthService', () => {
    it('asigna el rol ESTUDIANTE, oculta la contraseña y firma el token con el rol', async () => {
        const { service, users, roles, jwtService } = createAuthService();
        vi.mocked(users.findOneBy).mockResolvedValue(null);
        vi.mocked(roles.findOneBy).mockResolvedValue({ id: 3, nombre: 'ESTUDIANTE' } as rol);

        const response = await service.register(registerDto);
        const savedUser = vi.mocked(users.save).mock.calls[0][0] as usuario;

        expect(await bcrypt.compare(registerDto.contrasena, savedUser.contrasena)).toBe(true);
        expect(response.user).not.toHaveProperty('contrasena');
        expect(response.user.rolid).toBe(3);
        expect(response.user.rol).toBe('ESTUDIANTE');
        expect(response.accessToken).toBe('signed-token');
        expect(jwtService.signAsync).toHaveBeenCalledWith(
            expect.objectContaining({ rol: 'ESTUDIANTE', rolid: 3 }),
        );
    });

    it('rechaza el registro cuando la cédula ya existe', async () => {
        const { service, users } = createAuthService();
        vi.mocked(users.findOneBy).mockResolvedValue({ id: 1 } as usuario);

        await expect(service.register(registerDto)).rejects.toBeInstanceOf(ConflictException);
        expect(users.save).not.toHaveBeenCalled();
    });

    it('rechaza credenciales inválidas', async () => {
        const { service, users } = createAuthService();
        mockLoginQuery(users, null);

        await expect(service.login({ cedula: registerDto.cedula, contrasena: 'incorrecta' }))
            .rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rechaza el login de un usuario deshabilitado aunque la contraseña sea correcta', async () => {
        const { service, users } = createAuthService();
        const contrasena = await bcrypt.hash('clave-segura', 4);
        mockLoginQuery(users, { id: 7, cedula: registerDto.cedula, estado: false, contrasena, rol: null });

        await expect(service.login({ cedula: registerDto.cedula, contrasena: 'clave-segura' }))
            .rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('incluye el rol del usuario en el token al iniciar sesión', async () => {
        const { service, users, jwtService } = createAuthService();
        const contrasena = await bcrypt.hash('clave-segura', 4);
        mockLoginQuery(users, {
            id: 9,
            cedula: registerDto.cedula,
            nombreuser: 'Ana',
            apellido: 'Perez',
            cargo: 'Docente',
            estado: true,
            rolid: 2,
            horarioid: null,
            contrasena,
            rol: { id: 2, nombre: 'DOCENTE' },
        });

        const response = await service.login({ cedula: registerDto.cedula, contrasena: 'clave-segura' });

        expect(response.user.rol).toBe('DOCENTE');
        expect(jwtService.signAsync).toHaveBeenCalledWith(
            expect.objectContaining({ sub: 9, rol: 'DOCENTE', rolid: 2 }),
        );
    });
});

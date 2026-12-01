import { ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { usuario } from './entities/usuario.entity.js';
import { UsuarioService } from './usuario.service.js';
import { Role } from '../auth/role.enum.js';

const estudiante = { sub: 5, cedula: '1234567890', rol: Role.ESTUDIANTE };
const admin = { sub: 1, cedula: '1111111111', rol: Role.ADMIN };

function createService() {
    const repository = {
        findOneBy: vi.fn(),
        save: vi.fn(async (value) => value),
        remove: vi.fn(),
    } as unknown as Repository<usuario>;
    return { service: new UsuarioService(repository), repository };
}

describe('UsuarioService', () => {
    it('impide que un usuario modifique a otro', async () => {
        const { service } = createService();

        await expect(service.update(2, { nombreuser: 'X' }, estudiante)).rejects.toBeInstanceOf(
            ForbiddenException,
        );
    });

    it('ignora cambios de rol/estado/cargo cuando el usuario edita su propio perfil', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({
            id: 5,
            cedula: '1234567890',
            nombreuser: 'Ana',
            cargo: 'Estudiante',
            estado: true,
            rolid: 3,
        } as usuario);

        const result = await service.update(
            5,
            { nombreuser: 'Ana María', rolid: 1, estado: false, cargo: 'Admin' },
            estudiante,
        );

        expect(result.nombreuser).toBe('Ana María');
        expect(result.rolid).toBe(3);
        expect(result.estado).toBe(true);
        expect(result.cargo).toBe('Estudiante');
    });

    it('permite al administrador cambiar el rol de un usuario', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({
            id: 5,
            cedula: '1234567890',
            nombreuser: 'Ana',
            cargo: 'Estudiante',
            estado: true,
            rolid: 3,
        } as usuario);

        const result = await service.update(5, { rolid: 2 }, admin);

        expect(result.rolid).toBe(2);
    });
});

import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

function createService() {
    const repository = {
        find: vi.fn(),
        findOneBy: vi.fn(),
        create: vi.fn((value) => value),
        save: vi.fn(async (value) => value),
        remove: vi.fn(),
    } as unknown as Repository<rol>;
    return { service: new RolService(repository), repository };
}

describe('RolService', () => {
    it('lanza NotFoundException cuando el rol no existe', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue(null);

        await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('crea y persiste un rol', async () => {
        const { service, repository } = createService();

        const result = await service.create({ nombre: 'DOCENTE' });

        expect(repository.create).toHaveBeenCalledWith({ nombre: 'DOCENTE' });
        expect(result).toEqual({ nombre: 'DOCENTE' });
    });

    it('actualiza un rol existente', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({ id: 2, nombre: 'DOCENTE' } as rol);

        const result = await service.update(2, { nombre: 'PROFESOR' });

        expect(result.nombre).toBe('PROFESOR');
        expect(repository.save).toHaveBeenCalled();
    });
});

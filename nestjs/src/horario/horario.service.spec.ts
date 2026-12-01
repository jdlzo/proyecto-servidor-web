import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { horario } from './entities/horario.entity.js';
import { HorarioService } from './horario.service.js';

function createService() {
    const repository = {
        find: vi.fn(),
        findOne: vi.fn(),
        create: vi.fn((value) => value),
        save: vi.fn(async (value) => value),
        remove: vi.fn(),
    } as unknown as Repository<horario>;
    return { service: new HorarioService(repository), repository };
}

describe('HorarioService', () => {
    it('lanza NotFoundException cuando el horario no existe', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOne).mockResolvedValue(null);

        await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('aplica los filtros de búsqueda', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.find).mockResolvedValue([]);

        await service.findAll({ hora_entrada: '08:00', tolerancia: 10 });

        expect(repository.find).toHaveBeenCalledWith({
            where: { hora_entrada: '08:00', tolerancia: 10 },
        });
    });

    it('crea y persiste un horario', async () => {
        const { service, repository } = createService();

        const result = await service.create({ hora_entrada: '08:00', hora_salida: '17:00', tolerancia: 10 });

        expect(repository.save).toHaveBeenCalled();
        expect(result).toEqual({ hora_entrada: '08:00', hora_salida: '17:00', tolerancia: 10 });
    });
});

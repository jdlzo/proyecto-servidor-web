import { ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { justificante } from './entities/justificante.entity.js';
import { JustificanteService } from './justificante.service.js';
import { Role } from '../auth/role.enum.js';

const estudiante = { sub: 5, cedula: '1234567890', rol: Role.ESTUDIANTE };
const docente = { sub: 2, cedula: '0987654321', rol: Role.DOCENTE };
const admin = { sub: 1, cedula: '1111111111', rol: Role.ADMIN };

function createService() {
    const repository = {
        find: vi.fn(),
        findOneBy: vi.fn(),
        create: vi.fn((value) => value),
        save: vi.fn(async (value) => ({ ...value, id: 1 })),
        remove: vi.fn(),
    } as unknown as Repository<justificante>;
    return { service: new JustificanteService(repository), repository };
}

describe('JustificanteService', () => {
    it('fuerza el propietario y el estado PENDIENTE al crear como estudiante', async () => {
        const { service, repository } = createService();

        await service.create(
            { motivo: 'Cita médica', fecha: '2026-11-15', usuarioid: 99 },
            estudiante,
        );

        expect(repository.create).toHaveBeenCalledWith(
            expect.objectContaining({ usuarioid: 5, estado: 'PENDIENTE' }),
        );
    });

    it('restringe la consulta a los justificantes propios para no-staff', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.find).mockResolvedValue([]);

        await service.findAll({ usuarioid: 99 }, estudiante);

        expect(repository.find).toHaveBeenCalledWith(
            expect.objectContaining({ where: { usuarioid: 5 } }),
        );
    });

    it('impide que un usuario modifique un justificante ajeno', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({ id: 1, usuarioid: 2 } as justificante);

        await expect(service.update(1, { motivo: 'x' }, estudiante)).rejects.toBeInstanceOf(
            ForbiddenException,
        );
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('permite a un docente aprobar el justificante cambiando su estado', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({
            id: 1,
            usuarioid: 5,
            estado: 'PENDIENTE',
        } as justificante);

        const result = await service.update(1, { estado: 'APROBADO' }, docente);

        expect(result.estado).toBe('APROBADO');
        expect(repository.save).toHaveBeenCalled();
    });

    it('impide que ADMIN apruebe o rechace justificantes', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({
            id: 1,
            usuarioid: 5,
            estado: 'PENDIENTE',
        } as justificante);

        await expect(service.update(1, { estado: 'APROBADO' }, admin)).rejects.toBeInstanceOf(
            ForbiddenException,
        );
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('impide que un estudiante elimine un justificante ajeno', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({ id: 1, usuarioid: 2 } as justificante);

        await expect(service.remove(1, estudiante)).rejects.toBeInstanceOf(ForbiddenException);
        expect(repository.remove).not.toHaveBeenCalled();
    });

    it('permite a un administrador eliminar cualquier justificante', async () => {
        const { service, repository } = createService();
        vi.mocked(repository.findOneBy).mockResolvedValue({ id: 1, usuarioid: 2 } as justificante);

        await service.remove(1, admin);

        expect(repository.remove).toHaveBeenCalled();
    });
});

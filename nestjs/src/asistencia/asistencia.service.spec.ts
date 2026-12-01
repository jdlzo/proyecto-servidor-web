import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { asistencia } from './entities/asistencia.entity.js';
import { FilterAsistenciaDto } from './dto/asistencia.dto.js';
import { AsistenciaService } from './asistencia.service.js';
import { Role } from '../auth/role.enum.js';

describe('AsistenciaService', () => {
    it('aplica filtros, paginación, orden y metadatos de paginación', async () => {
        const findAndCount = vi.fn().mockResolvedValue([[], 11]);
        const repository = { findAndCount } as unknown as Repository<asistencia>;
        const service = new AsistenciaService(repository);
        const filters = Object.assign(new FilterAsistenciaDto(), {
            usuarioid: 3,
            fecha: '2026-10-11',
            estado: 'FALTA',
            page: 2,
            limit: 5,
            sortBy: 'fecha',
            sortOrder: 'ASC',
        });

        const result = await service.findAll(filters);

        expect(findAndCount).toHaveBeenCalledWith({
            where: { usuarioid: 3, fecha: '2026-10-11', estado: 'FALTA' },
            skip: 5,
            take: 5,
            order: { fecha: 'ASC' },
        });
        expect(result).toEqual({
            data: [],
            meta: {
                page: 2,
                limit: 5,
                totalItems: 11,
                totalPages: 3,
                hasNextPage: true,
                hasPreviousPage: true,
                sortBy: 'fecha',
                sortOrder: 'ASC',
            },
        });
    });

    it('restringe la consulta al propio usuario cuando no es staff', async () => {
        const findAndCount = vi.fn().mockResolvedValue([[], 0]);
        const repository = { findAndCount } as unknown as Repository<asistencia>;
        const service = new AsistenciaService(repository);

        await service.findAll({ usuarioid: 99 } as FilterAsistenciaDto, {
            sub: 7,
            cedula: '1234567890',
            rol: Role.ESTUDIANTE,
        });

        expect(findAndCount).toHaveBeenCalledWith(
            expect.objectContaining({ where: { usuarioid: 7 } }),
        );
    });

    it('lanza NotFoundException cuando la asistencia no existe', async () => {
        const repository = { findOne: vi.fn().mockResolvedValue(null) } as unknown as Repository<asistencia>;
        const service = new AsistenciaService(repository);

        await expect(service.findOne(123)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza ConflictException al registrar una asistencia duplicada', async () => {
        const repository = {
            create: vi.fn((value) => value),
            save: vi.fn().mockRejectedValue({ code: '23505' }),
        } as unknown as Repository<asistencia>;
        const service = new AsistenciaService(repository);

        await expect(
            service.create({
                usuarioid: 3,
                fecha: '2026-11-15',
                hora_entrada: '08:00',
                hora_salida: '17:00',
                estado: 'A_TIEMPO',
            }),
        ).rejects.toBeInstanceOf(ConflictException);
    });

    it('lanza NotFoundException al actualizar una asistencia inexistente', async () => {
        const repository = { findOne: vi.fn().mockResolvedValue(null) } as unknown as Repository<asistencia>;
        const service = new AsistenciaService(repository);

        await expect(service.update(999, { estado: 'FALTA' })).rejects.toBeInstanceOf(
            NotFoundException,
        );
    });
});

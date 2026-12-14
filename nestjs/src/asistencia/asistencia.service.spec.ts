import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { asistencia } from './entities/asistencia.entity.js';
import { FilterAsistenciaDto } from './dto/asistencia.dto.js';
import { AsistenciaService } from './asistencia.service.js';
import { Role } from '../auth/role.enum.js';
import { usuario } from '../usuario/entities/usuario.entity.js';

function createService(
    repository: Repository<asistencia>,
    userRepository: Partial<Repository<usuario>> = {},
) {
    return new AsistenciaService(
        repository,
        userRepository as Repository<usuario>,
    );
}

function createAttendanceRepository(result: [asistencia[], number] = [[], 0]) {
    const query = {
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        take: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getManyAndCount: vi.fn().mockResolvedValue(result),
    };
    const repository = {
        createQueryBuilder: vi.fn().mockReturnValue(query),
    } as unknown as Repository<asistencia>;
    return { repository, query };
}

describe('AsistenciaService', () => {
    it('aplica filtros, paginación, orden y metadatos de paginación', async () => {
        const { repository, query } = createAttendanceRepository([[], 11]);
        const service = createService(repository);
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

        expect(query.leftJoinAndSelect).toHaveBeenNthCalledWith(
            1,
            'asistencia.usuario',
            'usuario',
        );
        expect(query.leftJoinAndSelect).toHaveBeenNthCalledWith(2, 'usuario.rol', 'rol');
        expect(query.andWhere).toHaveBeenNthCalledWith(
            1,
            'asistencia.usuarioid = :filterUsuarioId',
            { filterUsuarioId: 3 },
        );
        expect(query.andWhere).toHaveBeenNthCalledWith(
            2,
            'asistencia.fecha = :fecha',
            { fecha: '2026-10-11' },
        );
        expect(query.andWhere).toHaveBeenNthCalledWith(
            3,
            'asistencia.estado = :estado',
            { estado: 'FALTA' },
        );
        expect(query.skip).toHaveBeenCalledWith(5);
        expect(query.take).toHaveBeenCalledWith(5);
        expect(query.orderBy).toHaveBeenCalledWith('asistencia.fecha', 'ASC');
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
        const { repository, query } = createAttendanceRepository();
        const service = createService(repository);

        await service.findAll({ usuarioid: 99 } as FilterAsistenciaDto, {
            sub: 7,
            cedula: '1234567890',
            rol: Role.ESTUDIANTE,
        });

        expect(query.andWhere).toHaveBeenCalledWith(
            'asistencia.usuarioid = :currentUserId',
            { currentUserId: 7 },
        );
    });

    it('limita ADMIN a asistencias de docentes', async () => {
        const { repository, query } = createAttendanceRepository();
        const service = createService(repository);

        await service.findAll({} as FilterAsistenciaDto, {
            sub: 1,
            cedula: '1111111111',
            rol: Role.ADMIN,
        });

        expect(query.andWhere).toHaveBeenCalledWith(
            'UPPER(rol.nombre) IN (:...allowedRoles)',
            { allowedRoles: ['DOCENTE'] },
        );
    });

    it('limita DOCENTE a estudiantes y su propia asistencia', async () => {
        const { repository, query } = createAttendanceRepository();
        const service = createService(repository);

        await service.findAll({} as FilterAsistenciaDto, {
            sub: 2,
            cedula: '2222222222',
            rol: Role.DOCENTE,
        });

        expect(query.andWhere).toHaveBeenCalledWith(
            '(asistencia.usuarioid = :currentUserId OR UPPER(rol.nombre) = :studentRole)',
            { currentUserId: 2, studentRole: Role.ESTUDIANTE },
        );
    });

    it('lanza NotFoundException cuando la asistencia no existe', async () => {
        const repository = { findOne: vi.fn().mockResolvedValue(null) } as unknown as Repository<asistencia>;
        const service = createService(repository);

        await expect(service.findOne(123)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza ConflictException al registrar una asistencia duplicada', async () => {
        const repository = {
            create: vi.fn((value) => value),
            save: vi.fn().mockRejectedValue({ code: '23505' }),
        } as unknown as Repository<asistencia>;
        const service = createService(repository, {
            findOne: vi.fn().mockResolvedValue({
                id: 3,
                rol: { nombre: Role.DOCENTE },
            }),
        });

        await expect(
            service.create({
                usuarioid: 3,
                fecha: '2026-11-15',
                hora_entrada: '08:00',
                hora_salida: '17:00',
                estado: 'A_TIEMPO',
            }, {
                sub: 1,
                cedula: '1111111111',
                rol: Role.ADMIN,
            }),
        ).rejects.toBeInstanceOf(ConflictException);
    });

    it('impide que ADMIN cree asistencias de estudiantes', async () => {
        const repository = { create: vi.fn(), save: vi.fn() } as unknown as Repository<asistencia>;
        const service = createService(repository, {
            findOne: vi.fn().mockResolvedValue({
                id: 3,
                rol: { nombre: Role.ESTUDIANTE },
            }),
        });

        await expect(service.create({
            usuarioid: 3,
            fecha: '2026-11-15',
            hora_entrada: '08:00',
            hora_salida: '17:00',
            estado: 'A_TIEMPO',
        }, {
            sub: 1,
            cedula: '1111111111',
            rol: Role.ADMIN,
        })).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('marca la asistencia para el usuario autenticado sin aceptar datos del cliente', async () => {
        const create = vi.fn((value) => value);
        const save = vi.fn().mockImplementation(async (value) => value);
        const findUser = vi.fn().mockResolvedValue({
            id: 7,
            horario: { hora_entrada: '08:00:00', tolerancia: 10 },
        });
        const repository = { create, save } as unknown as Repository<asistencia>;
        const service = createService(repository, { findOne: findUser });

        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 10, 15, 8, 11, 0));
        try {
            const marked = await service.markAttendance({
                sub: 7,
                cedula: '1234567890',
                rol: Role.ESTUDIANTE,
            });

            expect(findUser).toHaveBeenCalledWith({
                where: { id: 7 },
                relations: { horario: true },
            });
            expect(create).toHaveBeenCalledWith({
                usuarioid: 7,
                fecha: '2026-11-15',
                hora_entrada: '08:11:00',
                hora_salida: null,
                estado: 'ATRASO',
            });
            expect(marked.usuarioid).toBe(7);
        } finally {
            vi.useRealTimers();
        }
    });

    it('convierte asistencia repetida del día en conflicto', async () => {
        const repository = {
            create: vi.fn((value) => value),
            save: vi.fn().mockRejectedValue({ code: '23505' }),
        } as unknown as Repository<asistencia>;
        const service = createService(repository, {
            findOne: vi.fn().mockResolvedValue({ id: 7, horario: null }),
        });

        await expect(
            service.markAttendance({
                sub: 7,
                cedula: '1234567890',
                rol: Role.ESTUDIANTE,
            }),
        ).rejects.toBeInstanceOf(ConflictException);
    });

    it('lanza NotFoundException al actualizar una asistencia inexistente', async () => {
        const repository = { findOne: vi.fn().mockResolvedValue(null) } as unknown as Repository<asistencia>;
        const service = createService(repository);

        await expect(service.update(999, { estado: 'FALTA' }, {
            sub: 1,
            cedula: '1111111111',
            rol: Role.ADMIN,
        })).rejects.toBeInstanceOf(NotFoundException);
    });
});

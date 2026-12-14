import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { asistencia } from './entities/asistencia.entity.js';
import { CreateAsistenciaDto, UpdateAsistenciaDto, FilterAsistenciaDto } from './dto/asistencia.dto.js';
import { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { normalizeRole, Role } from '../auth/role.enum.js';
import { usuario } from '../usuario/entities/usuario.entity.js';
import { horario } from '../horario/entities/horario.entity.js';

@Injectable()
export class AsistenciaService {
    constructor(
        @InjectRepository(asistencia)
        private readonly asistenciaRepository: Repository<asistencia>,
        @InjectRepository(usuario)
        private readonly usuarioRepository: Repository<usuario>,
    ) {}

    async findAll(filters: FilterAsistenciaDto, user?: AuthenticatedUser) {
        const role = normalizeRole(user?.rol);
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 10;
        const sortBy = filters.sortBy ?? 'fecha';
        const sortOrder = filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

        const query = this.asistenciaRepository
            .createQueryBuilder('asistencia')
            .leftJoinAndSelect('asistencia.usuario', 'usuario')
            .leftJoinAndSelect('usuario.rol', 'rol');

        if (role === Role.ADMIN) {
            query.andWhere('UPPER(rol.nombre) IN (:...allowedRoles)', {
                allowedRoles: ['DOCENTE'],
            });
        } else if (role === Role.DOCENTE && user) {
            query.andWhere(
                '(asistencia.usuarioid = :currentUserId OR UPPER(rol.nombre) = :studentRole)',
                { currentUserId: user.sub, studentRole: Role.ESTUDIANTE },
            );
        } else if (role === Role.ESTUDIANTE && user) {
            query.andWhere('asistencia.usuarioid = :currentUserId', {
                currentUserId: user.sub,
            });
        } else if (user) {
            query.andWhere('asistencia.usuarioid = :currentUserId', {
                currentUserId: user.sub,
            });
        }

        if (filters.usuarioid !== undefined && role !== Role.ESTUDIANTE) {
            query.andWhere('asistencia.usuarioid = :filterUsuarioId', {
                filterUsuarioId: filters.usuarioid,
            });
        }
        if (filters.fecha) {
            query.andWhere('asistencia.fecha = :fecha', { fecha: filters.fecha });
        }
        if (filters.estado) {
            query.andWhere('asistencia.estado = :estado', { estado: filters.estado });
        }

        const [data, totalItems] = await query
            .skip((page - 1) * limit)
            .take(limit)
            .orderBy(`asistencia.${sortBy}`, sortOrder)
            .getManyAndCount();

        const totalPages = Math.ceil(totalItems / limit);

        return {
            data,
            meta: {
                page,
                limit,
                totalItems,
                totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
                sortBy,
                sortOrder,
            },
        };
    }

    private canViewAttendance(registro: asistencia, user: AuthenticatedUser): boolean {
        const role = normalizeRole(user.rol);
        const ownerRole = normalizeRole(registro.usuario?.rol?.nombre);
        if (role === Role.ADMIN) return ownerRole === Role.DOCENTE;
        if (role === Role.DOCENTE) {
            return registro.usuarioid === user.sub || ownerRole === Role.ESTUDIANTE;
        }
        return role === Role.ESTUDIANTE && registro.usuarioid === user.sub;
    }

    async findOne(id: number, user?: AuthenticatedUser): Promise<asistencia> {
        const registro = await this.asistenciaRepository.findOne({
            where: { id },
            relations: { usuario: { rol: true } },
        });
        
        if (!registro) {
            throw new NotFoundException('Asistencia no encontrada');
        }
        if (user && !this.canViewAttendance(registro, user)) {
            throw new ForbiddenException('No tienes permiso para consultar esta asistencia');
        }
        
        return registro;
    }

    async create(dto: CreateAsistenciaDto, user: AuthenticatedUser): Promise<asistencia> {
        const targetUser = await this.usuarioRepository.findOne({
            where: { id: dto.usuarioid },
            relations: { rol: true },
        });
        if (!targetUser) {
            throw new NotFoundException('Usuario de la asistencia no encontrado');
        }

        const actorRole = normalizeRole(user.rol);
        const targetRole = normalizeRole(targetUser.rol?.nombre);
        const canCreate =
            (actorRole === Role.ADMIN && targetRole === Role.DOCENTE)
            || (actorRole === Role.DOCENTE && targetRole === Role.ESTUDIANTE);
        if (!canCreate) {
            throw new ForbiddenException('Solo puedes registrar asistencias del grupo que te corresponde');
        }

        try {
            const nuevaAsistencia = this.asistenciaRepository.create(dto);
            return await this.asistenciaRepository.save(nuevaAsistencia);
        } catch (error: any) {
            if (error.code === '23505') {
                throw new ConflictException('El usuario ya tiene asistencia registrada en esta fecha');
            }
            throw new BadRequestException('Error al crear la asistencia');
        }
    }

    async markAttendance(user: AuthenticatedUser): Promise<asistencia> {
        const usuarioAutenticado = await this.usuarioRepository.findOne({
            where: { id: user.sub },
            relations: { horario: true },
        });
        if (!usuarioAutenticado) {
            throw new NotFoundException('Usuario autenticado no encontrado');
        }

        const now = new Date();
        const date = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, '0'),
            String(now.getDate()).padStart(2, '0'),
        ].join('-');
        const time = [
            String(now.getHours()).padStart(2, '0'),
            String(now.getMinutes()).padStart(2, '0'),
            String(now.getSeconds()).padStart(2, '0'),
        ].join(':');
        const estado = this.getAttendanceStatus(now, usuarioAutenticado.horario);

        const nuevaAsistencia = this.asistenciaRepository.create({
            usuarioid: user.sub,
            fecha: date,
            hora_entrada: time,
            hora_salida: null,
            estado,
        });

        try {
            return await this.asistenciaRepository.save(nuevaAsistencia);
        } catch (error) {
            if (
                typeof error === 'object'
                && error !== null
                && 'code' in error
                && error.code === '23505'
            ) {
                throw new ConflictException('Ya registraste tu asistencia hoy');
            }
            throw error;
        }
    }

    private getAttendanceStatus(now: Date, schedule?: horario | null): string {
        if (!schedule) return 'A_TIEMPO';

        const [scheduledHour, scheduledMinute] = schedule.hora_entrada
            .split(':')
            .map(Number);
        const scheduledMinutes = scheduledHour * 60 + scheduledMinute + (schedule.tolerancia ?? 0);
        const markedMinutes = now.getHours() * 60 + now.getMinutes();

        return markedMinutes > scheduledMinutes ? 'ATRASO' : 'A_TIEMPO';
    }

    async update(id: number, dto: UpdateAsistenciaDto, user: AuthenticatedUser): Promise<asistencia> {
        const registro = await this.findOne(id, user);
        
        Object.assign(registro, dto);

        try {
            return await this.asistenciaRepository.save(registro);
        } catch (error: any) {
            if (error.code === '23505') {
                throw new ConflictException('Conflicto de fecha y usuario en la actualización');
            }
            throw new BadRequestException('Error al actualizar la asistencia');
        }
    }

    async remove(id: number, user: AuthenticatedUser): Promise<asistencia> {
        const registro = await this.findOne(id, user);
        return await this.asistenciaRepository.remove(registro);
    }
}
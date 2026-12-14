import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { justificante } from './entities/justificante.entity.js';
import {
    CreateJustificanteDto,
    FilterJustificanteDto,
    UpdateJustificanteDto,
} from './dto/justificante.dto.js';
import { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/role.enum.js';

@Injectable()
export class JustificanteService {
    constructor(@InjectRepository(justificante) private readonly justificante: Repository<justificante>) {}

    private isStaff(user: AuthenticatedUser): boolean {
        return user.rol === Role.ADMIN || user.rol === Role.DOCENTE;
    }

    async findAll(filters: FilterJustificanteDto = {}, user?: AuthenticatedUser) {
        const where: FindOptionsWhere<justificante> = {};

        if (user && !this.isStaff(user)) {
            where.usuarioid = user.sub;
        } else if (filters.usuarioid !== undefined) {
            where.usuarioid = filters.usuarioid;
        }

        if (filters.estado) {
            where.estado = filters.estado;
        }

        return this.justificante.find({ where, order: { enviado_en: 'DESC' } });
    }

    async findOne(id: number, user?: AuthenticatedUser): Promise<justificante> {
        const registro = await this.justificante.findOneBy({ id: Number(id) });
        if (!registro) {
            throw new NotFoundException(`Justificante ${id} no encontrado`);
        }
        if (user && !this.isStaff(user) && registro.usuarioid !== user.sub) {
            throw new ForbiddenException('Solo puedes acceder a tus propios justificantes');
        }
        return registro;
    }

    async create(dto: CreateJustificanteDto, user: AuthenticatedUser): Promise<justificante> {
        const usuarioid = this.isStaff(user) && dto.usuarioid ? dto.usuarioid : user.sub;

        const nuevo = this.justificante.create({
            usuarioid,
            motivo: dto.motivo,
            fecha: dto.fecha,
            evidencia: dto.evidencia ?? null,
            estado: 'PENDIENTE',
        });

        return this.justificante.save(nuevo);
    }

    async update(id: number, dto: UpdateJustificanteDto, user: AuthenticatedUser): Promise<justificante> {
        const registro = await this.findOne(id, user);
        if (dto.estado !== undefined && user.rol !== Role.DOCENTE) {
            throw new ForbiddenException('Solo un docente puede revisar justificantes');
        }

        const changes: Partial<justificante> = {
            motivo: dto.motivo,
            fecha: dto.fecha,
            evidencia: dto.evidencia,
        };

        if (user.rol === Role.DOCENTE) {
            changes.estado = dto.estado;
        }

        Object.keys(changes).forEach((key) => {
            if (changes[key as keyof justificante] === undefined) {
                delete changes[key as keyof justificante];
            }
        });

        Object.assign(registro, changes);
        return this.justificante.save(registro);
    }

    async remove(id: number, user: AuthenticatedUser) {
        const registro = await this.findOne(id, user);
        if (!this.isStaff(user) && registro.usuarioid !== user.sub) {
            throw new ForbiddenException('Solo puedes eliminar tus propios justificantes');
        }
        await this.justificante.remove(registro);
        return registro;
    }
}

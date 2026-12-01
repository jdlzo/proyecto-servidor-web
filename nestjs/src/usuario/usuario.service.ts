import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto.js';
import { usuario } from './entities/usuario.entity.js';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/role.enum.js';

@Injectable()
export class UsuarioService {
    constructor(@InjectRepository(usuario) private readonly usuario: Repository<usuario>) {}

    findAll(id?: number) {
        return this.usuario.find({ where: id ? { id } : {} });
    }

    async findOne(id: number): Promise<usuario> {
        const usuario = await this.usuario.findOneBy({ id: Number(id) });
        if (!usuario) throw new NotFoundException(`Usuario ${id} no encontrado`);
        return usuario;
    }

    async create(dto: CreateUsuarioDto) {
        const newUser = this.usuario.create({
            ...dto,
            contrasena: await bcrypt.hash(dto.contrasena, 12),
        });
        return this.toPublicUser(await this.usuario.save(newUser));
    }

    async update(id: number, dto: UpdateUsuarioDto, user: AuthenticatedUser) {
        const isAdmin = user.rol === Role.ADMIN;
        if (!isAdmin && user.sub !== id) {
            throw new ForbiddenException('Solo puedes modificar tu propio usuario');
        }

        const existing = await this.findOne(id);
        const updates: Partial<usuario> = { ...dto };

        if (!isAdmin) {
            delete updates.rolid;
            delete updates.estado;
            delete updates.cargo;
        }

        if (updates.contrasena) {
            updates.contrasena = await bcrypt.hash(updates.contrasena, 12);
        }

        Object.assign(existing, updates);
        return this.toPublicUser(await this.usuario.save(existing));
    }

    async remove(id: number) {
        const usuario = await this.findOne(id);
        await this.usuario.remove(usuario);
        return this.toPublicUser(usuario);
    }

    private toPublicUser(user: usuario) {
        return {
            id: user.id,
            cedula: user.cedula,
            nombreuser: user.nombreuser,
            apellido: user.apellido,
            cargo: user.cargo,
            estado: user.estado,
            rolid: user.rolid,
            horarioid: user.horarioid,
        };
    }
}

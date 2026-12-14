import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import bcrypt from 'bcryptjs';
import { usuario } from '../usuario/entities/usuario.entity.js';
import { rol } from '../rol/entities/rol.entity.js';
import { RegisterDto } from './dto/auth.dto.js';
import { LoginDto } from './dto/auth.dto.js';
import { normalizeRole, Role } from './role.enum.js';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(usuario) private readonly users: Repository<usuario>,
        @InjectRepository(rol) private readonly roles: Repository<rol>,
        private readonly jwtService: JwtService,
    ) {}

    async register(dto: RegisterDto) {
        const existingUser = await this.users.findOneBy({ cedula: dto.cedula });
        if (existingUser) {
            throw new ConflictException('Ya existe una cuenta con esa cédula');
        }

        const defaultRole = await this.roles.findOneBy({ nombre: Role.ESTUDIANTE });
        if (!defaultRole) {
            throw new ForbiddenException('El rol ESTUDIANTE no está configurado');
        }

        const user = this.users.create({
            ...dto,
            contrasena: await bcrypt.hash(dto.contrasena, 12),
            estado: true,
            rolid: defaultRole.id,
            horarioid: dto.horarioid ?? null,
        });
        const savedUser = await this.users.save(user);

        return this.createAuthResponse(savedUser, defaultRole.nombre);
    }

    async login(dto: LoginDto) {
        const user = await this.users
            .createQueryBuilder('user')
            .addSelect('user.contrasena')
            .leftJoinAndSelect('user.rol', 'rol')
            .where('user.cedula = :cedula', { cedula: dto.cedula })
            .getOne();

        if (!user || !user.estado || !(await bcrypt.compare(dto.contrasena, user.contrasena))) {
            throw new UnauthorizedException('Cédula o contraseña incorrectas');
        }

        return this.createAuthResponse(user, user.rol?.nombre ?? null);
    }

    private async createAuthResponse(user: usuario, rolNombre: string | null) {
        const role = normalizeRole(rolNombre);
        if (!role) {
            throw new ForbiddenException('La cuenta no tiene un rol válido asignado');
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id,
            cedula: user.cedula,
            rol: role,
            rolid: user.rolid,
        });

        return {
            accessToken,
            tokenType: 'Bearer',
            expiresIn: '1h',
            user: {
                id: user.id,
                cedula: user.cedula,
                nombreuser: user.nombreuser,
                apellido: user.apellido,
                cargo: user.cargo,
                estado: user.estado,
                rolid: user.rolid,
                rol: role,
                horarioid: user.horarioid,
            },
        };
    }
}

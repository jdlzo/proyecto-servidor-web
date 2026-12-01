import {
    Controller,
    Get,
    Post,
    Patch,
    Body,
    Param,
    Delete,
    ParseIntPipe,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UsuarioService } from './usuario.service.js';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/role.enum.js';
import { CurrentUser } from '../auth/current-user.decorator.js';

@ApiTags('Usuarios')
@ApiBearerAuth('bearer')
@Controller('usuario')
export class UsuarioController {
    constructor(private readonly UsuarioService: UsuarioService) {}

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.DOCENTE)
    @ApiOperation({ summary: 'Listar usuarios (ADMIN, DOCENTE)' })
    @ApiResponse({ status: 200, description: 'Listado de usuarios' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    findAll() {
        return this.UsuarioService.findAll();
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtener un usuario por id' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Usuario encontrado' })
    @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.UsuarioService.findOne(id);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Crear usuario (ADMIN)' })
    @ApiResponse({ status: 201, description: 'Usuario creado' })
    @ApiResponse({ status: 400, description: 'Datos inválidos' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    create(@Body() dto: CreateUsuarioDto) {
        return this.UsuarioService.create(dto);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.DOCENTE, Role.ESTUDIANTE)
    @ApiOperation({ summary: 'Actualizar usuario (ADMIN o el propio usuario)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Usuario actualizado' })
    @ApiResponse({ status: 403, description: 'No puedes modificar otro usuario' })
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateUsuarioDto,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.UsuarioService.update(id, dto, user);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Eliminar usuario (ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Usuario eliminado' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.UsuarioService.remove(id);
    }
}

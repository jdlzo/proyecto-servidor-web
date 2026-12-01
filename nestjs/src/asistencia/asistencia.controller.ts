import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Query,
    Body,
    Param,
    ParseIntPipe,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AsistenciaService } from './asistencia.service.js';
import {
    CreateAsistenciaDto,
    FilterAsistenciaDto,
    UpdateAsistenciaDto,
} from './dto/asistencia.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/role.enum.js';
import { CurrentUser } from '../auth/current-user.decorator.js';

@ApiTags('Asistencias')
@ApiBearerAuth('bearer')
@Controller('asistencia')
export class AsistenciaController {
    constructor(private readonly asistenciaService: AsistenciaService) {}

    @Get()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Listar asistencias con filtros y paginación' })
    @ApiQuery({ name: 'usuarioid', required: false, example: 3 })
    @ApiQuery({ name: 'fecha', required: false, example: '2026-11-15' })
    @ApiQuery({ name: 'estado', required: false, enum: ['A_TIEMPO', 'ATRASO', 'FALTA', 'JUSTIFICADO'] })
    @ApiQuery({ name: 'page', required: false, example: 1 })
    @ApiQuery({ name: 'limit', required: false, example: 10 })
    @ApiQuery({ name: 'sortBy', required: false, example: 'fecha' })
    @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] })
    @ApiResponse({ status: 200, description: 'Listado paginado de asistencias' })
    findAll(@Query() filters: FilterAsistenciaDto, @CurrentUser() user: AuthenticatedUser) {
        return this.asistenciaService.findAll(filters, user);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtener una asistencia por id' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Asistencia encontrada' })
    @ApiResponse({ status: 404, description: 'Asistencia no encontrada' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.asistenciaService.findOne(id);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.DOCENTE)
    @ApiOperation({ summary: 'Registrar asistencia (ADMIN, DOCENTE)' })
    @ApiResponse({ status: 201, description: 'Asistencia creada' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    @ApiResponse({ status: 409, description: 'Ya existe asistencia para ese usuario y fecha' })
    create(@Body() dto: CreateAsistenciaDto) {
        return this.asistenciaService.create(dto);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.DOCENTE)
    @ApiOperation({ summary: 'Actualizar asistencia (ADMIN, DOCENTE)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Asistencia actualizada' })
    update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAsistenciaDto) {
        return this.asistenciaService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.DOCENTE)
    @ApiOperation({ summary: 'Eliminar asistencia (ADMIN, DOCENTE)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Asistencia eliminada' })
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.asistenciaService.remove(id);
    }
}

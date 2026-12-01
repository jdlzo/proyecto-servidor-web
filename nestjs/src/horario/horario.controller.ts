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
    Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HorarioService } from './horario.service.js';
import { CreateHorarioDto, FilterHorarioDto, UpdateHorarioDto } from './dto/horario.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/role.enum.js';

@ApiTags('Horarios')
@ApiBearerAuth('bearer')
@Controller('horario')
export class HorarioController {
    constructor(private readonly horarioService: HorarioService) {}

    @Get()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Listar horarios con filtros opcionales' })
    @ApiQuery({ name: 'hora_entrada', required: false, example: '08:00' })
    @ApiQuery({ name: 'hora_salida', required: false, example: '17:00' })
    @ApiQuery({ name: 'tolerancia', required: false, example: 10 })
    @ApiResponse({ status: 200, description: 'Listado de horarios' })
    findAll(@Query() filters: FilterHorarioDto) {
        return this.horarioService.findAll(filters);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtener un horario por id' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Horario encontrado' })
    @ApiResponse({ status: 404, description: 'Horario no encontrado' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.horarioService.findOne(id);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Crear horario (ADMIN)' })
    @ApiResponse({ status: 201, description: 'Horario creado' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    create(@Body() dto: CreateHorarioDto) {
        return this.horarioService.create(dto);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Actualizar horario (ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Horario actualizado' })
    update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateHorarioDto) {
        return this.horarioService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Eliminar horario (ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Horario eliminado' })
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.horarioService.remove(id);
    }
}

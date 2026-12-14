import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    ParseIntPipe,
    UseGuards,
    Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JustificanteService } from './justificante.service.js';
import {
    CreateJustificanteDto,
    FilterJustificanteDto,
    UpdateJustificanteDto,
} from './dto/justificante.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';

@ApiTags('Justificantes')
@ApiBearerAuth('bearer')
@Controller('justificante')
export class justificanteController {
    constructor(private readonly justificanteService: JustificanteService) {}

    @Get()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Listar justificantes visibles para el usuario autenticado' })
    @ApiResponse({ status: 200, description: 'Listado de justificantes' })
    @ApiResponse({ status: 401, description: 'No autenticado' })
    findAll(@Query() filters: FilterJustificanteDto, @CurrentUser() user: AuthenticatedUser) {
        return this.justificanteService.findAll(filters, user);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtener un justificante por id' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Justificante encontrado' })
    @ApiResponse({ status: 403, description: 'El justificante no pertenece al usuario' })
    @ApiResponse({ status: 404, description: 'Justificante no encontrado' })
    findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
        return this.justificanteService.findOne(id, user);
    }

    @Post()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Crear un justificante' })
    @ApiResponse({ status: 201, description: 'Justificante creado' })
    @ApiResponse({ status: 400, description: 'Datos inválidos' })
    create(@Body() dto: CreateJustificanteDto, @CurrentUser() user: AuthenticatedUser) {
        return this.justificanteService.create(dto, user);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Actualizar un justificante (dueño; solo DOCENTE puede revisar el estado)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Justificante actualizado' })
    @ApiResponse({ status: 403, description: 'Sin permisos sobre el justificante' })
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateJustificanteDto,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.justificanteService.update(id, dto, user);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Eliminar un justificante (dueño o ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Justificante eliminado' })
    @ApiResponse({ status: 403, description: 'Sin permisos sobre el justificante' })
    remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
        return this.justificanteService.remove(id, user);
    }
}

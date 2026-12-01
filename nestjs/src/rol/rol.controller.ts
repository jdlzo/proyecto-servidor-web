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
import { RolService } from './rol.service.js';
import { CreateRolDto } from './dto/rol.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/role.enum.js';

@ApiTags('Roles')
@ApiBearerAuth('bearer')
@Controller('rol')
export class RolController {
    constructor(private readonly RolService: RolService) {}

    @Get()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Listar roles' })
    @ApiResponse({ status: 200, description: 'Listado de roles' })
    findAll() {
        return this.RolService.findAll();
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtener un rol por id' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Rol encontrado' })
    @ApiResponse({ status: 404, description: 'Rol no encontrado' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.RolService.findOne(id);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Crear rol (ADMIN)' })
    @ApiResponse({ status: 201, description: 'Rol creado' })
    @ApiResponse({ status: 403, description: 'Rol sin permisos' })
    create(@Body() dto: CreateRolDto) {
        return this.RolService.create(dto);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Actualizar rol (ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Rol actualizado' })
    update(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateRolDto) {
        return this.RolService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Eliminar rol (ADMIN)' })
    @ApiParam({ name: 'id', example: 1 })
    @ApiResponse({ status: 200, description: 'Rol eliminado' })
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.RolService.remove(id);
    }
}

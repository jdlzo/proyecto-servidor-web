import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsistenciaController } from './asistencia.controller.js';
import { AsistenciaService } from './asistencia.service.js';
import { asistencia } from './entities/asistencia.entity.js';
import { usuario } from '../usuario/entities/usuario.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Module({
    imports: [TypeOrmModule.forFeature([asistencia, usuario]), AuthModule],
    controllers: [AsistenciaController],
    providers: [AsistenciaService, JwtAuthGuard, RolesGuard]
})
export class AsistenciaModule {}

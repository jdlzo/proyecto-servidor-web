import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HorarioController } from './horario.controller.js';
import { HorarioService } from './horario.service.js';
import { horario } from './entities/horario.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([horario]), AuthModule],
  controllers: [HorarioController],
  providers: [HorarioService, JwtAuthGuard, RolesGuard]
})
export class HorarioModule {}

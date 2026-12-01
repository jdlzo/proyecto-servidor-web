import { IsInt, IsNotEmpty, IsDateString, IsString, MaxLength, Matches, IsOptional, Min, Max, IsIn } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const ESTADOS_ASISTENCIA = ['A_TIEMPO', 'ATRASO', 'FALTA', 'JUSTIFICADO'] as const;

export class CreateAsistenciaDto {
    @ApiProperty({ example: 3, description: 'ID del usuario' })
    @IsInt()
    @IsNotEmpty()
    usuarioid: number;

    @ApiProperty({ example: '2026-11-15', description: 'Fecha de la asistencia (YYYY-MM-DD)' })
    @IsDateString()
    @IsNotEmpty()
    fecha: string;

    @ApiProperty({ example: '08:00', description: 'Hora de entrada' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/, {})
    hora_entrada: string;

    @ApiProperty({ example: '17:00', description: 'Hora de salida' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/, {})
    hora_salida: string;

    @ApiProperty({ enum: ESTADOS_ASISTENCIA, example: 'A_TIEMPO' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    estado: string;
}

export class UpdateAsistenciaDto extends PartialType(CreateAsistenciaDto) {}

export class FilterAsistenciaDto {
    @ApiPropertyOptional({ example: 3 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    usuarioid?: number;

    @ApiPropertyOptional({ example: '2026-11-15' })
    @IsOptional()
    @IsDateString()
    fecha?: string;

    @ApiPropertyOptional({ enum: ESTADOS_ASISTENCIA, example: 'A_TIEMPO' })
    @IsOptional()
    @IsIn(ESTADOS_ASISTENCIA)
    estado?: string;

    @ApiPropertyOptional({ example: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page = 1;

    @ApiPropertyOptional({ example: 10 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit = 10;

    @ApiPropertyOptional({ example: 'fecha' })
    @IsOptional()
    @IsIn(['id', 'usuarioid', 'fecha', 'hora_entrada', 'hora_salida', 'estado'])
    sortBy = 'fecha';

    @ApiPropertyOptional({ enum: ['ASC', 'DESC'], example: 'DESC' })
    @IsOptional()
    @Transform(({ value }) => typeof value === 'string' ? value.toUpperCase() : value)
    @IsIn(['ASC', 'DESC'])
    sortOrder = 'DESC';
}

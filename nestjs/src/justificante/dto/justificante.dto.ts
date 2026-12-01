import { IsInt, IsString, IsNotEmpty, IsOptional, Matches, Min, IsIn } from 'class-validator';
import { Transform } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const ESTADOS_JUSTIFICANTE = ['PENDIENTE', 'APROBADO', 'RECHAZADO'] as const;

export class CreateJustificanteDto {
    @ApiProperty({ example: 'Cita médica', description: 'Motivo del justificante' })
    @IsNotEmpty({ message: 'El motivo es obligatorio' })
    @IsString({ message: 'El motivo debe ser una cadena de texto' })
    motivo: string;

    @ApiProperty({ example: '2026-11-15', description: 'Fecha del justificante (YYYY-MM-DD)' })
    @IsNotEmpty({ message: 'La fecha es obligatoria' })
    @IsString({ message: 'La fecha debe ser texto' })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato YYYY-MM-DD' })
    fecha: string;

    @ApiPropertyOptional({ example: 'https://evidencias/certificado.pdf', description: 'URL o referencia del archivo' })
    @IsOptional()
    @IsString({ message: 'La evidencia debe ser una cadena de texto o URL' })
    evidencia?: string;

    @ApiPropertyOptional({ example: 3, description: 'ID del usuario. Los no administradores solo pueden crear los suyos.' })
    @IsOptional()
    @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
    @IsInt({ message: 'El ID de usuario debe ser un número entero' })
    @Min(1, { message: 'El ID de usuario debe ser mayor a 0' })
    usuarioid?: number;
}

export class UpdateJustificanteDto extends PartialType(CreateJustificanteDto) {
    @ApiPropertyOptional({ enum: ESTADOS_JUSTIFICANTE, example: 'APROBADO', description: 'Solo ADMIN/DOCENTE pueden cambiar el estado' })
    @IsOptional()
    @IsIn(ESTADOS_JUSTIFICANTE, { message: 'Estado de justificante inválido' })
    estado?: string;
}

export class FilterJustificanteDto {
    @ApiPropertyOptional({ example: 3 })
    @IsOptional()
    @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
    @IsInt()
    @Min(1)
    usuarioid?: number;

    @ApiPropertyOptional({ enum: ESTADOS_JUSTIFICANTE, example: 'PENDIENTE' })
    @IsOptional()
    @IsIn(ESTADOS_JUSTIFICANTE)
    estado?: string;
}

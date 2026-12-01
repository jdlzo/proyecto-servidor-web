import { IsInt, IsString, IsNotEmpty, IsOptional, Matches, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateHorarioDto {
    @ApiProperty({ example: '08:00', description: 'Hora de entrada (HH:MM)' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    hora_entrada: string;

    @ApiProperty({ example: '17:00', description: 'Hora de salida (HH:MM)' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    hora_salida: string;

    @ApiProperty({ example: 10, description: 'Minutos de tolerancia' })
    @IsInt()
    @IsNotEmpty()
    @Min(0)
    tolerancia: number;
}

export class UpdateHorarioDto extends PartialType(CreateHorarioDto) {}

export class FilterHorarioDto {
    @ApiPropertyOptional({ example: '08:00' })
    @IsOptional()
    @IsString()
    hora_entrada?: string;

    @ApiPropertyOptional({ example: '17:00' })
    @IsOptional()
    @IsString()
    hora_salida?: string;

    @ApiPropertyOptional({ example: 10 })
    @IsOptional()
    @Transform(({ value }) => (value ? parseInt(value, 10) : undefined))
    @IsInt()
    tolerancia?: number;
}

import { IsInt, IsString, IsNotEmpty, IsOptional, IsBoolean, Length, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUsuarioDto {
    @ApiProperty({ example: '1234567890', description: 'Cédula de 10 dígitos' })
    @IsNotEmpty({ message: 'La cédula es obligatoria' })
    @IsString({ message: 'La cédula debe ser texto' })
    @Length(10, 10, { message: 'La cédula debe tener exactamente 10 dígitos' })
    cedula: string;

    @ApiProperty({ example: 'Ana' })
    @IsNotEmpty({ message: 'El nombre de usuario es obligatorio' })
    @IsString({ message: 'El nombre debe ser texto' })
    nombreuser: string;

    @ApiProperty({ example: 'Pérez' })
    @IsNotEmpty({ message: 'El apellido es obligatorio' })
    @IsString({ message: 'El apellido debe ser texto' })
    apellido: string;

    @ApiProperty({ example: 'clave-segura', minLength: 6 })
    @IsNotEmpty({ message: 'La contraseña es obligatoria' })
    @IsString({ message: 'La contraseña debe ser texto' })
    @Length(6, 100, { message: 'La contraseña debe tener al menos 6 caracteres' })
    contrasena: string;

    @ApiProperty({ example: 'Docente' })
    @IsNotEmpty({ message: 'El cargo es obligatorio' })
    @IsString({ message: 'El cargo debe ser texto' })
    cargo: string;

    @ApiPropertyOptional({ example: true })
    @IsOptional()
    @IsBoolean({ message: 'El estado debe ser un valor booleano (true/false)' })
    estado?: boolean;

    @ApiProperty({ example: 2, description: 'ID del rol (1=ADMIN, 2=DOCENTE, 3=ESTUDIANTE)' })
    @IsNotEmpty({ message: 'El ID del rol es obligatorio' })
    @Transform(({ value }) => Number(value))
    @IsInt({ message: 'El ID del rol debe ser un número entero' })
    @Min(1, { message: 'El ID del rol debe ser válido' })
    rolid: number;

    @ApiPropertyOptional({ example: 1, description: 'ID del horario (opcional)' })
    @IsOptional()
    @Transform(({ value }) =>
        value === undefined || value === null || value === '' ? undefined : Number(value),
    )
    @IsInt({ message: 'El ID del horario debe ser un número entero' })
    @Min(1, { message: 'El ID del horario debe ser válido' })
    horarioid?: number;
}

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}

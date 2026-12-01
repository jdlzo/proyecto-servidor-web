import { IsInt, IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
    @ApiProperty({ example: '1234567890', description: 'Cédula de 10 dígitos' })
    @IsString()
    @Matches(/^\d{10}$/, { message: 'La cédula debe tener exactamente 10 dígitos' })
    cedula: string;

    @ApiProperty({ example: 'Ana' })
    @IsString()
    @IsNotEmpty()
    nombreuser: string;

    @ApiProperty({ example: 'Pérez' })
    @IsString()
    @IsNotEmpty()
    apellido: string;

    @ApiProperty({ example: 'clave-segura', minLength: 6 })
    @IsString()
    @Length(6, 100)
    contrasena: string;

    @ApiProperty({ example: 'Estudiante' })
    @IsString()
    @IsNotEmpty()
    cargo: string;

    @ApiPropertyOptional({ example: 3, description: 'ID del rol. Por defecto ESTUDIANTE.' })
    @IsOptional()
    @IsInt()
    rolid?: number;

    @ApiPropertyOptional({ example: 1 })
    @IsOptional()
    @IsInt()
    horarioid?: number;
}

export class LoginDto {
    @ApiProperty({ example: '1234567890' })
    @IsString()
    @Length(10, 10)
    cedula: string;

    @ApiProperty({ example: 'clave-segura' })
    @IsString()
    @Length(1, 100)
    contrasena: string;
}

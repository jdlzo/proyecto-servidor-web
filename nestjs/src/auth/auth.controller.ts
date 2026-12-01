import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/auth.dto.js';
import { LoginDto } from './dto/auth.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('register')
    @ApiOperation({ summary: 'Registrar un usuario (rol ESTUDIANTE por defecto)' })
    @ApiResponse({
        status: 201,
        description: 'Usuario registrado y token emitido',
        schema: {
            example: {
                accessToken: 'eyJhbGciOi...',
                tokenType: 'Bearer',
                expiresIn: '1h',
                user: {
                    id: 1,
                    cedula: '1234567890',
                    nombreuser: 'Ana',
                    apellido: 'Pérez',
                    cargo: 'Estudiante',
                    estado: true,
                    rolid: 3,
                    rol: 'ESTUDIANTE',
                    horarioid: null,
                },
            },
        },
    })
    @ApiResponse({ status: 400, description: 'Datos inválidos' })
    @ApiResponse({ status: 409, description: 'Cédula ya registrada' })
    register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Iniciar sesión y obtener un access token' })
    @ApiResponse({
        status: 200,
        description: 'Login exitoso',
        schema: {
            example: {
                accessToken: 'eyJhbGciOi...',
                tokenType: 'Bearer',
                expiresIn: '1h',
                user: {
                    id: 1,
                    cedula: '1234567890',
                    nombreuser: 'Ana',
                    apellido: 'Pérez',
                    cargo: 'Docente',
                    estado: true,
                    rolid: 2,
                    rol: 'DOCENTE',
                    horarioid: 1,
                },
            },
        },
    })
    @ApiResponse({ status: 401, description: 'Credenciales incorrectas' })
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }
}

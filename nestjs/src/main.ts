import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Control de Asistencia API')
    .setDescription(
      'API para la gestión de asistencia: usuarios, roles, horarios, asistencias y justificantes. ' +
        'Incluye autenticación JWT con autorización basada en roles (ADMIN, DOCENTE, ESTUDIANTE).',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Introduce el access token obtenido en POST /auth/login',
      },
      'bearer',
    )
    .addServer('/')
    .addTag('Auth', 'Registro y autenticación')
    .addTag('Usuarios', 'Gestión de usuarios')
    .addTag('Roles', 'Gestión de roles')
    .addTag('Horarios', 'Gestión de horarios')
    .addTag('Asistencias', 'Registro y consulta de asistencias')
    .addTag('Justificantes', 'Gestión de justificantes')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
  app.enableCors({
  origin: (process.env.CORS_ORIGIN ??
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000').split(','),
  credentials: true,
  });
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();

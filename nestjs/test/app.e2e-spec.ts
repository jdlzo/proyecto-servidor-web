import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AppModule } from './../src/app.module.js';

const { Client } = pg;

const TEST_DB = process.env.DB_NAME as string;

function dbConfig(database: string) {
    return {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database,
    };
}

async function ensureDatabaseExists() {
    const admin = new Client(dbConfig('postgres'));
    await admin.connect();
    try {
        const result = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [TEST_DB]);
        if (result.rowCount === 0) {
            await admin.query(`CREATE DATABASE "${TEST_DB.replace(/"/g, '""')}"`);
        }
    } finally {
        await admin.end();
    }
}

async function applySchema() {
    const client = new Client(dbConfig(TEST_DB));
    await client.connect();
    try {
        const initSqlPath = fileURLToPath(new URL('../database/init.sql', import.meta.url));
        const sql = readFileSync(initSqlPath, 'utf8');
        await client.query(sql);
    } finally {
        await client.end();
    }
}

interface SeedResult {
    adminId: number;
    docenteId: number;
    estudianteId: number;
}

let seed: SeedResult;

async function seedData(): Promise<SeedResult> {
    const client = new Client(dbConfig(TEST_DB));
    await client.connect();
    try {
        await client.query(
            'TRUNCATE TABLE justificante, asistencia, usuario, horario RESTART IDENTITY CASCADE',
        );
        await client.query(
            "INSERT INTO rol (nombre) VALUES ('ADMIN'), ('DOCENTE'), ('ESTUDIANTE') ON CONFLICT (nombre) DO NOTHING",
        );

        const roles = await client.query<{ id: number; nombre: string }>(
            'SELECT id, nombre FROM rol',
        );
        const roleId = (name: string) =>
            roles.rows.find((row) => row.nombre === name)?.id as number;

        const horario = await client.query<{ id: number }>(
            "INSERT INTO horario (hora_entrada, hora_salida, tolerancia) VALUES ('08:00', '17:00', 10) RETURNING id",
        );
        const horarioId = horario.rows[0].id;

        async function insertUser(cedula: string, nombre: string, cargo: string, rolid: number, contrasena: string) {
            const hash = await bcrypt.hash(contrasena, 4);
            const result = await client.query<{ id: number }>(
                `INSERT INTO usuario (cedula, nombreuser, apellido, contrasena, cargo, estado, rolid, horarioid)
                 VALUES ($1, $2, 'Test', $3, $4, true, $5, $6) RETURNING id`,
                [cedula, nombre, hash, cargo, rolid, horarioId],
            );
            return result.rows[0].id;
        }

        const adminId = await insertUser('1111111111', 'Admin', 'Administrador', roleId('ADMIN'), 'admin1234');
        const docenteId = await insertUser('2222222222', 'Docente', 'Docente', roleId('DOCENTE'), 'docente1234');
        const estudianteId = await insertUser('3333333333', 'Estudiante', 'Estudiante', roleId('ESTUDIANTE'), 'estudiante1234');

        return { adminId, docenteId, estudianteId };
    } finally {
        await client.end();
    }
}

async function clearTransactionalData() {
    const client = new Client(dbConfig(TEST_DB));
    await client.connect();
    try {
        await client.query('TRUNCATE TABLE justificante, asistencia RESTART IDENTITY CASCADE');
        await client.query(
            "DELETE FROM rol WHERE nombre NOT IN ('ADMIN', 'DOCENTE', 'ESTUDIANTE')",
        );
    } finally {
        await client.end();
    }
}

describe('Control de Asistencia API (e2e)', () => {
    let app: INestApplication<App>;

    const login = async (cedula: string, contrasena: string): Promise<string> => {
        const response = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ cedula, contrasena })
            .expect(200);
        return response.body.accessToken as string;
    };

    beforeAll(async () => {
        await ensureDatabaseExists();
        await applySchema();
        seed = await seedData();

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        await app.init();
    });

    beforeEach(async () => {
        await clearTransactionalData();
    });

    afterAll(async () => {
        if (app) {
            await app.close();
        }
    });

    it('devuelve 400 con el formato de error estandarizado ante validación inválida', async () => {
        const response = await request(app.getHttpServer())
            .post('/auth/register')
            .send({ cedula: 'abc', nombreuser: '', apellido: '', contrasena: '123', cargo: '' })
            .expect(400);

        expect(response.body).toMatchObject({
            success: false,
            statusCode: 400,
            path: '/auth/register',
        });
        expect(response.body.message).toBeDefined();
        expect(response.body.timestamp).toBeDefined();
    });

    it('inicia sesión con credenciales válidas y rechaza credenciales inválidas', async () => {
        const ok = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ cedula: '1111111111', contrasena: 'admin1234' })
            .expect(200);

        expect(ok.body.accessToken).toBeDefined();
        expect(ok.body.user.rol).toBe('ADMIN');

        const unauthorized = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ cedula: '1111111111', contrasena: 'incorrecta' })
            .expect(401);

        expect(unauthorized.body).toMatchObject({ success: false, statusCode: 401 });
    });

    it('rechaza con 401 una ruta protegida sin token', async () => {
        const response = await request(app.getHttpServer()).get('/usuario').expect(401);
        expect(response.body).toMatchObject({ success: false, statusCode: 401 });
    });

    it('aplica autorización por rol: estudiante 403 y admin 201 al crear un rol', async () => {
        const estudianteToken = await login('3333333333', 'estudiante1234');
        const adminToken = await login('1111111111', 'admin1234');

        await request(app.getHttpServer())
            .post('/rol')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .send({ nombre: 'INVITADO' })
            .expect(403);

        const created = await request(app.getHttpServer())
            .post('/rol')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ nombre: 'INVITADO' })
            .expect(201);

        expect(created.body.nombre).toBe('INVITADO');
    });

    it('solo permite crear usuarios sin horario cuando lo hace ADMIN', async () => {
        const adminToken = await login('1111111111', 'admin1234');
        const roles = await request(app.getHttpServer())
            .get('/rol')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        const studentRole = roles.body.find((role: { nombre: string }) => role.nombre === 'ESTUDIANTE');

        const created = await request(app.getHttpServer())
            .post('/usuario')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                cedula: '4444444444',
                nombreuser: 'Sin',
                apellido: 'Horario',
                contrasena: 'password123',
                cargo: 'Estudiante',
                rolid: studentRole.id,
            })
            .expect(201);

        expect(created.body.horarioid).toBeNull();
    });

    it('permite al estudiante marcar su propia asistencia una vez al día', async () => {
        const estudianteToken = await login('3333333333', 'estudiante1234');
        const marked = await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .send({ usuarioid: seed.adminId, estado: 'FALTA' })
            .expect(201);

        expect(marked.body.usuarioid).toBe(seed.estudianteId);
        expect(['A_TIEMPO', 'ATRASO']).toContain(marked.body.estado);
        expect(marked.body.hora_salida).toBeNull();

        await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(409);

        await request(app.getHttpServer())
            .post('/asistencia')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .send({
                usuarioid: seed.adminId,
                fecha: '2026-11-15',
                hora_entrada: '08:00',
                hora_salida: '17:00',
                estado: 'A_TIEMPO',
            })
            .expect(403);
    });

    it('permite al docente marcar y consultar su propia asistencia, no la del admin', async () => {
        const docenteToken = await login('2222222222', 'docente1234');
        const adminToken = await login('1111111111', 'admin1234');

        const marked = await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${docenteToken}`)
            .send({ usuarioid: seed.adminId })
            .expect(201);
        expect(marked.body.usuarioid).toBe(seed.docenteId);

        const ownAttendance = await request(app.getHttpServer())
            .get(`/asistencia?usuarioid=${seed.docenteId}`)
            .set('Authorization', `Bearer ${docenteToken}`)
            .expect(200);
        expect(ownAttendance.body.data).toHaveLength(1);
        expect(ownAttendance.body.data[0].usuarioid).toBe(seed.docenteId);

        await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(403);
    });

    it('filtra asistencias por jerarquía: ADMIN ve docentes y DOCENTE ve estudiantes y lo propio', async () => {
        const adminToken = await login('1111111111', 'admin1234');
        const docenteToken = await login('2222222222', 'docente1234');
        const estudianteToken = await login('3333333333', 'estudiante1234');

        const docenteRecord = await request(app.getHttpServer())
            .post('/asistencia')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                usuarioid: seed.docenteId,
                fecha: '2026-11-15',
                hora_entrada: '08:00',
                hora_salida: '17:00',
                estado: 'A_TIEMPO',
            })
            .expect(201);
        const studentRecord = await request(app.getHttpServer())
            .post('/asistencia')
            .set('Authorization', `Bearer ${docenteToken}`)
            .send({
                usuarioid: seed.estudianteId,
                fecha: '2026-11-15',
                hora_entrada: '08:00',
                hora_salida: '17:00',
                estado: 'A_TIEMPO',
            })
            .expect(201);
        const teacherOwnRecord = await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${docenteToken}`)
            .expect(201);
        await request(app.getHttpServer())
            .post('/asistencia/marcar')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(201);

        const adminList = await request(app.getHttpServer())
            .get('/asistencia')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        expect(adminList.body.data).toHaveLength(2);
        expect(adminList.body.data.every((row: { usuarioid: number }) =>
            row.usuarioid === seed.docenteId,
        )).toBe(true);

        const teacherList = await request(app.getHttpServer())
            .get('/asistencia')
            .set('Authorization', `Bearer ${docenteToken}`)
            .expect(200);
        expect(teacherList.body.data).toHaveLength(4);
        expect(teacherList.body.data.map((row: { usuarioid: number }) => row.usuarioid))
            .toEqual(expect.arrayContaining([seed.docenteId, seed.estudianteId]));

        const studentList = await request(app.getHttpServer())
            .get('/asistencia')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(200);
        expect(studentList.body.data).toHaveLength(2);
        expect(studentList.body.data.every((row: { usuarioid: number }) =>
            row.usuarioid === seed.estudianteId,
        )).toBe(true);

        await request(app.getHttpServer())
            .get(`/asistencia/${studentRecord.body.id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(403);
        await request(app.getHttpServer())
            .get(`/asistencia/${docenteRecord.body.id}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(403);
        await request(app.getHttpServer())
            .get(`/asistencia/${teacherOwnRecord.body.id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
    });

    it('no permite seleccionar el rol al registrarse públicamente', async () => {
        await request(app.getHttpServer())
            .post('/auth/register')
            .send({
                cedula: '5555555555',
                nombreuser: 'Usuario',
                apellido: 'Publico',
                contrasena: 'password123',
                cargo: 'Estudiante',
                rolid: 1,
            })
            .expect(400);
    });

    it('ejecuta el flujo CRUD de justificantes respetando la propiedad del recurso', async () => {
        const estudianteToken = await login('3333333333', 'estudiante1234');
        const adminToken = await login('1111111111', 'admin1234');
        const docenteToken = await login('2222222222', 'docente1234');

        const created = await request(app.getHttpServer())
            .post('/justificante')
            .set('Authorization', `Bearer ${estudianteToken}`)
            .send({ motivo: 'Cita médica', fecha: '2026-11-15' })
            .expect(201);

        expect(created.body.usuarioid).toBe(seed.estudianteId);
        expect(created.body.estado).toBe('PENDIENTE');
        const justificanteId = created.body.id as number;

        const found = await request(app.getHttpServer())
            .get(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(200);
        expect(found.body.id).toBe(justificanteId);

        await request(app.getHttpServer())
            .patch(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ estado: 'APROBADO' })
            .expect(403);

        const reviewed = await request(app.getHttpServer())
            .patch(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${docenteToken}`)
            .send({ estado: 'APROBADO' })
            .expect(200);
        expect(reviewed.body.estado).toBe('APROBADO');

        const updated = await request(app.getHttpServer())
            .patch(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .send({ motivo: 'Cita médica actualizada' })
            .expect(200);
        expect(updated.body.motivo).toBe('Cita médica actualizada');

        const ajeno = await request(app.getHttpServer())
            .post('/justificante')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ motivo: 'Justificante del docente', fecha: '2026-11-16', usuarioid: seed.docenteId })
            .expect(201);

        await request(app.getHttpServer())
            .get(`/justificante/${ajeno.body.id}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(403);

        await request(app.getHttpServer())
            .delete(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(200);

        await request(app.getHttpServer())
            .get(`/justificante/${justificanteId}`)
            .set('Authorization', `Bearer ${estudianteToken}`)
            .expect(404);
    });
});

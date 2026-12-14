CREATE TABLE IF NOT EXISTS ROL(
	id SERIAL PRIMARY KEY,
	nombre varchar(20) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS HORARIO (
	id SERIAL PRIMARY KEY,
	hora_entrada TIME NOT NULL,
	hora_salida TIME NOT NULL,
	tolerancia INT DEFAULT 10
);
CREATE TABLE IF NOT EXISTS USUARIO(
		id SERIAL PRIMARY KEY,
		cedula VARCHAR(10) UNIQUE NOT NULL,
		nombreuser VARCHAR(100) NOT NULL,
		apellido VARCHAR(100) NOT NULL,
		contrasena VARCHAR(255) NOT NULL,
		cargo VARCHAR(100) NOT NULL,
		estado BOOLEAN DEFAULT true,
		rolid INT,
		horarioid INT,
		CONSTRAINT usurol FOREIGN KEY (rolid) REFERENCES ROL(id) ON DELETE RESTRICT,
		CONSTRAINT usuhorario FOREIGN KEY (horarioid) REFERENCES HORARIO(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS JUSTIFICANTE (
    id SERIAL PRIMARY KEY,
    usuarioid INT NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    fecha DATE NOT NULL,
    evidencia VARCHAR(255),
    estado VARCHAR(20) DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'APROBADO', 'RECHAZADO')),
    enviado_en TIMESTAMP DEFAULT NOW(),
    CONSTRAINT justifiusuario FOREIGN KEY (usuarioid) REFERENCES USUARIO(id) ON DELETE CASCADE
);

-- Upgrade the legacy justificante schema without discarding existing records.
DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'justificante'
          AND column_name = 'usuario_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'justificante'
          AND column_name = 'usuarioid'
    ) THEN
        ALTER TABLE justificante RENAME COLUMN usuario_id TO usuarioid;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'justificante'
          AND column_name = 'archivo_adjunto'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'justificante'
          AND column_name = 'evidencia'
    ) THEN
        ALTER TABLE justificante RENAME COLUMN archivo_adjunto TO evidencia;
    END IF;
END
$migration$;

ALTER TABLE justificante ADD COLUMN IF NOT EXISTS evidencia VARCHAR(255);
ALTER TABLE justificante ADD COLUMN IF NOT EXISTS motivo VARCHAR(255);
ALTER TABLE justificante ADD COLUMN IF NOT EXISTS fecha DATE;

UPDATE justificante
SET motivo = 'Motivo no especificado'
WHERE motivo IS NULL OR BTRIM(motivo) = '';

UPDATE justificante
SET fecha = COALESCE(enviado_en::DATE, CURRENT_DATE)
WHERE fecha IS NULL;

ALTER TABLE justificante ALTER COLUMN motivo SET NOT NULL;
ALTER TABLE justificante ALTER COLUMN fecha SET NOT NULL;

CREATE TABLE IF NOT EXISTS ASISTENCIA (
    id SERIAL PRIMARY KEY,
    usuarioid INT NOT NULL,
    fecha DATE NOT NULL,
    hora_entrada TIME,
    hora_salida TIME,
    estado VARCHAR(20) NOT NULL CHECK (estado IN ('A_TIEMPO', 'ATRASO', 'FALTA', 'JUSTIFICADO')),
    CONSTRAINT asisusuario FOREIGN KEY (usuarioid) REFERENCES USUARIO(id) ON DELETE CASCADE,
    CONSTRAINT usufecha UNIQUE (usuarioid, fecha)
);

-- Roles base del dominio (idempotente).
INSERT INTO ROL (nombre) VALUES ('ADMIN'), ('DOCENTE'), ('ESTUDIANTE')
ON CONFLICT (nombre) DO NOTHING;

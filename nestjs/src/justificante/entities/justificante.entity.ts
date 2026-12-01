import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from "typeorm";
import { usuario } from "../../usuario/entities/usuario.entity.js"

@Entity('justificante')
export class justificante {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'int' })
    usuarioid: number;

    @Column({ type: 'varchar', length: 255 })
    motivo: string;

    @Column({ type: 'date' })
    fecha: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    evidencia: string | null;

    @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
    estado: string;

    @Column({ type: 'timestamp', default: () => 'NOW()' })
    enviado_en: Date;

    @ManyToOne(() => usuario, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'usuarioid' })
    usuario: usuario;
}

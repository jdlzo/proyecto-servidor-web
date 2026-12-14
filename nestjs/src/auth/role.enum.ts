export enum Role {
    ADMIN = 'ADMIN',
    DOCENTE = 'DOCENTE',
    ESTUDIANTE = 'ESTUDIANTE',
}

const roleAliases: Record<string, Role> = {
    ADMIN: Role.ADMIN,
    ADMINISTRADOR: Role.ADMIN,
    DOCENTE: Role.DOCENTE,
    ESTUDIANTE: Role.ESTUDIANTE,
    EMPLEADO: Role.ESTUDIANTE,
};

export function normalizeRole(role: unknown): Role | null {
    if (typeof role !== 'string') return null;
    const normalizedRole = role.trim().toUpperCase();
    return Object.prototype.hasOwnProperty.call(roleAliases, normalizedRole)
        ? roleAliases[normalizedRole]
        : null;
}

export const ROLE_NAMES = Object.values(Role);

const roleAliases = {
  ADMIN: "ADMIN",
  ADMINISTRADOR: "ADMIN",
  DOCENTE: "DOCENTE",
  ESTUDIANTE: "ESTUDIANTE",
  EMPLEADO: "ESTUDIANTE",
};

export function normalizeRole(role) {
  const normalizedRole = typeof role === "string" ? role.trim().toUpperCase() : "";
  return Object.prototype.hasOwnProperty.call(roleAliases, normalizedRole)
    ? roleAliases[normalizedRole]
    : "";
}

export function roleHome(role) {
  const destinations = {
    ADMIN: "/admin",
    DOCENTE: "/docente",
    ESTUDIANTE: "/estudiante",
  };

  return destinations[normalizeRole(role)] || "/acceso-denegado";
}

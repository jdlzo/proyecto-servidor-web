<template>
  <main class="config-panel">
    <header class="config-header">
      <div>
        <h1>Administrar usuarios</h1>
        <p>Los cambios se guardan en la API y requieren el rol ADMIN.</p>
      </div>
      <router-link to="/admin">Volver al dashboard</router-link>
    </header>

    <p v-if="error" class="message error-message" role="alert">{{ error }}</p>
    <p v-if="success" class="message success-message" role="status">{{ success }}</p>

    <section class="panel">
      <h2>{{ editingId ? "Editar usuario" : "Crear usuario" }}</h2>
      <form class="user-form" @submit.prevent="guardarUsuario">
        <label>
          Cédula
          <input v-model.trim="form.cedula" type="text" inputmode="numeric" minlength="10" maxlength="10" required>
        </label>
        <label>
          Nombre
          <input v-model.trim="form.nombreuser" type="text" required>
        </label>
        <label>
          Apellido
          <input v-model.trim="form.apellido" type="text" required>
        </label>
        <label>
          Cargo
          <input v-model.trim="form.cargo" type="text" required>
        </label>
        <label>
          Contraseña {{ editingId ? "(dejar vacía para conservarla)" : "" }}
          <input
            v-model="form.contrasena"
            type="password"
            :required="!editingId"
            minlength="6"
            autocomplete="new-password"
          >
        </label>
        <label>
          Rol
          <select v-model="form.rolid" required>
            <option value="" disabled>Selecciona un rol</option>
            <option v-for="rol in roles" :key="rol.id" :value="String(rol.id)">
              {{ rol.nombre }}
            </option>
          </select>
        </label>
        <label>
          Horario (opcional)
          <select v-model="form.horarioid">
            <option value="">Sin horario asignado</option>
            <option v-for="horario in horarios" :key="horario.id" :value="String(horario.id)">
              #{{ horario.id }} · {{ horario.hora_entrada }}–{{ horario.hora_salida }}
            </option>
          </select>
        </label>
        <div class="form-actions">
          <button type="submit" :disabled="saving || loading">
            {{ saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear usuario" }}
          </button>
          <button v-if="editingId" class="secondary-button" type="button" @click="cancelarEdicion">
            Cancelar
          </button>
        </div>
      </form>
    </section>

    <section class="panel">
      <div class="section-heading">
        <h2>Usuarios ({{ usuarios.length }})</h2>
        <button class="secondary-button" type="button" :disabled="loading" @click="cargarDatos">
          Actualizar
        </button>
      </div>
      <p v-if="loading">Cargando usuarios...</p>
      <p v-else-if="usuarios.length === 0">No hay usuarios registrados.</p>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cédula</th>
              <th>Nombre</th>
              <th>Cargo</th>
              <th>Rol</th>
              <th>Horario</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="usuario in usuarios" :key="usuario.id">
              <td>{{ usuario.cedula }}</td>
              <td>{{ usuario.nombreuser }} {{ usuario.apellido }}</td>
              <td>{{ usuario.cargo }}</td>
              <td>{{ roleName(usuario.rolid) }}</td>
              <td>{{ usuario.horarioid || "—" }}</td>
              <td>{{ usuario.estado ? "Activo" : "Inactivo" }}</td>
              <td class="actions">
                <button class="secondary-button" type="button" @click="editarUsuario(usuario)">
                  Editar
                </button>
                <button class="danger-button" type="button" @click="eliminarUsuario(usuario)">
                  Eliminar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>

<script>
import { api } from "@/services/api";

function emptyForm() {
  return {
    cedula: "",
    nombreuser: "",
    apellido: "",
    cargo: "",
    contrasena: "",
    rolid: "",
    horarioid: "",
  };
}

export default {
  data() {
    return {
      usuarios: [],
      roles: [],
      horarios: [],
      form: emptyForm(),
      editingId: null,
      loading: false,
      saving: false,
      error: "",
      success: "",
    };
  },
  mounted() {
    this.cargarDatos();
  },
  methods: {
    roleName(roleId) {
      return this.roles.find((role) => role.id === roleId)?.nombre || `Rol #${roleId}`;
    },
    async cargarDatos() {
      this.loading = true;
      this.error = "";
      try {
        const [usuarios, roles, horarios] = await Promise.all([
          api.get("/usuario"),
          api.get("/rol"),
          api.get("/horario"),
        ]);
        if (![usuarios, roles, horarios].every(Array.isArray)) {
          throw new Error("La API devolvió datos con un formato inesperado.");
        }
        this.usuarios = usuarios;
        this.roles = roles;
        this.horarios = horarios;
      } catch (error) {
        this.error = error.message || "No se pudo cargar la configuración.";
      } finally {
        this.loading = false;
      }
    },
    editarUsuario(usuario) {
      this.error = "";
      this.success = "";
      this.editingId = usuario.id;
      this.form = {
        cedula: usuario.cedula,
        nombreuser: usuario.nombreuser,
        apellido: usuario.apellido,
        cargo: usuario.cargo,
        contrasena: "",
        rolid: String(usuario.rolid || ""),
        horarioid: String(usuario.horarioid || ""),
      };
    },
    cancelarEdicion() {
      this.editingId = null;
      this.form = emptyForm();
    },
    async guardarUsuario() {
      this.error = "";
      this.success = "";
      this.saving = true;
      const payload = {
        cedula: this.form.cedula,
        nombreuser: this.form.nombreuser,
        apellido: this.form.apellido,
        cargo: this.form.cargo,
        rolid: Number(this.form.rolid),
      };
      if (this.form.contrasena) payload.contrasena = this.form.contrasena;
      if (this.form.horarioid) payload.horarioid = Number(this.form.horarioid);

      try {
        if (this.editingId) {
          await api.patch(`/usuario/${this.editingId}`, payload);
          this.success = "Usuario actualizado correctamente.";
        } else {
          await api.post("/usuario", payload);
          this.success = "Usuario creado correctamente.";
        }
        this.cancelarEdicion();
        await this.cargarDatos();
      } catch (error) {
        this.error = error.message || "No se pudo guardar el usuario.";
      } finally {
        this.saving = false;
      }
    },
    async eliminarUsuario(usuario) {
      if (!window.confirm(`¿Eliminar a ${usuario.nombreuser} ${usuario.apellido}?`)) return;

      this.error = "";
      this.success = "";
      try {
        await api.delete(`/usuario/${usuario.id}`);
        this.success = "Usuario eliminado correctamente.";
        if (this.editingId === usuario.id) this.cancelarEdicion();
        await this.cargarDatos();
      } catch (error) {
        this.error = error.message || "No se pudo eliminar el usuario.";
      }
    },
  },
};
</script>

<style scoped>
.config-panel {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  color: #1e293b;
  font-family: Arial, sans-serif;
}

.config-header,
.section-heading,
.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.config-header {
  margin-bottom: 20px;
}

.config-header h1,
.panel h2 {
  margin: 0 0 8px;
}

.config-header p {
  margin: 0;
  color: #64748b;
}

.panel {
  margin: 16px 0;
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
}

.user-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.user-form label {
  display: grid;
  gap: 6px;
}

.user-form input,
.user-form select {
  min-width: 0;
  padding: 9px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}

.form-actions {
  display: flex;
  align-items: end;
  gap: 8px;
}

.table-wrap {
  overflow-x: auto;
  margin-top: 12px;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th,
td {
  padding: 10px;
  border-bottom: 1px solid #e2e8f0;
}

th {
  background: #f8fafc;
  color: #475569;
}

button {
  padding: 8px 12px;
  border: 0;
  border-radius: 6px;
  background: #4f46e5;
  color: white;
  cursor: pointer;
}

button:disabled {
  cursor: wait;
  opacity: 0.6;
}

.secondary-button {
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
}

.danger-button {
  background: #b91c1c;
}

.message {
  padding: 12px;
  border-radius: 6px;
}

.error-message {
  background: #fee2e2;
  color: #991b1b;
}

.success-message {
  background: #dcfce7;
  color: #166534;
}

@media (max-width: 600px) {
  .config-header,
  .section-heading {
    align-items: flex-start;
  }
}
</style>

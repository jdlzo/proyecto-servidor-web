
<template>
  <main class="dashboard">
    <header class="dashboard-header">
      <div>
        <h1>{{ title }}</h1>
        <p>Hola, {{ store.usuarioLogueado?.nombreuser }} {{ store.usuarioLogueado?.apellido }}</p>
        <span>{{ roleLabel }}</span>
      </div>
      <button class="secondary-button" type="button" @click="cerrarSesion">Cerrar sesión</button>
    </header>

    <nav class="dashboard-nav" aria-label="Navegación principal">
      <router-link v-if="isStudent" to="/justificantes">Mis justificantes</router-link>
      <router-link v-if="isTeacher" to="/justificantes">Revisar justificantes</router-link>
      <router-link v-if="isAdmin" to="/configuracion">Gestionar usuarios</router-link>
    </nav>

    <p v-if="error" class="message error-message" role="alert">{{ error }}</p>
    <p v-if="success" class="message success-message" role="status">{{ success }}</p>
    <p v-if="loading" class="message">Cargando información desde la API...</p>

    <section v-if="!loading && isAdmin" class="summary-grid" aria-label="Resumen de asistencia">
      <article class="summary-card">
        <span>Asistencias (a tiempo y atrasos)</span>
        <strong>{{ attendanceMetrics.present }}</strong>
      </article>
      <article class="summary-card">
        <span>Inasistencias (faltas)</span>
        <strong>{{ attendanceMetrics.absent }}</strong>
      </article>
      <article class="summary-card">
        <span>Faltas justificadas</span>
        <strong>{{ attendanceMetrics.justified }}</strong>
      </article>
      <article class="summary-card">
        <span>Atrasos</span>
        <strong>{{ attendanceMetrics.late }}</strong>
      </article>
      <article class="summary-card">
        <span>Usuarios</span>
        <strong>{{ usuarios.length }}</strong>
      </article>
    </section>

    <section v-if="isAdmin" class="panel">
      <div class="section-heading">
        <div>
          <h2>Asistencia por día</h2>
          <p>La categoría destacada es la más frecuente entre los registros del día.</p>
        </div>
        <div class="calendar-controls">
          <button class="secondary-button" type="button" aria-label="Mes anterior" @click="changeMonth(-1)">‹</button>
          <strong>{{ calendarTitle }}</strong>
          <button class="secondary-button" type="button" aria-label="Mes siguiente" @click="changeMonth(1)">›</button>
        </div>
      </div>
      <div class="calendar-grid" role="grid" aria-label="Calendario de asistencia">
        <strong v-for="weekday in weekdays" :key="weekday" class="weekday">{{ weekday }}</strong>
        <div
          v-for="(cell, index) in calendarCells"
          :key="cell ? cell.date : `empty-${index}`"
          class="calendar-cell"
        >
          <template v-if="cell">
            <strong>{{ cell.day }}</strong>
            <span v-if="cell.summary.total" class="calendar-dominant" :class="`state-${cell.summary.kind}`">
              {{ cell.summary.label }}
            </span>
            <span v-if="cell.summary.total" class="calendar-counts">
              A: {{ cell.summary.present }} · I: {{ cell.summary.absent }} · J: {{ cell.summary.justified }}
            </span>
          </template>
        </div>
      </div>
      <p class="calendar-legend">A = asistencia · I = inasistencia · J = falta justificada</p>
    </section>

    <section v-if="isAdmin || isStudent || isTeacher" class="panel">
      <div class="section-heading">
        <div>
          <h2>{{ isAdmin ? "Registros de asistencia" : "Mi asistencia" }}</h2>
          <p v-if="!isAdmin">Solo se muestran tus registros.</p>
        </div>
        <button class="secondary-button" type="button" :disabled="loading" @click="cargarDatos">
          Actualizar
        </button>
      </div>
      <div v-if="isStudent || isTeacher" class="attendance-action">
        <p v-if="attendanceToday">Tu asistencia de hoy está marcada como {{ attendanceToday.estado }}.</p>
        <button
          v-else
          type="button"
          :disabled="savingAttendance || loading"
          @click="marcarAsistencia"
        >
          {{ savingAttendance ? "Marcando..." : "Marcar mi asistencia de hoy" }}
        </button>
      </div>
      <p v-if="!loading && asistencias.length === 0">No hay asistencias registradas.</p>
      <div v-else-if="asistencias.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th v-if="isAdmin || isTeacher">Persona</th>
              <th>Fecha</th>
              <th>Entrada</th>
              <th>Salida</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in asistencias" :key="registro.id">
              <td v-if="isAdmin || isTeacher">{{ attendanceOwner(registro) }}</td>
              <td>{{ formatDate(registro.fecha) }}</td>
              <td>{{ formatTime(registro.hora_entrada) }}</td>
              <td>{{ formatTime(registro.hora_salida) }}</td>
              <td>{{ registro.estado }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="isStudent || isTeacher" class="panel">
      <div class="section-heading">
        <div>
          <h2>{{ isTeacher ? "Revisión de justificantes" : "Mis justificantes" }}</h2>
          <p v-if="isStudent">La API limita esta lista a tus justificantes.</p>
          <p v-else>Revisa las solicitudes y aprueba o rechaza cada una.</p>
        </div>
        <router-link v-if="isTeacher" to="/justificantes">Abrir revisión completa</router-link>
        <router-link v-else to="/justificantes">Abrir mis justificantes</router-link>
      </div>
      <p v-if="!loading && justificantes.length === 0">No hay justificantes registrados.</p>
      <div v-else-if="justificantes.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th v-if="isTeacher">Usuario</th>
              <th>Fecha</th>
              <th>Motivo</th>
              <th>Estado</th>
              <th>Detalle</th>
              <th v-if="isTeacher">Revisión</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in justificantes" :key="registro.id">
              <td v-if="isTeacher">{{ registro.usuarioid }}</td>
              <td>{{ formatDate(registro.fecha) }}</td>
              <td>{{ registro.motivo }}</td>
              <td>{{ registro.estado }}</td>
              <td>
                <button class="text-button" type="button" @click="verDetalle(registro.id)">
                  Ver
                </button>
              </td>
              <td v-if="isTeacher" class="actions">
                <button
                  type="button"
                  :disabled="registro.estado === 'APROBADO' || savingId === registro.id"
                  @click="actualizarEstado(registro.id, 'APROBADO')"
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  class="danger-button"
                  :disabled="registro.estado === 'RECHAZADO' || savingId === registro.id"
                  @click="actualizarEstado(registro.id, 'RECHAZADO')"
                >
                  Rechazar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <article v-if="detalle" class="detail-card">
        <h3>Detalle #{{ detalle.id }}</h3>
        <p><strong>Motivo:</strong> {{ detalle.motivo }}</p>
        <p><strong>Fecha:</strong> {{ formatDate(detalle.fecha) }}</p>
        <p><strong>Estado:</strong> {{ detalle.estado }}</p>
        <p v-if="detalle.evidencia"><strong>Evidencia:</strong> {{ detalle.evidencia }}</p>
      </article>
    </section>

    <section v-if="isStudent" class="panel">
      <h2>Enviar justificante</h2>
      <form class="justificante-form" @submit.prevent="crearJustificante">
        <label>
          Motivo
          <input v-model.trim="form.motivo" type="text" required maxlength="255">
        </label>
        <label>
          Fecha
          <input v-model="form.fecha" type="date" required>
        </label>
        <label>
          Evidencia (URL o referencia opcional)
          <input v-model.trim="form.evidencia" type="text">
        </label>
        <button type="submit" :disabled="saving">
          {{ saving ? "Enviando..." : "Enviar justificante" }}
        </button>
      </form>
    </section>

    <section v-if="isAdmin && usuarios.length" class="panel">
      <h2>Usuarios</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cédula</th>
              <th>Nombre</th>
              <th>Cargo</th>
              <th>Rol ID</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="usuario in usuarios" :key="usuario.id">
              <td>{{ usuario.cedula }}</td>
              <td>{{ usuario.nombreuser }} {{ usuario.apellido }}</td>
              <td>{{ usuario.cargo }}</td>
              <td>{{ usuario.rolid }}</td>
              <td>{{ usuario.estado ? "Activo" : "Inactivo" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>

<script>
import { api } from "@/services/api";
import { normalizeRole, roleHome } from "@/auth/role-home";
import { store } from "@/store";

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default {
  data() {
    return {
      store,
      asistencias: [],
      justificantes: [],
      usuarios: [],
      detalle: null,
      loading: false,
      saving: false,
      savingAttendance: false,
      savingId: null,
      error: "",
      success: "",
      form: { motivo: "", fecha: "", evidencia: "" },
      calendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      weekdays: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"],
    };
  },
  computed: {
    role() {
      return normalizeRole(this.store.usuarioLogueado?.rol);
    },
    homePath() {
      return roleHome(this.role);
    },
    isAdmin() {
      return this.role === "ADMIN";
    },
    isTeacher() {
      return this.role === "DOCENTE";
    },
    isStudent() {
      return this.role === "ESTUDIANTE";
    },
    roleLabel() {
      return {
        ADMIN: "Administrador",
        DOCENTE: "Docente",
        ESTUDIANTE: "Estudiante",
      }[this.role] || "Usuario";
    },
    title() {
      return {
        ADMIN: "Dashboard de administración",
        DOCENTE: "Panel docente",
        ESTUDIANTE: "Mi panel de asistencia",
      }[this.role] || "Panel de asistencia";
    },
    pendientes() {
      return this.justificantes.filter((registro) => registro.estado === "PENDIENTE").length;
    },
    attendanceMetrics() {
      const late = this.countAttendance("ATRASO");
      return {
        present: this.countAttendance("A_TIEMPO") + late,
        late,
        absent: this.countAttendance("FALTA"),
        justified: this.countAttendance("JUSTIFICADO"),
      };
    },
    attendanceToday() {
      const today = dateKey(new Date());
      const currentUserId = this.store.usuarioLogueado?.id;
      return this.asistencias.find(
        (registro) =>
          this.formatDate(registro.fecha) === today
          && Number(registro.usuarioid) === Number(currentUserId),
      ) || null;
    },
    calendarTitle() {
      return new Intl.DateTimeFormat("es", {
        month: "long",
        year: "numeric",
      }).format(this.calendarMonth);
    },
    calendarCells() {
      const year = this.calendarMonth.getFullYear();
      const month = this.calendarMonth.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const leadingEmptyDays = (new Date(year, month, 1).getDay() + 6) % 7;
      const cells = Array(leadingEmptyDays).fill(null);

      for (let day = 1; day <= daysInMonth; day += 1) {
        const date = dateKey(new Date(year, month, day));
        cells.push({ date, day, summary: this.summarizeDay(date) });
      }

      return cells;
    },
  },
  mounted() {
    this.cargarDatos();
  },
  methods: {
    countAttendance(status) {
      return this.asistencias.filter(
        (registro) => String(registro.estado).toUpperCase() === status,
      ).length;
    },
    formatDate(value) {
      return value ? String(value).slice(0, 10) : "—";
    },
    formatTime(value) {
      return value ? String(value).slice(0, 5) : "—";
    },
    attendanceOwner(registro) {
      if (Number(registro.usuarioid) === Number(this.store.usuarioLogueado?.id)) {
        return "Mi asistencia";
      }

      const name = [registro.usuario?.nombreuser, registro.usuario?.apellido]
        .filter(Boolean)
        .join(" ");
      return name || `Usuario #${registro.usuarioid}`;
    },
    summarizeDay(date) {
      const records = this.asistencias.filter(
        (registro) => this.formatDate(registro.fecha) === date,
      );
      const present = records.filter((record) =>
        ["A_TIEMPO", "ATRASO"].includes(String(record.estado).toUpperCase()),
      ).length;
      const absent = records.filter(
        (record) => String(record.estado).toUpperCase() === "FALTA",
      ).length;
      const justified = records.filter(
        (record) => String(record.estado).toUpperCase() === "JUSTIFICADO",
      ).length;
      const categories = [
        { kind: "present", label: "Asistencia", count: present },
        { kind: "absent", label: "Inasistencia", count: absent },
        { kind: "justified", label: "Falta justificada", count: justified },
      ];
      const dominant = categories.reduce(
        (best, category) => (category.count > best.count ? category : best),
        { kind: "", label: "", count: 0 },
      );

      return {
        present,
        absent,
        justified,
        total: records.length,
        kind: dominant.kind,
        label: dominant.count ? `${dominant.label} (${dominant.count})` : "",
      };
    },
    changeMonth(offset) {
      this.calendarMonth = new Date(
        this.calendarMonth.getFullYear(),
        this.calendarMonth.getMonth() + offset,
        1,
      );
    },
    async cargarTodasLasAsistencias() {
      const query = "sortBy=fecha&sortOrder=DESC&limit=100";
      const firstPage = await api.get(`/asistencia?page=1&${query}`);
      if (!Array.isArray(firstPage?.data) || !firstPage?.meta) {
        throw new Error("La API devolvió las asistencias en un formato inesperado.");
      }

      const totalPages = Math.max(1, Number(firstPage.meta.totalPages) || 1);
      const remainingPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          api.get(`/asistencia?page=${index + 2}&${query}`),
        ),
      );
      if (remainingPages.some((page) => !Array.isArray(page?.data))) {
        throw new Error("La API devolvió una página de asistencias inválida.");
      }

      return [firstPage, ...remainingPages].flatMap((page) => page.data);
    },
    async cargarDatos() {
      this.loading = true;
      this.error = "";
      try {
        const [asistencias, justificantes, usuarios] = await Promise.all([
          this.isAdmin || this.isStudent || this.isTeacher
            ? this.cargarTodasLasAsistencias()
            : Promise.resolve([]),
          this.isStudent || this.isTeacher
            ? api.get("/justificante")
            : Promise.resolve([]),
          this.isAdmin ? api.get("/usuario") : Promise.resolve([]),
        ]);
        if (![asistencias, justificantes, usuarios].every(Array.isArray)) {
          throw new Error("La API devolvió datos con un formato inesperado.");
        }

        this.asistencias = asistencias;
        this.justificantes = justificantes;
        this.usuarios = usuarios;
      } catch (error) {
        this.error = error.message || "No se pudo cargar el dashboard.";
      } finally {
        this.loading = false;
      }
    },
    async marcarAsistencia() {
      this.error = "";
      this.success = "";
      this.savingAttendance = true;
      try {
        await api.post("/asistencia/marcar");
        this.success = "Tu asistencia de hoy se registró correctamente.";
        await this.cargarDatos();
      } catch (error) {
        this.error = error.message || "No se pudo marcar la asistencia.";
      } finally {
        this.savingAttendance = false;
      }
    },
    async verDetalle(id) {
      this.error = "";
      this.detalle = null;
      try {
        this.detalle = await api.get(`/justificante/${id}`);
      } catch (error) {
        this.error = error.message || "No se pudo consultar el justificante.";
      }
    },
    async actualizarEstado(id, estado) {
      if (!this.isTeacher) return;
      this.error = "";
      this.success = "";
      this.savingId = id;
      try {
        await api.patch(`/justificante/${id}`, { estado });
        this.success = `Justificante ${estado.toLowerCase()} correctamente.`;
        await this.cargarDatos();
      } catch (error) {
        this.error = error.message || "No se pudo actualizar el justificante.";
      } finally {
        this.savingId = null;
      }
    },
    async crearJustificante() {
      this.error = "";
      this.success = "";
      this.saving = true;
      try {
        await api.post("/justificante", {
          motivo: this.form.motivo,
          fecha: this.form.fecha,
          ...(this.form.evidencia ? { evidencia: this.form.evidencia } : {}),
        });
        this.form = { motivo: "", fecha: "", evidencia: "" };
        this.success = "Justificante enviado correctamente.";
        await this.cargarDatos();
      } catch (error) {
        this.error = error.message || "No se pudo enviar el justificante.";
      } finally {
        this.saving = false;
      }
    },
    async cerrarSesion() {
      this.store.cerrarSesion();
      await this.$router.replace({ name: "login" });
    },
  },
};
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  color: #1e293b;
  font-family: Arial, sans-serif;
}

.dashboard-header,
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.dashboard-header {
  margin-bottom: 16px;
}

.dashboard-header h1,
.panel h2 {
  margin: 0 0 8px;
}

.dashboard-header p,
.section-heading p {
  margin: 0 0 6px;
  color: #64748b;
}

.dashboard-nav {
  display: flex;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid #e2e8f0;
}

.dashboard-nav a,
.section-heading a {
  color: #4338ca;
}

.calendar-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  text-transform: capitalize;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
  margin-top: 16px;
}

.weekday {
  padding: 8px 4px;
  color: #64748b;
  text-align: center;
}

.calendar-cell {
  display: grid;
  align-content: start;
  gap: 6px;
  min-height: 82px;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #fff;
}

.calendar-dominant {
  width: fit-content;
  padding: 3px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.state-present {
  background: #dcfce7;
  color: #166534;
}

.state-absent {
  background: #fee2e2;
  color: #991b1b;
}

.state-justified {
  background: #dbeafe;
  color: #1e40af;
}

.calendar-counts,
.calendar-legend {
  color: #64748b;
  font-size: 12px;
}

.calendar-legend {
  margin-bottom: 0;
}

.attendance-action {
  margin: 14px 0;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin: 20px 0;
}

.summary-card,
.panel,
.detail-card {
  padding: 18px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
}

.summary-card {
  display: grid;
  gap: 8px;
}

.summary-card span {
  color: #64748b;
}

.summary-card strong {
  font-size: 24px;
}

.panel {
  margin: 16px 0;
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
  color: #475569;
  background: #f8fafc;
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

.secondary-button,
.text-button {
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
}

.text-button {
  padding: 4px 8px;
}

.danger-button {
  background: #b91c1c;
}

.actions {
  display: flex;
  gap: 8px;
}

@media (max-width: 600px) {
  .dashboard-header,
  .section-heading {
    align-items: flex-start;
  }

  .calendar-controls {
    gap: 5px;
  }

  .calendar-cell {
    min-height: 68px;
    padding: 4px;
    font-size: 12px;
  }

  .calendar-dominant,
  .calendar-counts {
    font-size: 10px;
  }
}

.justificante-form {
  display: grid;
  gap: 12px;
  max-width: 520px;
}

.justificante-form label {
  display: grid;
  gap: 6px;
}

.justificante-form input {
  padding: 9px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}

.message {
  margin: 12px 0;
  padding: 12px;
  border-radius: 6px;
  background: #f1f5f9;
}

.error-message {
  background: #fee2e2;
  color: #991b1b;
}

.success-message {
  background: #dcfce7;
  color: #166534;
}

.detail-card {
  margin-top: 16px;
}
</style>
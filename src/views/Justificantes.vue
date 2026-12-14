<template>
  <main class="justificantes">
    <header class="page-header">
      <div>
        <h1>{{ pageTitle }}</h1>
        <p>Sesión: {{ store.usuarioLogueado?.nombreuser }} ({{ store.usuarioLogueado?.rol }})</p>
      </div>
      <div class="header-actions">
        <router-link :to="homePath">Volver a mi panel</router-link>
        <button type="button" class="secondary-button" @click="cerrarSesion">Cerrar sesión</button>
      </div>
    </header>

    <p v-if="error" class="error-message" role="alert">{{ error }}</p>
    <p v-if="success" class="success-message" role="status">{{ success }}</p>

    <section v-if="isStudent" class="panel">
      <h2>Enviar justificante</h2>
      <form class="justificante-form" @submit.prevent="crearJustificante">
        <label>
          Motivo
          <input v-model.trim="form.motivo" type="text" maxlength="255" required>
        </label>
        <label>
          Fecha
          <input v-model="form.fecha" type="date" required>
        </label>
        <label>
          Evidencia (URL o referencia opcional)
          <input v-model.trim="form.evidencia" type="text">
        </label>
        <button type="submit" :disabled="enviando">
          {{ enviando ? "Enviando..." : "Enviar justificante" }}
        </button>
      </form>
    </section>

    <section class="panel">
      <div class="section-heading">
        <h2>Registros</h2>
        <button type="button" class="secondary-button" :disabled="cargando" @click="cargarJustificantes">
          Actualizar
        </button>
      </div>
      <p v-if="cargando">Cargando justificantes...</p>
      <p v-else-if="justificantes.length === 0">No hay justificantes registrados.</p>
      <ul v-else class="record-list">
        <li v-for="registro in justificantes" :key="registro.id">
          <div>
            <strong>{{ registro.fecha }} — {{ registro.motivo }}</strong>
            <span>Estado: {{ registro.estado }}</span>
          </div>
          <div class="record-actions">
            <button type="button" class="secondary-button" @click="verDetalle(registro.id)">
              Ver detalle
            </button>
            <template v-if="isTeacher">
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
            </template>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="detalle" class="panel" aria-live="polite">
      <h2>Detalle del justificante #{{ detalle.id }}</h2>
      <p><strong>Motivo:</strong> {{ detalle.motivo }}</p>
      <p><strong>Fecha:</strong> {{ detalle.fecha }}</p>
      <p><strong>Estado:</strong> {{ detalle.estado }}</p>
      <p v-if="detalle.evidencia"><strong>Evidencia:</strong> {{ detalle.evidencia }}</p>
    </section>
  </main>
</template>

<script>
import { api } from "@/services/api";
import { normalizeRole, roleHome } from "@/auth/role-home";
import { store } from "@/store";

export default {
  data() {
    return {
      store,
      justificantes: [],
      detalle: null,
      cargando: false,
      enviando: false,
      savingId: null,
      error: "",
      success: "",
      form: {
        motivo: "",
        fecha: "",
        evidencia: "",
      },
    };
  },
  computed: {
    isStudent() {
      return normalizeRole(store.usuarioLogueado?.rol) === "ESTUDIANTE";
    },
    isTeacher() {
      return normalizeRole(store.usuarioLogueado?.rol) === "DOCENTE";
    },
    pageTitle() {
      return this.isTeacher ? "Revisión de justificantes" : "Mis justificantes";
    },
    homePath() {
      return roleHome(store.usuarioLogueado?.rol);
    },
  },
  mounted() {
    this.cargarJustificantes();
  },
  methods: {
    async cargarJustificantes() {
      this.cargando = true;
      this.error = "";
      try {
        this.justificantes = await api.get("/justificante");
      } catch (error) {
        this.error = error.message;
      } finally {
        this.cargando = false;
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
        await this.cargarJustificantes();
      } catch (error) {
        this.error = error.message;
      } finally {
        this.savingId = null;
      }
    },
    async verDetalle(id) {
      this.error = "";
      this.detalle = null;
      try {
        this.detalle = await api.get(`/justificante/${id}`);
      } catch (error) {
        this.error = error.message;
      }
    },
    async crearJustificante() {
      this.error = "";
      this.success = "";
      this.enviando = true;
      try {
        await api.post("/justificante", {
          motivo: this.form.motivo,
          fecha: this.form.fecha,
          ...(this.form.evidencia ? { evidencia: this.form.evidencia } : {}),
        });
        this.form = { motivo: "", fecha: "", evidencia: "" };
        this.success = "El justificante se envió correctamente.";
        await this.cargarJustificantes();
      } catch (error) {
        this.error = error.message;
      } finally {
        this.enviando = false;
      }
    },
    async cerrarSesion() {
      store.cerrarSesion();
      await this.$router.replace({ name: "login" });
    },
  },
};
</script>

<style scoped>
.justificantes {
  max-width: 900px;
  margin: 0 auto;
  padding: 24px;
  color: #1e293b;
  font-family: Arial, sans-serif;
}

.page-header,
.section-heading,
.record-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.page-header {
  margin-bottom: 24px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.page-header h1,
.panel h2 {
  margin: 0 0 8px;
}

.page-header p,
.record-list span {
  color: #64748b;
}

.panel {
  margin: 16px 0;
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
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

button {
  width: fit-content;
  padding: 9px 14px;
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

.record-list {
  padding: 0;
  list-style: none;
}

.record-list li {
  padding: 12px 0;
  border-top: 1px solid #e2e8f0;
}

.record-list li div {
  display: grid;
  gap: 4px;
}

.record-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.error-message {
  padding: 12px;
  border-radius: 6px;
  background: #fee2e2;
  color: #991b1b;
}

.success-message {
  padding: 12px;
  border-radius: 6px;
  background: #dcfce7;
  color: #166534;
}
</style>

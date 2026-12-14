<template>
  <div class="login-page">
    <div class="login">
      <h1>Control de Asistencia</h1>
      <form @submit.prevent="iniciarSesion">
        <label for="cedula">Cédula</label>
        <input
          id="cedula"
          v-model.trim="cedula"
          type="text"
          inputmode="numeric"
          autocomplete="username"
          placeholder="Cédula"
          required
        >
        <label for="contrasena">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          type="password"
          autocomplete="current-password"
          placeholder="Contraseña"
          required
        >
        <p v-if="error" class="login-error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="cargando">
          {{ cargando ? "Ingresando..." : "Iniciar Sesión" }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import "../assets/CSS/login.css";
import { api } from "@/services/api";
import { roleHome } from "@/auth/role-home";
import { store } from "@/store";

export default {
  data() {
    return {
      cedula: "",
      contrasena: "",
      cargando: false,
      error: this.$route.query.reason === "expired"
        ? "Tu sesión expiró. Inicia sesión nuevamente."
        : "",
    };
  },
  methods: {
    async iniciarSesion() {
      this.cargando = true;
      this.error = "";

      try {
        const authResponse = await api.post(
          "/auth/login",
          { cedula: this.cedula, contrasena: this.contrasena },
          { auth: false },
        );
        store.iniciarSesion(authResponse);
        await this.$router.replace(roleHome(authResponse.user?.rol));
      } catch (error) {
        this.error = error.message || "No se pudo iniciar sesión.";
      } finally {
        this.cargando = false;
      }
    },
  },
};
</script>
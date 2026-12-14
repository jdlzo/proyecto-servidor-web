<template>
  <main class="denegado">
    <h1>Acceso denegado</h1>
    <p>Tu rol no tiene permiso para abrir esta página.</p>
    <RouterLink v-if="homePath !== '/acceso-denegado'" :to="homePath">
      Volver a mi panel
    </RouterLink>
    <button v-if="store.accessToken" type="button" @click="cerrarSesion">
      Cerrar sesión y volver al login
    </button>
    <RouterLink v-else to="/">Ir al login</RouterLink>
  </main>
</template>

<script>
import { roleHome } from "@/auth/role-home";
import { store } from "@/store";

export default {
  data() {
    return { store };
  },
  computed: {
    homePath() {
      return roleHome(this.store.usuarioLogueado?.rol);
    },
  },
  methods: {
    async cerrarSesion() {
      this.store.cerrarSesion();
      await this.$router.replace({ name: "login" });
    },
  },
};
</script>

<style scoped>
.denegado {
  max-width: 600px;
  margin: 80px auto;
  padding: 24px;
  font-family: Arial, sans-serif;
}

button {
  display: block;
  margin-top: 16px;
  padding: 9px 14px;
  border: 0;
  border-radius: 6px;
  background: #4f46e5;
  color: white;
  cursor: pointer;
}
</style>

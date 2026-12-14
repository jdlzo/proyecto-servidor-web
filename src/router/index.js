import { createRouter, createWebHistory } from "vue-router";
import { store } from "@/store";
import { normalizeRole, roleHome } from "@/auth/role-home";
import Login from "../views/Login.vue";
import Dashboard from "../views/Dashboard.vue";
import configuracion from "../views/configuracion.vue";
import Justificantes from "../views/Justificantes.vue";
import AccesoDenegado from "../views/AccesoDenegado.vue";

const routes = [
  {
    path: "/",
    name: "login",
    component: Login,
    meta: { guestOnly: true },
  },
  {
    path: "/justificantes",
    name: "justificantes",
    component: Justificantes,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE", "DOCENTE"] },
  },
  {
    path: "/admin",
    name: "admin",
    component: Dashboard,
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/docente",
    name: "docente",
    component: Dashboard,
    meta: { requiresAuth: true, roles: ["DOCENTE"] },
  },
  {
    path: "/estudiante",
    name: "estudiante",
    component: Dashboard,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/empleado",
    alias: "/Empleado",
    redirect: () => store.accessToken
      ? roleHome(store.usuarioLogueado?.rol)
      : "/",
  },
  {
    path: "/emplea",
    redirect: "/admin",
    meta: { requiresAuth: true },
  },
  {
    path: "/configuracion",
    component: configuracion,
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/acceso-denegado",
    component: AccesoDenegado,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !store.accessToken) {
    return { name: "login" };
  }

  const userRole = normalizeRole(store.usuarioLogueado?.rol);
  const allowedRoles = to.meta.roles?.map(normalizeRole) || [];
  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return { path: "/acceso-denegado" };
  }

  if (to.meta.guestOnly && store.accessToken) {
    return { path: roleHome(store.usuarioLogueado?.rol) };
  }
});

export default router;
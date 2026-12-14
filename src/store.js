import { reactive } from 'vue';
import data from "./data/datos.json";

const SESSION_KEY = 'control-asistencia-session';

function loadSession() {
  const savedSession = localStorage.getItem(SESSION_KEY);
  if (!savedSession) return { accessToken: null, user: null };

  try {
    const session = JSON.parse(savedSession);
    if (
      typeof session?.accessToken === 'string' &&
      session.accessToken.length > 0 &&
      session.user &&
      typeof session.user === 'object'
    ) {
      return session;
    }
  } catch (error) {
    console.warn('Se descartó una sesión local inválida.', error);
    localStorage.removeItem(SESSION_KEY);
    return { accessToken: null, user: null };
  }

  console.warn('Se descartó una sesión local incompleta.');
  localStorage.removeItem(SESSION_KEY);
  return { accessToken: null, user: null };
}

const session = loadSession();

export const store = reactive({
  empleados: data.empleados || data,
  registros: [],
  justificantes: [],
  accessToken: session.accessToken,
  usuarioLogueado: session.user,

  iniciarSesion(authResponse) {
    this.accessToken = authResponse.accessToken;
    this.usuarioLogueado = authResponse.user;
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      accessToken: authResponse.accessToken,
      user: authResponse.user,
    }));
  },

  cerrarSesion() {
    this.accessToken = null;
    this.usuarioLogueado = null;
    localStorage.removeItem(SESSION_KEY);
  }
});
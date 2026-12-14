import { store } from "@/store";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

const fallbackMessages = {
  400: "Los datos enviados no son válidos. Revísalos e inténtalo de nuevo.",
  401: "Debes iniciar sesión para continuar.",
  403: "No tienes permisos para realizar esta acción.",
  404: "No se encontró el recurso solicitado.",
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getErrorMessage(payload, status) {
  const message = payload?.message;

  if (Array.isArray(message)) {
    return message.join(" ");
  }

  if (typeof message === "string" && message.length > 0) {
    return message;
  }

  return fallbackMessages[status] || `Ocurrió un error al comunicarse con la API (${status}).`;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth && store.accessToken) {
    headers.Authorization = `Bearer ${store.accessToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("No se pudo conectar con la API. Comprueba que el servidor esté iniciado.");
  }

  const responseText = await response.text();
  let payload = null;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = { message: responseText };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && headers.Authorization) {
      store.cerrarSesion();
      window.dispatchEvent(new Event("auth:expired"));
    }
    throw new ApiError(response.status, getErrorMessage(payload, response.status));
  }

  return payload;
}

export const api = {
  get(path) {
    return request(path);
  },
  post(path, body, options = {}) {
    return request(path, { ...options, method: "POST", body });
  },
  patch(path, body, options = {}) {
    return request(path, { ...options, method: "PATCH", body });
  },
  delete(path, options = {}) {
    return request(path, { ...options, method: "DELETE" });
  },
};

import * as authStorage from "./authStorage.js";

// La URL del API Gateway se resuelve en este orden:
// 1) window.__EVENTOSPRO_CONFIG__.apiUrl -> configuración runtime en AWS (dist/config.js)
// 2) VITE_API_URL -> variable incrustada al compilar (npm run build)
// 3) localhost:8080 -> desarrollo local
const API_URL_CONFIG = typeof window !== "undefined" ? window.__EVENTOSPRO_CONFIG__?.apiUrl : "";
const BASE_URL = (API_URL_CONFIG || import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

export class ApiError extends Error {
    constructor(mensaje, status) {
        super(mensaje);
        this.name = "ApiError";
        this.status = status;
    }
}

async function refrescarDesdeStorage() {
    const refreshToken = authStorage.getRefreshToken();
    if (!refreshToken) return null;
    try {
        const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ refreshToken })
        });
        if (!response.ok) {
            authStorage.limpiarSesion();
            return null;
        }
        const datos = await response.json();
        authStorage.actualizarTokens({
            accessToken: datos.accessToken,
            refreshToken: datos.refreshToken
        });
        return datos.accessToken;
    } catch {
        authStorage.limpiarSesion();
        return null;
    }
}

// Los tokens se leen desde el primer render: los efectos de los contexts hijos se
// ejecutan antes que los de SesionProvider y necesitan el Authorization header.
let auth = {
    getAccessToken: authStorage.getAccesstoken,
    getRefreshToken: authStorage.getRefreshToken,
    guardarTokens: authStorage.actualizarTokens,
    limpiar: authStorage.limpiarSesion,
    refrescar: refrescarDesdeStorage
};

export function configurarAuth(nuevaAuth) {
    auth = { ...auth, ...nuevaAuth };
}

async function leerError(response) {
    try {
        const data = await response.json();
        return data.error || data.message || `Error ${response.status}`;
    } catch {
        return `Error ${response.status}`;
    }
}

async function solicitar(path, { method = "GET", body, auth: usaAuth = true, reintentar = true } = {}) {
    const headers = { Accept: "application/json" };
    const token = usaAuth ? auth.getAccessToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    if (response.status === 401 && usaAuth && reintentar) {
        const nuevoToken = await auth.refrescar();
        if (nuevoToken) {
            return solicitar(path, { method, body, auth: usaAuth, reintentar: false });
        }
    }

    if (!response.ok) {
        throw new ApiError(await leerError(response), response.status);
    }

    if (response.status === 204) return null;
    const texto = await response.text();
    return texto ? JSON.parse(texto) : null;
}

export const api = {
    get: (path, options) => solicitar(path, { ...options, method: "GET" }),
    post: (path, body, options) => solicitar(path, { ...options, method: "POST", body }),
    put: (path, body, options) => solicitar(path, { ...options, method: "PUT", body }),
    del: (path, options) => solicitar(path, { ...options, method: "DELETE" })
};

export const API_URL = BASE_URL;

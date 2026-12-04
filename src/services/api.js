import * as authStorage from "./authStorage.js";

// La URL del API Gateway se resuelve en este orden:
// 1) window.__EVENTOSPRO_CONFIG__.apiUrl -> configuración runtime en AWS (dist/config.js)
// 2) VITE_API_URL -> variable incrustada al compilar (npm run build)
// 3) localhost:8080 -> desarrollo local
const API_URL_CONFIG = typeof window !== "undefined" ? window.__EVENTOSPRO_CONFIG__?.apiUrl : "";
const BASE_URL = (API_URL_CONFIG || import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

// El frontend nunca conoce los nombres internos de los microservicios: siempre
// pide una ruta /api/... y esta capa la traduce al alias público /api/v1/...
// cuando el Gateway tiene la máscara configurada. Si el Gateway todavía no la
// tiene, se usan las rutas directas para no romper el desarrollo local.
export const RUTAS_ENMASCARADAS = [
    ["/api/reportes/eventos", "/api/v1/agenda/indicadores"],
    ["/api/reportes/tienda", "/api/v1/tienda/indicadores"],
    ["/api/reportes/consolidado", "/api/v1/indicadores"],
    ["/api/proveedores-maestro", "/api/v1/aliados"],
    ["/api/notificaciones", "/api/v1/avisos"],
    ["/api/auditoria", "/api/v1/trazabilidad"],
    ["/api/productos", "/api/v1/tienda/catalogo"],
    ["/api/categorias", "/api/v1/tienda/categorias"],
    ["/api/ordenes", "/api/v1/tienda/ordenes"],
    ["/api/usuarios", "/api/v1/cuentas/usuarios"],
    ["/api/eventos", "/api/v1/agenda/eventos"],
    ["/api/proveedores", "/api/v1/agenda/aliados"],
    ["/api/contenido", "/api/v1/publicaciones"],
    ["/api/reservas", "/api/v1/salas"],
    ["/api/pagos", "/api/v1/cobros"],
    ["/api/auth", "/api/v1/cuentas/sesion"]
];

let mascaraDetectada = null;
let deteccionEnCurso = null;

export function rutaPublica(path) {
    const [ruta, query] = path.split("?");
    for (const [interno, publico] of RUTAS_ENMASCARADAS) {
        if (ruta === interno || ruta.startsWith(`${interno}/`)) {
            return `${publico}${ruta.slice(interno.length)}${query ? `?${query}` : ""}`;
        }
    }
    return path;
}

// Se sondean rutas públicas que solo existen si el Gateway ya fue enmascarado.
// Un 401/403 también confirma que la ruta existe (el servicio está protegido).
// Se prueban varias para tolerar una configuración parcial del Gateway.
const SONDAS_MASCARA = ["/api/v1/tienda/catalogo", "/api/v1/indicadores/salud"];

export async function detectarRutasEnmascaradas() {
    if (mascaraDetectada !== null) return mascaraDetectada;
    if (!deteccionEnCurso) {
        deteccionEnCurso = (async () => {
            const resultados = await Promise.allSettled(
                SONDAS_MASCARA.map((ruta) =>
                    fetch(`${BASE_URL}${ruta}`, { headers: { Accept: "application/json" } })
                )
            );
            mascaraDetectada = resultados.some(
                (resultado) =>
                    resultado.status === "fulfilled" &&
                    resultado.value.status !== 404 &&
                    resultado.value.status !== 503
            );
            return mascaraDetectada;
        })();
    }
    return deteccionEnCurso;
}

export function usandoRutasEnmascaradas() {
    return mascaraDetectada === true;
}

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
        const datos = await solicitar("/api/auth/refresh", {
            method: "POST",
            body: { refreshToken },
            auth: false,
            reintentar: false
        });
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

function enviar(path, enmascarar, method, headers, body) {
    const destino = enmascarar ? rutaPublica(path) : path;
    return fetch(`${BASE_URL}${destino}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

async function solicitar(path, { method = "GET", body, auth: usaAuth = true, reintentar = true } = {}) {
    const headers = { Accept: "application/json" };
    const token = usaAuth ? auth.getAccessToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const conMascara = await detectarRutasEnmascaradas();
    let response = await enviar(path, conMascara, method, headers, body);

    // Configuración parcial del Gateway: si la máscara no cubre esta ruta,
    // se reintenta una vez contra la ruta directa.
    if (conMascara && response.status === 404 && rutaPublica(path) !== path) {
        response = await enviar(path, false, method, headers, body);
    }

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

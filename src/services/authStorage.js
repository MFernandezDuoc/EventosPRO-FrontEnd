const KEY_ACCESS = "eventospro_access_token";
const KEY_REFRESH = "eventospro_refresh_token";
const KEY_USUARIO = "eventospro_usuario";

function leer(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function guardar(key, valor) {
    try {
        localStorage.setItem(key, JSON.stringify(valor));
    } catch (error) {
        console.error("No se pudo guardar la sesión:", error);
    }
}

export function getAccesstoken() {
    return leer(KEY_ACCESS);
}

export function getRefreshToken() {
    return leer(KEY_REFRESH);
}

export function getUsuarioGuardado() {
    return leer(KEY_USUARIO);
}

export function guardarSesion({ accessToken, refreshToken, usuario }) {
    guardar(KEY_ACCESS, accessToken);
    guardar(KEY_REFRESH, refreshToken);
    guardar(KEY_USUARIO, usuario);
}

export function actualizarTokens({ accessToken, refreshToken }) {
    guardar(KEY_ACCESS, accessToken);
    guardar(KEY_REFRESH, refreshToken);
}

export function limpiarSesion() {
    localStorage.removeItem(KEY_ACCESS);
    localStorage.removeItem(KEY_REFRESH);
    localStorage.removeItem(KEY_USUARIO);
    localStorage.removeItem("eventospro_sesion_admin");
}

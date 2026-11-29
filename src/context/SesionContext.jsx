import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { api, configurarAuth } from "../services/api.js";
import * as authStorage from "../services/authStorage.js";

const SesionContext = createContext(null);

export function SesionProvider({ children }) {
    const [usuario, setUsuario] = useState(() => authStorage.getUsuarioGuardado());
    const [cargando, setCargando] = useState(true);
    const accessRef = useRef(authStorage.getAccesstoken());
    const refreshRef = useRef(authStorage.getRefreshToken());

    const aplicarSesion = useCallback((datos) => {
        if (datos?.accessToken) {
            accessRef.current = datos.accessToken;
            refreshRef.current = datos.refreshToken ?? refreshRef.current;
            authStorage.actualizarTokens({
                accessToken: datos.accessToken,
                refreshToken: refreshRef.current
            });
        } else {
            authStorage.guardarSesion({
                accessToken: accessRef.current,
                refreshToken: refreshRef.current,
                usuario: datos
            });
        }
        setUsuario(datos?.usuario ?? datos ?? null);
    }, []);

    const limpiar = useCallback(() => {
        accessRef.current = null;
        refreshRef.current = null;
        authStorage.limpiarSesion();
        setUsuario(null);
    }, []);

    const refrescar = useCallback(async () => {
        if (!refreshRef.current) return null;
        try {
            const datos = await api.post(
                "/api/auth/refresh",
                { refreshToken: refreshRef.current },
                { auth: false }
            );
            aplicarSesion(datos);
            return datos.accessToken;
        } catch {
            limpiar();
            return null;
        }
    }, [aplicarSesion, limpiar]);

    useEffect(() => {
        configurarAuth({
            getAccessToken: () => accessRef.current,
            getRefreshToken: () => refreshRef.current,
            guardarTokens: aplicarSesion,
            limpiar,
            refrescar
        });
    }, [aplicarSesion, limpiar, refrescar]);

    useEffect(() => {
        let activo = true;
        async function validar() {
            if (!accessRef.current) {
                if (activo) setCargando(false);
                return;
            }
            try {
                const datos = await api.get("/api/auth/me");
                if (activo) aplicarSesion(datos);
            } catch {
                await refrescar();
            } finally {
                if (activo) setCargando(false);
            }
        }
        validar();
        return () => {
            activo = false;
        };
    }, [aplicarSesion, refrescar]);

    const login = useCallback(
        async (email, password) => {
            const datos = await api.post("/api/auth/login", { email, password }, { auth: false });
            aplicarSesion(datos);
            return datos.usuario;
        },
        [aplicarSesion]
    );

    const registrar = useCallback(
        async (datosRegistro) => {
            const datos = await api.post("/api/auth/register", datosRegistro, { auth: false });
            aplicarSesion(datos);
            return datos.usuario;
        },
        [aplicarSesion]
    );

    const logout = useCallback(() => {
        limpiar();
    }, [limpiar]);

    const valor = useMemo(() => {
        const rol = usuario?.rol;
        return {
            usuario,
            cargando,
            esAdmin: rol === "ADMIN",
            esProveedor: rol === "PROVEEDOR",
            esCliente: rol === "CLIENTE",
            sesionAdmin: rol === "ADMIN" ? { usuario: usuario.email, fecha: new Date().toISOString() } : null,
            login,
            registrar,
            logout,
            refrescar,
            iniciarSesionAdmin: login,
            cerrarSesionAdmin: logout
        };
    }, [usuario, cargando, login, registrar, logout, refrescar]);

    return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
    const ctx = useContext(SesionContext);
    if (!ctx) throw new Error("useSesion() debe usarse dentro de <SesionProvider>");
    return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, detectarRutasEnmascaradas } from "../services/api.js";
import { useSesion } from "./SesionContext.jsx";

const PlataformaContext = createContext(null);

// Servicios incorporados en la versión de 10 microservicios. El frontend los
// consume a través de las rutas internas y la capa api.js las enmascara.
const VACIO = [];

export function PlataformaProvider({ children }) {
    const { esAdmin } = useSesion();

    const [pagos, setPagos] = useState(VACIO);
    const [notificaciones, setNotificaciones] = useState(VACIO);
    const [proveedoresMaestro, setProveedoresMaestro] = useState(VACIO);
    const [reservas, setReservas] = useState(VACIO);
    const [auditoria, setAuditoria] = useState(VACIO);
    const [articulos, setArticulos] = useState(VACIO);
    const [consolidado, setConsolidado] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [usandoMascara, setUsandoMascara] = useState(false);

    const cargarArticulos = useCallback(async () => {
        try {
            const datos = await api.get("/api/contenido", { auth: false });
            setArticulos(Array.isArray(datos) ? datos : []);
        } catch {
            setArticulos([]);
        }
    }, []);

    const cargarAdministracion = useCallback(async () => {
        if (!esAdmin) {
            setPagos([]);
            setNotificaciones([]);
            setProveedoresMaestro([]);
            setReservas([]);
            setAuditoria([]);
            setConsolidado(null);
            return;
        }

        const resultados = await Promise.allSettled([
            api.get("/api/pagos"),
            api.get("/api/notificaciones"),
            api.get("/api/proveedores-maestro"),
            api.get("/api/reservas"),
            api.get("/api/auditoria"),
            api.get("/api/reportes/consolidado")
        ]);

        const [rPagos, rNotificaciones, rProveedores, rReservas, rAuditoria, rConsolidado] = resultados;

        if (rPagos.status === "fulfilled") setPagos(rPagos.value ?? []);
        if (rNotificaciones.status === "fulfilled") setNotificaciones(rNotificaciones.value ?? []);
        if (rProveedores.status === "fulfilled") setProveedoresMaestro(rProveedores.value ?? []);
        if (rReservas.status === "fulfilled") setReservas(rReservas.value ?? []);
        if (rAuditoria.status === "fulfilled") setAuditoria(rAuditoria.value ?? []);
        if (rConsolidado.status === "fulfilled") setConsolidado(rConsolidado.value ?? null);

        const fallidos = resultados.filter((r) => r.status === "rejected");
        setError(
            fallidos.length > 0
                ? `${fallidos.length} servicio(s) no respondieron. Verifica que el Gateway tenga las rutas configuradas.`
                : null
        );
    }, [esAdmin]);

    const recargarTodo = useCallback(async () => {
        await Promise.allSettled([cargarArticulos(), cargarAdministracion()]);
    }, [cargarArticulos, cargarAdministracion]);

    useEffect(() => {
        let activo = true;
        detectarRutasEnmascaradas().then((valor) => {
            if (activo) setUsandoMascara(valor);
        });
        return () => {
            activo = false;
        };
    }, []);

    useEffect(() => {
        setCargando(true);
        Promise.allSettled([cargarArticulos(), cargarAdministracion()]).finally(() => setCargando(false));
    }, [cargarArticulos, cargarAdministracion]);

    // ===== Pagos =====
    const crearPago = useCallback(async (pago) => {
        const creado = await api.post("/api/pagos", pago);
        setPagos((prev) => [creado, ...prev]);
        return creado;
    }, []);

    const actualizarPago = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/pagos/${id}`, cambios);
        setPagos((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
        return actualizado;
    }, []);

    const eliminarPago = useCallback(async (id) => {
        await api.del(`/api/pagos/${id}`);
        setPagos((prev) => prev.filter((p) => p.id !== id));
        return true;
    }, []);

    const reembolsarPago = useCallback(async (id) => {
        const actualizado = await api.put(`/api/pagos/${id}/reembolso`, {});
        setPagos((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
        return actualizado;
    }, []);

    // ===== Notificaciones =====
    const crearNotificacion = useCallback(async (notificacion) => {
        const creada = await api.post("/api/notificaciones", notificacion);
        setNotificaciones((prev) => [creada, ...prev]);
        return creada;
    }, []);

    const actualizarNotificacion = useCallback(async (id, cambios) => {
        const actualizada = await api.put(`/api/notificaciones/${id}`, cambios);
        setNotificaciones((prev) => prev.map((n) => (n.id === id ? actualizada : n)));
        return actualizada;
    }, []);

    const eliminarNotificacion = useCallback(async (id) => {
        await api.del(`/api/notificaciones/${id}`);
        setNotificaciones((prev) => prev.filter((n) => n.id !== id));
        return true;
    }, []);

    const marcarNotificacionLeida = useCallback(async (id) => {
        const actualizada = await api.put(`/api/notificaciones/${id}/leida`, {});
        setNotificaciones((prev) => prev.map((n) => (n.id === id ? actualizada : n)));
        return actualizada;
    }, []);

    // ===== Proveedores maestro =====
    const crearProveedorMaestro = useCallback(async (proveedor) => {
        const creado = await api.post("/api/proveedores-maestro", proveedor);
        setProveedoresMaestro((prev) => [creado, ...prev]);
        return creado;
    }, []);

    const actualizarProveedorMaestro = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/proveedores-maestro/${id}`, cambios);
        setProveedoresMaestro((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
        return actualizado;
    }, []);

    const eliminarProveedorMaestro = useCallback(async (id) => {
        await api.del(`/api/proveedores-maestro/${id}`);
        setProveedoresMaestro((prev) => prev.filter((p) => p.id !== id));
        return true;
    }, []);

    const cambiarEstadoProveedorMaestro = useCallback(async (id, estado) => {
        const actualizado = await api.put(`/api/proveedores-maestro/${id}/estado?estado=${encodeURIComponent(estado)}`, {});
        setProveedoresMaestro((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
        return actualizado;
    }, []);

    // ===== Contenido / Blog =====
    const crearArticulo = useCallback(async (articulo) => {
        const creado = await api.post("/api/contenido", articulo);
        setArticulos((prev) => [creado, ...prev]);
        return creado;
    }, []);

    const actualizarArticulo = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/contenido/${id}`, cambios);
        setArticulos((prev) => prev.map((a) => (a.id === id ? actualizado : a)));
        return actualizado;
    }, []);

    const eliminarArticulo = useCallback(async (id) => {
        await api.del(`/api/contenido/${id}`);
        setArticulos((prev) => prev.filter((a) => a.id !== id));
        return true;
    }, []);

    // ===== Auditoría =====
    const crearRegistroAuditoria = useCallback(async (registro) => {
        const creado = await api.post("/api/auditoria", registro);
        setAuditoria((prev) => [creado, ...prev]);
        return creado;
    }, []);

    const actualizarRegistroAuditoria = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/auditoria/${id}`, cambios);
        setAuditoria((prev) => prev.map((a) => (a.id === id ? actualizado : a)));
        return actualizado;
    }, []);

    const eliminarRegistroAuditoria = useCallback(async (id) => {
        await api.del(`/api/auditoria/${id}`);
        setAuditoria((prev) => prev.filter((a) => a.id !== id));
        return true;
    }, []);

    const limpiarAuditoria = useCallback(async () => {
        await api.del("/api/auditoria");
        setAuditoria([]);
        return true;
    }, []);

    // ===== Reservas =====
    const crearReserva = useCallback(async (reserva) => {
        const creada = await api.post("/api/reservas", reserva);
        setReservas((prev) => [creada, ...prev]);
        return creada;
    }, []);

    const actualizarReserva = useCallback(async (id, cambios) => {
        const actualizada = await api.put(`/api/reservas/${id}`, cambios);
        setReservas((prev) => prev.map((r) => (r.id === id ? actualizada : r)));
        return actualizada;
    }, []);

    const eliminarReserva = useCallback(async (id) => {
        await api.del(`/api/reservas/${id}`);
        setReservas((prev) => prev.filter((r) => r.id !== id));
        return true;
    }, []);

    const consultarDisponibilidad = useCallback(async (salon, fecha) => {
        return api.get(
            `/api/reservas/disponibilidad?salon=${encodeURIComponent(salon)}&fecha=${encodeURIComponent(fecha)}`,
            { auth: false }
        );
    }, []);

    const valor = useMemo(
        () => ({
            pagos,
            notificaciones,
            proveedoresMaestro,
            reservas,
            auditoria,
            articulos,
            consolidado,
            cargando,
            error,
            usandoMascara,
            recargarTodo,
            recargarArticulos: cargarArticulos,
            crearPago,
            actualizarPago,
            eliminarPago,
            reembolsarPago,
            crearNotificacion,
            actualizarNotificacion,
            eliminarNotificacion,
            marcarNotificacionLeida,
            crearProveedorMaestro,
            actualizarProveedorMaestro,
            eliminarProveedorMaestro,
            cambiarEstadoProveedorMaestro,
            crearArticulo,
            actualizarArticulo,
            eliminarArticulo,
            crearRegistroAuditoria,
            actualizarRegistroAuditoria,
            eliminarRegistroAuditoria,
            limpiarAuditoria,
            crearReserva,
            actualizarReserva,
            eliminarReserva,
            consultarDisponibilidad
        }),
        [
            pagos,
            notificaciones,
            proveedoresMaestro,
            reservas,
            auditoria,
            articulos,
            consolidado,
            cargando,
            error,
            usandoMascara,
            recargarTodo,
            cargarArticulos,
            crearPago,
            actualizarPago,
            eliminarPago,
            reembolsarPago,
            crearNotificacion,
            actualizarNotificacion,
            eliminarNotificacion,
            marcarNotificacionLeida,
            crearProveedorMaestro,
            actualizarProveedorMaestro,
            eliminarProveedorMaestro,
            cambiarEstadoProveedorMaestro,
            crearArticulo,
            actualizarArticulo,
            eliminarArticulo,
            crearRegistroAuditoria,
            actualizarRegistroAuditoria,
            eliminarRegistroAuditoria,
            limpiarAuditoria,
            crearReserva,
            actualizarReserva,
            eliminarReserva,
            consultarDisponibilidad
        ]
    );

    return <PlataformaContext.Provider value={valor}>{children}</PlataformaContext.Provider>;
}

export function usePlataforma() {
    const ctx = useContext(PlataformaContext);
    if (!ctx) throw new Error("usePlataforma() debe usarse dentro de <PlataformaProvider>");
    return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api } from "../services/api.js";
import { hayConflicto, siguienteEstado } from "../utils/eventos.js";
import { useSesion } from "./SesionContext.jsx";

const EventosContext = createContext(null);

export function EventosProvider({ children }) {
    const { esAdmin, esProveedor, sesionAdmin, login, logout, registrar } = useSesion();
    const [eventos, setEventos] = useState([]);
    const [salones, setSalones] = useState([]);
    const [servicios, setServicios] = useState([]);
    const [estadosProveedor, setEstadosProveedor] = useState({});
    const [usuarios, setUsuarios] = useState([]);
    const [reporte, setReporte] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);

    const cargarEventos = useCallback(async () => {
        try {
            const lista = await api.get("/api/eventos", { auth: false });
            setEventos(lista ?? []);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, []);

    const cargarCatalogos = useCallback(async () => {
        try {
            const [listaSalones, listaServicios] = await Promise.all([
                api.get("/api/eventos/salones", { auth: false }),
                api.get("/api/eventos/servicios", { auth: false })
            ]);
            setSalones(listaSalones ?? []);
            setServicios(listaServicios ?? []);
        } catch (err) {
            setError(err.message);
        }
    }, []);

    const cargarProveedores = useCallback(async () => {
        if (!esAdmin && !esProveedor) {
            setEstadosProveedor({});
            return;
        }
        try {
            const asignaciones = await api.get("/api/proveedores");
            setEstadosProveedor(
                (asignaciones ?? []).reduce((acc, item) => {
                    acc[item.idAsignacion] = item.estado;
                    return acc;
                }, {})
            );
        } catch (err) {
            setError(err.message);
        }
    }, [esAdmin, esProveedor]);

    const cargarUsuarios = useCallback(async () => {
        if (!esAdmin) {
            setUsuarios([]);
            return;
        }
        try {
            const lista = await api.get("/api/usuarios");
            setUsuarios(lista ?? []);
        } catch (err) {
            setError(err.message);
        }
    }, [esAdmin]);

    const cargarReporte = useCallback(async () => {
        if (!esAdmin) {
            setReporte(null);
            return;
        }
        try {
            const datos = await api.get("/api/reportes/eventos");
            setReporte(datos);
        } catch (err) {
            setError(err.message);
        }
    }, [esAdmin]);

    useEffect(() => {
        cargarEventos();
        cargarCatalogos();
    }, [cargarEventos, cargarCatalogos]);

    useEffect(() => {
        cargarProveedores();
        cargarUsuarios();
        cargarReporte();
    }, [cargarProveedores, cargarUsuarios, cargarReporte]);

    const agregarEvento = useCallback(async (evento) => {
        const creado = await api.post("/api/eventos", evento, { auth: false });
        setEventos((prev) => [...prev, creado]);
        return creado;
    }, []);

    const actualizarEvento = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/eventos/${id}`, cambios);
        setEventos((prev) => prev.map((ev) => (ev.id === id ? actualizado : ev)));
        return actualizado;
    }, []);

    const actualizarEstado = useCallback(
        async (id, nuevoEstado) => actualizarEvento(id, { estado: nuevoEstado }),
        [actualizarEvento]
    );

    const avanzarEstado = useCallback(async (id) => {
        const actualizado = await api.post(`/api/eventos/${id}/siguiente-estado`);
        setEventos((prev) => prev.map((ev) => (ev.id === id ? actualizado : ev)));
        return actualizado;
    }, []);

    const eliminarEvento = useCallback(async (id) => {
        await api.del(`/api/eventos/${id}`);
        setEventos((prev) => prev.filter((ev) => ev.id !== id));
        return true;
    }, []);

    const existeConflicto = useCallback(
        (salonCodigo, fecha, idExcluir) => hayConflicto(eventos, salonCodigo, fecha, idExcluir),
        [eventos]
    );

    const agregarUsuario = useCallback(
        async (usuario) => {
            const creado = await registrar({
                nombre: usuario.nombre,
                empresa: usuario.empresa,
                email: usuario.email,
                password: usuario.password,
                telefono: usuario.telefono
            });
            setUsuarios((prev) => [...prev, creado]);
            return creado;
        },
        [registrar]
    );

    const setEstadoProveedor = useCallback(async (servicioId, estado) => {
        const actualizado = await api.put(`/api/proveedores/${servicioId}/estado`, { estado });
        setEstadosProveedor((prev) => ({ ...prev, [servicioId]: actualizado.estado }));
        return actualizado;
    }, []);

    const getEstadoProveedor = useCallback(
        (servicioId) => estadosProveedor[servicioId] ?? null,
        [estadosProveedor]
    );

    const reiniciarDatos = useCallback(async () => {
        await api.post("/api/reportes/eventos/reiniciar");
        await Promise.all([cargarEventos(), cargarProveedores(), cargarReporte()]);
    }, [cargarEventos, cargarProveedores, cargarReporte]);

    const valor = useMemo(
        () => ({
            eventos,
            salones,
            servicios,
            estadosProveedor,
            usuarios,
            reporte,
            sesionAdmin,
            cargando,
            error,
            recargar: cargarEventos,
            recargarReporte: cargarReporte,
            agregarEvento,
            actualizarEvento,
            actualizarEstado,
            avanzarEstado,
            eliminarEvento,
            existeConflicto,
            agregarUsuario,
            setEstadoProveedor,
            getEstadoProveedor,
            iniciarSesionAdmin: login,
            cerrarSesionAdmin: logout,
            reiniciarDatos,
            siguienteEstado
        }),
        [
            eventos,
            salones,
            servicios,
            estadosProveedor,
            usuarios,
            reporte,
            sesionAdmin,
            cargando,
            error,
            cargarEventos,
            cargarReporte,
            agregarEvento,
            actualizarEvento,
            actualizarEstado,
            avanzarEstado,
            eliminarEvento,
            existeConflicto,
            agregarUsuario,
            setEstadoProveedor,
            getEstadoProveedor,
            login,
            logout,
            reiniciarDatos
        ]
    );

    return <EventosContext.Provider value={valor}>{children}</EventosContext.Provider>;
}

export function useEventos() {
    const ctx = useContext(EventosContext);
    if (!ctx) throw new Error("useEventos() debe usarse dentro de <EventosProvider>");
    return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api } from "../services/api.js";
import { useSesion } from "./SesionContext.jsx";

const TiendaContext = createContext(null);

export function TiendaProvider({ children }) {
    const { esAdmin } = useSesion();
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [ordenes, setOrdenes] = useState([]);
    const [usuarios, setUsuarios] = useState([]);
    const [reporteTienda, setReporteTienda] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);

    const cargarDatosPublicos = useCallback(async () => {
        try {
            const [listaProductos, listaCategorias] = await Promise.all([
                api.get("/api/productos", { auth: false }),
                api.get("/api/categorias", { auth: false })
            ]);
            setProductos(listaProductos ?? []);
            setCategorias(listaCategorias ?? []);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }, []);

    const cargarDatosAdmin = useCallback(async () => {
        if (!esAdmin) {
            setOrdenes([]);
            setUsuarios([]);
            setReporteTienda(null);
            return;
        }
        try {
            const [listaOrdenes, listaUsuarios, datosReporte] = await Promise.all([
                api.get("/api/ordenes"),
                api.get("/api/usuarios"),
                api.get("/api/reportes/tienda")
            ]);
            setOrdenes(listaOrdenes ?? []);
            setUsuarios(listaUsuarios ?? []);
            setReporteTienda(datosReporte);
        } catch (err) {
            setError(err.message);
        }
    }, [esAdmin]);

    useEffect(() => {
        cargarDatosPublicos();
    }, [cargarDatosPublicos]);

    useEffect(() => {
        cargarDatosAdmin();
    }, [cargarDatosAdmin]);

    const crearProducto = useCallback(async (producto) => {
        const creado = await api.post("/api/productos", producto);
        setProductos((prev) => [...prev, creado]);
        return creado;
    }, []);

    const actualizarProducto = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/productos/${id}`, cambios);
        setProductos((prev) => prev.map((p) => (p.id === id ? actualizado : p)));
        return actualizado;
    }, []);

    const eliminarProducto = useCallback(async (id) => {
        await api.del(`/api/productos/${id}`);
        setProductos((prev) => prev.filter((p) => p.id !== id));
        return true;
    }, []);

    const crearCategoria = useCallback(async (categoria) => {
        const creada = await api.post("/api/categorias", categoria);
        setCategorias((prev) => [...prev, creada]);
        return creada;
    }, []);

    const actualizarCategoria = useCallback(async (id, cambios) => {
        const actualizada = await api.put(`/api/categorias/${id}`, cambios);
        setCategorias((prev) => prev.map((c) => (c.id === id ? actualizada : c)));
        return actualizada;
    }, []);

    const eliminarCategoria = useCallback(async (id) => {
        await api.del(`/api/categorias/${id}`);
        setCategorias((prev) => prev.filter((c) => c.id !== id));
        return true;
    }, []);

    const crearOrden = useCallback(async (orden) => {
        const creada = await api.post("/api/ordenes", orden, { auth: false });
        setOrdenes((prev) => [...prev, creada]);
        return creada;
    }, []);

    const actualizarOrden = useCallback(async (id, cambios) => {
        const actualizada = await api.put(`/api/ordenes/${id}`, cambios);
        setOrdenes((prev) => prev.map((o) => (o.id === id ? actualizada : o)));
        return actualizada;
    }, []);

    const devolverOrden = useCallback(async (id) => {
        const devuelta = await api.put(`/api/ordenes/${id}/devolucion`, {});
        setOrdenes((prev) => prev.map((o) => (o.id === id ? devuelta : o)));
        return devuelta;
    }, []);

    const eliminarOrden = useCallback(async (id) => {
        await api.del(`/api/ordenes/${id}`);
        setOrdenes((prev) => prev.filter((o) => o.id !== id));
        return true;
    }, []);

    const crearUsuario = useCallback(async (usuario) => {
        return api.post("/api/usuarios", usuario);
    }, []);

    const actualizarUsuario = useCallback(async (id, cambios) => {
        const actualizado = await api.put(`/api/usuarios/${id}`, cambios);
        setUsuarios((prev) => prev.map((u) => (u.id === id ? actualizado : u)));
        return actualizado;
    }, []);

    const eliminarUsuario = useCallback(async (id) => {
        await api.del(`/api/usuarios/${id}`);
        setUsuarios((prev) => prev.filter((u) => u.id !== id));
        return true;
    }, []);

    const getProductoById = useCallback(
        (id) => productos.find((p) => p.id === id || p.codigo === id) ?? null,
        [productos]
    );
    const getCategoriaById = useCallback(
        (id) => categorias.find((c) => c.id === id || c.codigo === id) ?? null,
        [categorias]
    );
    const getOrdenById = useCallback((id) => ordenes.find((o) => o.id === id) ?? null, [ordenes]);
    const getUsuarioById = useCallback((id) => usuarios.find((u) => u.id === id) ?? null, [usuarios]);
    const getProductosEnOferta = useCallback(() => productos.filter((p) => p.oferta), [productos]);
    const getProductosPorCategoria = useCallback(
        (categoria) => productos.filter((p) => p.categoria === categoria),
        [productos]
    );

    const valor = useMemo(
        () => ({
            productos,
            categorias,
            ordenes,
            usuarios,
            reporteTienda,
            cargando,
            error,
            recargar: cargarDatosPublicos,
            recargarReporteTienda: cargarDatosAdmin,
            getProductos: () => productos,
            getProductoById,
            getCategorias: () => categorias,
            getCategoriaById,
            getOrdenes: () => ordenes,
            getOrdenById,
            getUsuarios: () => usuarios,
            getUsuarioById,
            getProductosEnOferta,
            getProductosPorCategoria,
            crearProducto,
            actualizarProducto,
            eliminarProducto,
            crearCategoria,
            actualizarCategoria,
            eliminarCategoria,
            crearOrden,
            actualizarOrden,
            devolverOrden,
            eliminarOrden,
            crearUsuario,
            actualizarUsuario,
            eliminarUsuario
        }),
        [
            productos,
            categorias,
            ordenes,
            usuarios,
            reporteTienda,
            cargando,
            error,
            cargarDatosPublicos,
            cargarDatosAdmin,
            getProductoById,
            getCategoriaById,
            getOrdenById,
            getUsuarioById,
            getProductosEnOferta,
            getProductosPorCategoria,
            crearProducto,
            actualizarProducto,
            eliminarProducto,
            crearCategoria,
            actualizarCategoria,
            eliminarCategoria,
            crearOrden,
            actualizarOrden,
            devolverOrden,
            eliminarOrden,
            crearUsuario,
            actualizarUsuario,
            eliminarUsuario
        ]
    );

    return <TiendaContext.Provider value={valor}>{children}</TiendaContext.Provider>;
}

export function useTienda() {
    const ctx = useContext(TiendaContext);
    if (!ctx) throw new Error("useTienda() debe usarse dentro de <TiendaProvider>");
    return ctx;
}

import { Badge, Button, Card, Col, Container, Form, Row, Table } from "react-bootstrap";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useSesion } from "../context/SesionContext.jsx";
import { useTienda } from "../context/TiendaContext.jsx";
import { formatoCLP } from "../utils/eventos.js";

const FORM_PRODUCTO = { nombre: "", codigo: "", precio: "", descripcion: "", categoria: "Salones" };

export function AdminProductos() {
    const { productos, crearProducto, eliminarProducto } = useTienda();
    const [mostrarForm, setMostrarForm] = useState(false);
    const [form, setForm] = useState(FORM_PRODUCTO);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            await crearProducto({ ...form, precio: Number(form.precio), stock: 100, tipo: "salon", oferta: false, destacado: false });
            setMostrarForm(false);
            setForm(FORM_PRODUCTO);
        } catch (err) {
            setError(err.message);
        }
    };

    const eliminar = async (id) => {
        if (confirm("¿Eliminar producto?")) {
            try {
                await eliminarProducto(id);
            } catch (err) {
                setError(err.message);
            }
        }
    };

    return (
        <Container className="py-4">
            <div className="d-flex justify-content-between mb-4">
                <h1>Productos</h1>
                <div>
                    <Button onClick={() => setMostrarForm(!mostrarForm)} variant="primary" className="me-2">Nuevo Producto</Button>
                    <Button as={Link} to="/admin/productos-criticos" variant="warning" className="me-2">Productos Críticos</Button>
                    <Button as={Link} to="/admin/productos-reportes" variant="info">Reportes</Button>
                </div>
            </div>
            {error && <Badge bg="danger" className="mb-3">{error}</Badge>}
            {mostrarForm && (
                <Card className="mb-4">
                    <Card.Body>
                        <Form onSubmit={handleSubmit}>
                            <Row>
                                <Col md={6}><Form.Group className="mb-2"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required /></Form.Group></Col>
                                <Col md={6}><Form.Group className="mb-2"><Form.Label>Código</Form.Label><Form.Control value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} required /></Form.Group></Col>
                            </Row>
                            <Row>
                                <Col md={6}><Form.Group className="mb-2"><Form.Label>Precio</Form.Label><Form.Control type="number" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} required /></Form.Group></Col>
                                <Col md={6}><Form.Group className="mb-2"><Form.Label>Categoría</Form.Label><Form.Select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}><option>Salones</option><option>Servicios</option></Form.Select></Form.Group></Col>
                            </Row>
                            <Form.Group className="mb-2"><Form.Label>Descripción</Form.Label><Form.Control as="textarea" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Form.Group>
                            <Button type="submit" variant="success">Guardar</Button>
                        </Form>
                    </Card.Body>
                </Card>
            )}
            <Table striped bordered hover responsive>
                <thead><tr><th>Código</th><th>Nombre</th><th>Precio</th><th>Categoría</th><th>Acciones</th></tr></thead>
                <tbody>
                    {productos.map((p) => (
                        <tr key={p.id}>
                            <td>{p.codigo}</td>
                            <td>{p.nombre}</td>
                            <td>{formatoCLP(p.precio)}</td>
                            <td>{p.categoria}</td>
                            <td>
                                <Button as={Link} to={`/admin/productos/${p.id}`} size="sm" variant="info" className="me-1">Mostrar</Button>
                                <Button as={Link} to={`/admin/productos/editar/${p.id}`} size="sm" variant="warning" className="me-1">Editar</Button>
                                <Button size="sm" variant="danger" onClick={() => eliminar(p.id)}>Eliminar</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </Container>
    );
}

export function AdminProductoDetalle() {
    const { id } = useParams();
    const { getProductoById } = useTienda();
    const producto = getProductoById(id);
    if (!producto) return <Container className="py-4"><h2>Producto no encontrado</h2></Container>;
    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Detalle Producto</h3></Card.Header>
                <Card.Body>
                    <p><strong>Nombre:</strong> {producto.nombre}</p>
                    <p><strong>Código:</strong> {producto.codigo}</p>
                    <p><strong>Precio:</strong> {formatoCLP(producto.precio)}</p>
                    <p><strong>Descripción:</strong> {producto.descripcion}</p>
                    <p><strong>Categoría:</strong> {producto.categoria}</p>
                    <Link to="/admin/productos" className="btn btn-secondary me-2">Volver</Link>
                    <Link to={`/admin/productos/editar/${producto.id}`} className="btn btn-warning">Editar Producto</Link>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminProductoEditar() {
    const { id } = useParams();
    const { getProductoById, actualizarProducto } = useTienda();
    const producto = getProductoById(id);
    const [form, setForm] = useState({
        nombre: producto?.nombre ?? "",
        precio: producto?.precio ?? "",
        descripcion: producto?.descripcion ?? ""
    });
    const [guardado, setGuardado] = useState(false);

    const guardar = async (e) => {
        e.preventDefault();
        try {
            await actualizarProducto(id, { ...form, precio: Number(form.precio) });
            setGuardado(true);
        } catch {
            setGuardado(false);
        }
    };

    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Editar Producto</h3></Card.Header>
                <Card.Body>
                    {guardado && <Badge bg="success" className="mb-3">Cambios guardados</Badge>}
                    <Form onSubmit={guardar}>
                        <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Precio</Form.Label><Form.Control type="number" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Descripción</Form.Label><Form.Control as="textarea" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Form.Group>
                        <Button type="submit" variant="success" className="me-2">Guardar Cambios</Button>
                        <Link to="/admin/productos" className="btn btn-secondary">Cancelar</Link>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminProductosCriticos() {
    const { productos } = useTienda();
    const criticos = productos.filter((p) => p.stock < 50);
    return (
        <Container className="py-4">
            <h1>Listado de Productos Críticos</h1>
            <Table striped bordered>
                <thead><tr><th>Producto</th><th>Stock</th><th>Estado</th></tr></thead>
                <tbody>
                    {criticos.map((p) => (
                        <tr key={p.id}><td>{p.nombre}</td><td>{p.stock}</td><td><Badge bg="danger">Crítico</Badge></td></tr>
                    ))}
                </tbody>
            </Table>
            <Link to="/admin/productos" className="btn btn-secondary">Volver</Link>
        </Container>
    );
}

export function AdminProductosReportes() {
    const { productos } = useTienda();
    return (
        <Container className="py-4">
            <h1>Reportes de Productos</h1>
            <Card>
                <Card.Body>
                    <p><strong>Total de Productos:</strong> {productos.length}</p>
                    <p><strong>Valor Total Inventario:</strong> {formatoCLP(productos.reduce((acc, p) => acc + p.precio * (p.stock || 0), 0))}</p>
                </Card.Body>
            </Card>
            <Link to="/admin/productos" className="btn btn-secondary mt-3">Volver</Link>
        </Container>
    );
}

export function AdminCategorias() {
    const { categorias, eliminarCategoria } = useTienda();
    return (
        <Container className="py-4">
            <div className="d-flex justify-content-between mb-4">
                <h1>Categorías</h1>
                <Button as={Link} to="/admin/categorias/nueva" variant="primary">Nueva Categoría</Button>
            </div>
            <Table striped bordered>
                <thead><tr><th>Código</th><th>Nombre</th><th>Descripción</th><th>Acciones</th></tr></thead>
                <tbody>
                    {categorias.map((c) => (
                        <tr key={c.id}>
                            <td>{c.codigo}</td><td>{c.nombre}</td><td>{c.descripcion}</td>
                            <td>
                                <Button as={Link} to={`/admin/categorias/editar/${c.id}`} size="sm" variant="warning" className="me-1">Editar</Button>
                                <Button size="sm" variant="danger" onClick={() => eliminarCategoria(c.id)}>Eliminar</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </Container>
    );
}

export function AdminCategoriaNueva() {
    const { crearCategoria } = useTienda();
    const navigate = useNavigate();
    const [form, setForm] = useState({ nombre: "", descripcion: "" });
    const guardar = async (e) => {
        e.preventDefault();
        await crearCategoria({ ...form, codigo: `CAT-${Date.now()}` });
        navigate("/admin/categorias");
    };
    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Nueva Categoría</h3></Card.Header>
                <Card.Body>
                    <Form onSubmit={guardar}>
                        <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Descripción</Form.Label><Form.Control as="textarea" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Form.Group>
                        <Button type="submit" variant="success" className="me-2">Guardar</Button>
                        <Link to="/admin/categorias" className="btn btn-secondary">Cancelar</Link>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminCategoriaEditar() {
    const { id } = useParams();
    const { getCategoriaById, actualizarCategoria } = useTienda();
    const categoria = getCategoriaById(id);
    const navigate = useNavigate();
    const [form, setForm] = useState({ nombre: categoria?.nombre ?? "", descripcion: categoria?.descripcion ?? "" });

    const guardar = async (e) => {
        e.preventDefault();
        await actualizarCategoria(id, form);
        navigate("/admin/categorias");
    };

    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Editar Categoría</h3></Card.Header>
                <Card.Body>
                    <Form onSubmit={guardar}>
                        <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Descripción</Form.Label><Form.Control as="textarea" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Form.Group>
                        <Button type="submit" variant="success" className="me-2">Guardar Cambios</Button>
                        <Link to="/admin/categorias" className="btn btn-secondary">Cancelar</Link>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminUsuarios() {
    const { usuarios, eliminarUsuario } = useTienda();
    return (
        <Container className="py-4">
            <div className="d-flex justify-content-between mb-4">
                <h1>Usuarios</h1>
                <Button as={Link} to="/admin/usuarios/nuevo" variant="primary">Nuevo Usuario</Button>
            </div>
            <Table striped bordered>
                <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Acciones</th></tr></thead>
                <tbody>
                    {usuarios.map((u) => (
                        <tr key={u.id}>
                            <td>{u.nombre}</td><td>{u.email}</td>
                            <td><Badge bg={u.rol === "ADMIN" ? "danger" : "primary"}>{u.rol}</Badge></td>
                            <td>
                                <Button as={Link} to={`/admin/usuarios/${u.id}`} size="sm" variant="info" className="me-1">Mostrar</Button>
                                <Button as={Link} to={`/admin/usuarios/editar/${u.id}`} size="sm" variant="warning" className="me-1">Editar</Button>
                                <Button as={Link} to={`/admin/usuarios/historial/${u.id}`} size="sm" variant="secondary" className="me-1">Historial</Button>
                                <Button size="sm" variant="danger" onClick={() => eliminarUsuario(u.id)}>Eliminar</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </Container>
    );
}

export function AdminUsuarioNuevo() {
    const { crearUsuario } = useTienda();
    const navigate = useNavigate();
    const [form, setForm] = useState({ nombre: "", email: "", password: "", telefono: "", rol: "CLIENTE" });
    const [error, setError] = useState(null);

    const guardar = async (e) => {
        e.preventDefault();
        try {
            await crearUsuario(form);
            navigate("/admin/usuarios");
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Nuevo Usuario</h3></Card.Header>
                <Card.Body>
                    {error && <Badge bg="danger" className="mb-3">{error}</Badge>}
                    <Form onSubmit={guardar}>
                        <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Email</Form.Label><Form.Control type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Contraseña</Form.Label><Form.Control type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Teléfono</Form.Label><Form.Control value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Rol</Form.Label><Form.Select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}><option>CLIENTE</option><option>ADMIN</option><option>PROVEEDOR</option></Form.Select></Form.Group>
                        <Button type="submit" variant="success" className="me-2">Guardar</Button>
                        <Link to="/admin/usuarios" className="btn btn-secondary">Cancelar</Link>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminUsuarioDetalle() {
    const { id } = useParams();
    const { getUsuarioById } = useTienda();
    const usuario = getUsuarioById(id);
    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Detalle Usuario</h3></Card.Header>
                <Card.Body>
                    <p><strong>Nombre:</strong> {usuario?.nombre}</p>
                    <p><strong>Email:</strong> {usuario?.email}</p>
                    <p><strong>Teléfono:</strong> {usuario?.telefono}</p>
                    <p><strong>Rol:</strong> {usuario?.rol}</p>
                    <Link to="/admin/usuarios" className="btn btn-secondary me-2">Volver</Link>
                    <Link to={`/admin/usuarios/editar/${id}`} className="btn btn-warning">Editar Usuario</Link>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminUsuarioEditar() {
    const { id } = useParams();
    const { getUsuarioById, actualizarUsuario } = useTienda();
    const usuario = getUsuarioById(id);
    const navigate = useNavigate();
    const [form, setForm] = useState({
        nombre: usuario?.nombre ?? "",
        email: usuario?.email ?? "",
        telefono: usuario?.telefono ?? "",
        rol: usuario?.rol ?? "CLIENTE"
    });

    const guardar = async (e) => {
        e.preventDefault();
        await actualizarUsuario(id, form);
        navigate("/admin/usuarios");
    };

    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Editar Usuario</h3></Card.Header>
                <Card.Body>
                    <Form onSubmit={guardar}>
                        <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label><Form.Control value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Email</Form.Label><Form.Control type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Teléfono</Form.Label><Form.Control value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Rol</Form.Label><Form.Select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}><option>CLIENTE</option><option>ADMIN</option><option>PROVEEDOR</option></Form.Select></Form.Group>
                        <Button type="submit" variant="success" className="me-2">Guardar Cambios</Button>
                        <Link to="/admin/usuarios" className="btn btn-secondary">Cancelar</Link>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export function AdminUsuarioHistorial() {
    const { id } = useParams();
    const { getUsuarioById, ordenes } = useTienda();
    const usuario = getUsuarioById(id);
    const historial = usuario ? ordenes.filter((o) => o.email === usuario.email) : [];
    return (
        <Container className="py-4">
            <h1>Historial de Compras</h1>
            <Table striped bordered>
                <thead><tr><th>Boleta</th><th>Fecha</th><th>Total</th><th>Estado</th></tr></thead>
                <tbody>
                    {historial.map((o) => (
                        <tr key={o.id}><td>{o.id}</td><td>{o.fecha}</td><td>{formatoCLP(o.total)}</td><td>{o.estado}</td></tr>
                    ))}
                </tbody>
            </Table>
            <Link to="/admin/usuarios" className="btn btn-secondary">Volver</Link>
        </Container>
    );
}

export function AdminReportesTienda() {
    const { reporteTienda, recargarReporteTienda } = useTienda();

    useEffect(() => {
        recargarReporteTienda();
    }, [recargarReporteTienda]);

    return (
        <Container className="py-4">
            <h1>Reportes</h1>
            <Row>
                <Col md={6}>
                    <Card className="mb-3">
                        <Card.Header>Resumen de Ventas</Card.Header>
                        <Card.Body>
                            <p><strong>Total Órdenes:</strong> {reporteTienda?.totalOrdenes ?? 0}</p>
                            <p><strong>Ventas Totales:</strong> {formatoCLP(reporteTienda?.totalVentas)}</p>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6}>
                    <Card>
                        <Card.Header>Inventario</Card.Header>
                        <Card.Body>
                            <p><strong>Total Productos:</strong> {reporteTienda?.totalProductos ?? 0}</p>
                            <p><strong>Productos Destacados:</strong> {reporteTienda?.destacados?.length ?? 0}</p>
                            <p><strong>Valor Inventario:</strong> {formatoCLP(reporteTienda?.valorInventario)}</p>
                            <p><strong>Productos Críticos:</strong> {reporteTienda?.productosCriticos?.length ?? 0}</p>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
            <Link to="/admin/dashboard" className="btn btn-secondary">Volver al Dashboard</Link>
        </Container>
    );
}

export function AdminPerfil() {
    const { usuario } = useSesion();
    return (
        <Container className="py-4">
            <Card>
                <Card.Header><h3>Perfil de Administrador</h3></Card.Header>
                <Card.Body>
                    <p><strong>Nombre:</strong> {usuario?.nombre ?? "Administrador"}</p>
                    <p><strong>Email:</strong> {usuario?.email ?? "admin@eventospro.cl"}</p>
                    <p><strong>Rol:</strong> {usuario?.rol ?? "ADMIN"}</p>
                </Card.Body>
            </Card>
        </Container>
    );
}

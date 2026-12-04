import { useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Tab, Table, Tabs } from "react-bootstrap";

import { usePlataforma } from "../context/PlataformaContext.jsx";
import { formatoCLP } from "../utils/eventos.js";

const hoyISO = () => new Date().toISOString().slice(0, 10);
const ahoraISO = () => new Date().toISOString().slice(0, 16);

const CAMPOS_PAGOS = [
    { key: "ordenId", label: "Orden" },
    { key: "cliente", label: "Cliente" },
    { key: "monto", label: "Monto", tipo: "number", moneda: true },
    { key: "metodo", label: "Método", tipo: "select", opciones: ["TARJETA", "TRANSFERENCIA", "EFECTIVO"] },
    { key: "estado", label: "Estado", tipo: "select", opciones: ["PENDIENTE", "PAGADO", "RECHAZADO", "REEMBOLSADO"] },
    { key: "referencia", label: "Referencia" },
    { key: "fecha", label: "Fecha", tipo: "date" }
];

const CAMPOS_NOTIFICACIONES = [
    { key: "destinatario", label: "Destinatario", tipo: "email" },
    { key: "canal", label: "Canal", tipo: "select", opciones: ["EMAIL", "SMS", "PUSH"] },
    { key: "asunto", label: "Asunto" },
    { key: "mensaje", label: "Mensaje" },
    { key: "estado", label: "Estado", tipo: "select", opciones: ["PENDIENTE", "ENVIADA", "ERROR"] },
    { key: "leida", label: "Leída", tipo: "checkbox" },
    { key: "fecha", label: "Fecha", tipo: "datetime-local" }
];

const CAMPOS_PROVEEDORES = [
    { key: "nombre", label: "Nombre" },
    { key: "servicio", label: "Servicio" },
    { key: "contacto", label: "Contacto" },
    { key: "email", label: "Email", tipo: "email" },
    { key: "telefono", label: "Teléfono" },
    { key: "estado", label: "Estado", tipo: "select", opciones: ["ACTIVO", "INACTIVO"] },
    { key: "tarifa", label: "Tarifa", tipo: "number", moneda: true }
];

const CAMPOS_ARTICULOS = [
    { key: "titulo", label: "Título" },
    { key: "resumen", label: "Resumen" },
    { key: "contenido", label: "Contenido", tipo: "textarea" },
    { key: "autor", label: "Autor" },
    { key: "categoria", label: "Categoría" },
    { key: "publicado", label: "Publicado", tipo: "checkbox" },
    { key: "fecha", label: "Fecha", tipo: "date" }
];

const CAMPOS_AUDITORIA = [
    { key: "usuario", label: "Usuario" },
    { key: "accion", label: "Acción" },
    { key: "recurso", label: "Recurso" },
    { key: "detalle", label: "Detalle" },
    { key: "fecha", label: "Fecha", tipo: "datetime-local" },
    { key: "ip", label: "IP" }
];

const CAMPOS_RESERVAS = [
    { key: "cliente", label: "Cliente" },
    { key: "email", label: "Email", tipo: "email" },
    { key: "salonCodigo", label: "Salón" },
    { key: "fecha", label: "Fecha", tipo: "date" },
    { key: "hora", label: "Hora", tipo: "time" },
    { key: "asistentes", label: "Asistentes", tipo: "number" },
    { key: "estado", label: "Estado", tipo: "select", opciones: ["PENDIENTE", "CONFIRMADA", "ANULADA"] },
    { key: "total", label: "Total", tipo: "number", moneda: true }
];

function valorParaCampo(campo, valor) {
    if (valor === null || valor === undefined) return campo.tipo === "checkbox" ? false : "";
    if (campo.tipo === "datetime-local") return String(valor).slice(0, 16);
    if (campo.tipo === "date") return String(valor).slice(0, 10);
    return valor;
}

function Campo({ campo, valor, onChange }) {
    if (campo.tipo === "checkbox") {
        return (
            <Form.Check
                type="checkbox"
                id={`campo-${campo.key}`}
                label={campo.label}
                checked={Boolean(valor)}
                onChange={(e) => onChange(campo.key, e.target.checked)}
            />
        );
    }
    if (campo.tipo === "select") {
        return (
            <Form.Group className="mb-3">
                <Form.Label>{campo.label}</Form.Label>
                <Form.Select value={valor ?? ""} onChange={(e) => onChange(campo.key, e.target.value)}>
                    <option value="">Seleccionar...</option>
                    {campo.opciones.map((opcion) => (
                        <option key={opcion} value={opcion}>{opcion}</option>
                    ))}
                </Form.Select>
            </Form.Group>
        );
    }
    if (campo.tipo === "textarea") {
        return (
            <Form.Group className="mb-3">
                <Form.Label>{campo.label}</Form.Label>
                <Form.Control
                    as="textarea"
                    rows={3}
                    value={valor ?? ""}
                    onChange={(e) => onChange(campo.key, e.target.value)}
                />
            </Form.Group>
        );
    }
    return (
        <Form.Group className="mb-3">
            <Form.Label>{campo.label}</Form.Label>
            <Form.Control
                type={campo.tipo ?? "text"}
                value={valor ?? ""}
                onChange={(e) => onChange(campo.key, campo.tipo === "number" ? Number(e.target.value) : e.target.value)}
            />
        </Form.Group>
    );
}

function CrudTabla({
    titulo,
    descripcion,
    items,
    campos,
    valoresIniciales,
    onCrear,
    onActualizar,
    onEliminar,
    accionesExtra = []
}) {
    const [mostrar, setMostrar] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(valoresIniciales);
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(false);

    const abrirNuevo = () => {
        setEditando(null);
        setForm(valoresIniciales);
        setError(null);
        setMostrar(true);
    };

    const abrirEditar = (item) => {
        const inicial = { ...valoresIniciales };
        campos.forEach((campo) => {
            inicial[campo.key] = valorParaCampo(campo, item[campo.key]);
        });
        setEditando(item);
        setForm(inicial);
        setError(null);
        setMostrar(true);
    };

    const cambiar = (key, valor) => setForm((prev) => ({ ...prev, [key]: valor }));

    const guardar = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setError(null);
        try {
            if (editando) await onActualizar(editando.id, form);
            else await onCrear(form);
            setMostrar(false);
        } catch (err) {
            setError(err.message || "No se pudo guardar el registro.");
        } finally {
            setGuardando(false);
        }
    };

    const eliminar = async (item) => {
        if (!window.confirm(`¿Eliminar el registro ${item.id}?`)) return;
        setError(null);
        try {
            await onEliminar(item.id);
        } catch (err) {
            setError(err.message || "No se pudo eliminar el registro.");
        }
    };

    return (
        <Card className="mb-4">
            <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <strong>{titulo}</strong>
                    {descripcion && <div className="small text-muted">{descripcion}</div>}
                </div>
                <Button size="sm" variant="primary" onClick={abrirNuevo}>Nuevo</Button>
            </Card.Header>
            <Card.Body>
                {error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}
                <Table striped bordered hover responsive size="sm" className="mb-0">
                    <thead>
                        <tr>
                            <th>ID</th>
                            {campos.map((campo) => <th key={campo.key}>{campo.label}</th>)}
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.length === 0 && (
                            <tr>
                                <td colSpan={campos.length + 2} className="text-center text-muted py-3">
                                    Sin registros disponibles.
                                </td>
                            </tr>
                        )}
                        {items.map((item) => (
                            <tr key={item.id}>
                                <td>{item.id}</td>
                                {campos.map((campo) => {
                                    const valor = item[campo.key];
                                    let contenido = valor;
                                    if (campo.tipo === "checkbox") contenido = valor ? "Sí" : "No";
                                    else if (campo.moneda) contenido = formatoCLP(Number(valor) || 0);
                                    else if (valor === null || valor === undefined || valor === "") contenido = "—";
                                    return <td key={campo.key}>{contenido}</td>;
                                })}
                                <td className="d-flex flex-wrap gap-1">
                                    <Button size="sm" variant="outline-primary" onClick={() => abrirEditar(item)}>Editar</Button>
                                    {accionesExtra.filter((accion) => !accion.visible || accion.visible(item)).map((accion) => (
                                        <Button
                                            key={accion.label}
                                            size="sm"
                                            variant={accion.variant ?? "outline-secondary"}
                                            onClick={() => accion.onClick(item)}
                                        >
                                            {accion.label}
                                        </Button>
                                    ))}
                                    <Button size="sm" variant="outline-danger" onClick={() => eliminar(item)}>Eliminar</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </Card.Body>

            <Modal show={mostrar} onHide={() => setMostrar(false)} size="lg" centered>
                <Form onSubmit={guardar}>
                    <Modal.Header closeButton>
                        <Modal.Title>{editando ? `Editar ${titulo}` : `Nuevo ${titulo}`}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Row>
                            {campos.map((campo) => (
                                <Col md={campo.tipo === "textarea" ? 12 : 6} key={campo.key}>
                                    <Campo campo={campo} valor={form[campo.key]} onChange={cambiar} />
                                </Col>
                            ))}
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setMostrar(false)} disabled={guardando}>Cancelar</Button>
                        <Button type="submit" variant="primary" disabled={guardando}>
                            {guardando ? "Guardando..." : "Guardar"}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Card>
    );
}

function ReporteConsolidado({ datos, onRecargar }) {
    return (
        <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
                <strong>Reporte consolidado de tienda y eventos</strong>
                <Button size="sm" variant="outline-primary" onClick={onRecargar}>Recargar</Button>
            </Card.Header>
            <Card.Body>
                {!datos && <Alert variant="warning">Sin datos. Verifica el servicio de reportes y su ruta en el Gateway.</Alert>}
                {datos && (
                    <>
                        <Row className="mb-3">
                            {Object.entries(datos).filter(([, valor]) => typeof valor !== "object").map(([clave, valor]) => (
                                <Col md={4} key={clave} className="mb-2">
                                    <Card className="h-100 text-center">
                                        <Card.Body>
                                            <div className="text-muted small text-uppercase">{clave}</div>
                                            <h4 className="mb-0">{String(valor)}</h4>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                        <pre className="bg-light p-3 rounded small" style={{ maxHeight: 360, overflow: "auto" }}>
                            {JSON.stringify(datos, null, 2)}
                        </pre>
                    </>
                )}
            </Card.Body>
        </Card>
    );
}

export default function PlataformaAdmin() {
    const p = usePlataforma();

    const alternarEstadoProveedor = async (proveedor) => {
        const nuevo = proveedor.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";
        await p.cambiarEstadoProveedorMaestro(proveedor.id, nuevo);
    };

    return (
        <Container className="py-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h1 className="mb-1">Plataforma integrada</h1>
                    <p className="text-muted mb-0">Pagos, notificaciones, proveedores, contenido, auditoría y reservas.</p>
                </div>
                <Badge bg={p.usandoMascara ? "success" : "warning"} className="fs-6">
                    {p.usandoMascara ? "Rutas enmascaradas /api/v1 activas" : "Usando rutas directas"}
                </Badge>
            </div>

            {p.error && <Alert variant="warning">{p.error}</Alert>}
            {!p.usandoMascara && (
                <Alert variant="info">
                    El frontend funciona con las rutas directas. Cuando el API Gateway tenga las rutas
                    enmascaradas, esta pantalla las usará automáticamente sin cambiar código.
                </Alert>
            )}

            <Tabs defaultActiveKey="pagos" className="mb-3">
                <Tab eventKey="pagos" title="Pagos">
                    <CrudTabla
                        titulo="Pago"
                        descripcion="Cobros de la tienda. Incluye reembolso."
                        items={p.pagos}
                        campos={CAMPOS_PAGOS}
                        valoresIniciales={{ ordenId: "", cliente: "", monto: 0, metodo: "TARJETA", estado: "PENDIENTE", referencia: "", fecha: hoyISO() }}
                        onCrear={p.crearPago}
                        onActualizar={p.actualizarPago}
                        onEliminar={p.eliminarPago}
                        accionesExtra={[{
                            label: "Reembolsar",
                            variant: "outline-warning",
                            visible: (item) => item.estado !== "REEMBOLSADO",
                            onClick: (item) => p.reembolsarPago(item.id)
                        }]}
                    />
                </Tab>
                <Tab eventKey="notificaciones" title="Notificaciones">
                    <CrudTabla
                        titulo="Notificación"
                        descripcion="Avisos por correo, SMS o push."
                        items={p.notificaciones}
                        campos={CAMPOS_NOTIFICACIONES}
                        valoresIniciales={{ destinatario: "", canal: "EMAIL", asunto: "", mensaje: "", estado: "PENDIENTE", leida: false, fecha: ahoraISO() }}
                        onCrear={p.crearNotificacion}
                        onActualizar={p.actualizarNotificacion}
                        onEliminar={p.eliminarNotificacion}
                        accionesExtra={[{
                            label: "Marcar leída",
                            variant: "outline-success",
                            visible: (item) => !item.leida,
                            onClick: (item) => p.marcarNotificacionLeida(item.id)
                        }]}
                    />
                </Tab>
                <Tab eventKey="proveedores" title="Proveedores">
                    <CrudTabla
                        titulo="Proveedor"
                        descripcion="Maestro de proveedores, contactos y tarifas."
                        items={p.proveedoresMaestro}
                        campos={CAMPOS_PROVEEDORES}
                        valoresIniciales={{ nombre: "", servicio: "", contacto: "", email: "", telefono: "", estado: "ACTIVO", tarifa: 0 }}
                        onCrear={p.crearProveedorMaestro}
                        onActualizar={p.actualizarProveedorMaestro}
                        onEliminar={p.eliminarProveedorMaestro}
                        accionesExtra={[{
                            label: "Cambiar estado",
                            variant: "outline-secondary",
                            onClick: alternarEstadoProveedor
                        }]}
                    />
                </Tab>
                <Tab eventKey="contenido" title="Contenido">
                    <CrudTabla
                        titulo="Artículo"
                        descripcion="Blog y contenido editorial del portal."
                        items={p.articulos}
                        campos={CAMPOS_ARTICULOS}
                        valoresIniciales={{ titulo: "", resumen: "", contenido: "", autor: "", categoria: "General", publicado: true, fecha: hoyISO() }}
                        onCrear={p.crearArticulo}
                        onActualizar={p.actualizarArticulo}
                        onEliminar={p.eliminarArticulo}
                    />
                </Tab>
                <Tab eventKey="reservas" title="Reservas">
                    <CrudTabla
                        titulo="Reserva"
                        descripcion="Reservas de salones y control de disponibilidad."
                        items={p.reservas}
                        campos={CAMPOS_RESERVAS}
                        valoresIniciales={{ cliente: "", email: "", salonCodigo: "", fecha: hoyISO(), hora: "10:00", asistentes: 1, estado: "PENDIENTE", total: 0 }}
                        onCrear={p.crearReserva}
                        onActualizar={p.actualizarReserva}
                        onEliminar={p.eliminarReserva}
                    />
                </Tab>
                <Tab eventKey="auditoria" title="Auditoría">
                    <div className="d-flex justify-content-end mb-2">
                        <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => {
                                if (window.confirm("¿Purgar todos los registros de auditoría?")) p.limpiarAuditoria();
                            }}
                        >
                            Purgar auditoría
                        </Button>
                    </div>
                    <CrudTabla
                        titulo="Registro de auditoría"
                        descripcion="Trazabilidad de acciones administrativas y de negocio."
                        items={p.auditoria}
                        campos={CAMPOS_AUDITORIA}
                        valoresIniciales={{ usuario: "", accion: "", recurso: "", detalle: "", fecha: ahoraISO(), ip: "" }}
                        onCrear={p.crearRegistroAuditoria}
                        onActualizar={p.actualizarRegistroAuditoria}
                        onEliminar={p.eliminarRegistroAuditoria}
                    />
                </Tab>
                <Tab eventKey="consolidado" title="Consolidado">
                    <ReporteConsolidado datos={p.consolidado} onRecargar={p.recargarTodo} />
                </Tab>
            </Tabs>
        </Container>
    );
}

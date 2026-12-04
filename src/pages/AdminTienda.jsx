import { useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Row, Table } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useTienda } from "../context/TiendaContext.jsx";
import { formatoCLP } from "../utils/eventos.js";

const estadoNormalizado = (estado) => (estado ?? "").trim().toLowerCase();
const esDevuelta = (estado) => estadoNormalizado(estado) === "devuelta";

function colorEstado(estado) {
  switch (estadoNormalizado(estado)) {
    case "pagado":
      return "success";
    case "devuelta":
      return "secondary";
    case "anulada":
    case "anulado":
      return "danger";
    default:
      return "warning";
  }
}

export default function AdminDashboard() {
  const { productos, ordenes, usuarios } = useTienda();
  const totalVentas = ordenes.reduce((acc, o) => acc + o.total, 0);

  return (
    <Container className="py-4">
      <h1 className="mb-4">Dashboard - Panel Administrativo</h1>
      <Row className="mb-4">
        <Col md={4}>
          <Card className="text-center bg-primary text-white">
            <Card.Body>
              <Card.Title>Compras</Card.Title>
              <h2>{ordenes.length}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="text-center bg-success text-white">
            <Card.Body>
              <Card.Title>Productos</Card.Title>
              <h2>{productos.length}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="text-center bg-info text-white">
            <Card.Body>
              <Card.Title>Usuarios</Card.Title>
              <h2>{usuarios.length}</h2>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      <Row>
        <Col md={6}>
          <Card>
            <Card.Header>Ventas Totales</Card.Header>
            <Card.Body>
              <h3 className="text-success">{formatoCLP(totalVentas)}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>Acceso Rápido</Card.Header>
            <Card.Body>
              <Button as={Link} to="/admin/ordenes" variant="primary" className="me-2 mb-2">Órdenes</Button>
              <Button as={Link} to="/admin/productos" variant="success" className="me-2 mb-2">Productos</Button>
              <Button as={Link} to="/admin/usuarios" variant="info" className="me-2 mb-2">Usuarios</Button>
              <Button as={Link} to="/admin/categorias" variant="warning" className="me-2 mb-2">Categorías</Button>
              <Button as={Link} to="/admin/reportes-tienda" variant="secondary" className="me-2 mb-2">Reportes</Button>
              <Button as={Link} to="/admin/plataforma" variant="dark" className="mb-2">Plataforma</Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export function AdminOrdenes() {
  const { ordenes, devolverOrden, eliminarOrden, recargar } = useTienda();
  const [procesando, setProcesando] = useState(null);
  const [error, setError] = useState(null);

  const handleDevolver = async (orden) => {
    const confirmado = window.confirm(
      `¿Registrar la devolución de la orden ${orden.id}? Se repondrá el stock de sus productos.`
    );
    if (!confirmado) return;

    setProcesando(orden.id);
    setError(null);
    try {
      await devolverOrden(orden.id);
      await recargar();
    } catch (err) {
      setError(err.message || "No se pudo registrar la devolución.");
    } finally {
      setProcesando(null);
    }
  };

  const handleEliminar = async (orden) => {
    const confirmado = window.confirm(
      `¿Eliminar definitivamente la orden ${orden.id}? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    setProcesando(orden.id);
    setError(null);
    try {
      await eliminarOrden(orden.id);
      await recargar();
    } catch (err) {
      setError(err.message || "No se pudo eliminar la orden.");
    } finally {
      setProcesando(null);
    }
  };

  return (
    <Container className="py-4">
      <h1 className="mb-4">Órdenes / Boletas</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>ID</th>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Total</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {ordenes.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.fecha}</td>
              <td>{o.cliente}</td>
              <td>{formatoCLP(o.total)}</td>
              <td><Badge bg={colorEstado(o.estado)}>{o.estado}</Badge></td>
              <td className="d-flex flex-wrap gap-2">
                <Button as={Link} to={`/admin/ordenes/${o.id}`} size="sm" variant="info">Mostrar Boleta</Button>
                <Button
                  size="sm"
                  variant="outline-danger"
                  disabled={esDevuelta(o.estado) || procesando === o.id}
                  onClick={() => handleDevolver(o)}
                >
                  {procesando === o.id ? "Devolviendo..." : "Devolver"}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={procesando === o.id}
                  onClick={() => handleEliminar(o)}
                >
                  Eliminar
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Container>
  );
}

export function AdminOrdenDetalle() {
  const id = window.location.pathname.split("/").pop();
  const navigate = useNavigate();
  const { getOrdenById, devolverOrden, eliminarOrden, recargar } = useTienda();
  const orden = getOrdenById(id);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  const handleDevolver = async () => {
    const confirmado = window.confirm(
      `¿Registrar la devolución de la orden ${orden.id}? Se repondrá el stock de sus productos.`
    );
    if (!confirmado) return;

    setProcesando(true);
    setError(null);
    try {
      await devolverOrden(orden.id);
      await recargar();
    } catch (err) {
      setError(err.message || "No se pudo registrar la devolución.");
    } finally {
      setProcesando(false);
    }
  };

  const handleEliminar = async () => {
    const confirmado = window.confirm(
      `¿Eliminar definitivamente la orden ${orden.id}? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    setProcesando(true);
    setError(null);
    try {
      await eliminarOrden(orden.id);
      await recargar();
      navigate("/admin/ordenes");
    } catch (err) {
      setError(err.message || "No se pudo eliminar la orden.");
    } finally {
      setProcesando(false);
    }
  };

  if (!orden) return <Container className="py-4"><h2>Orden no encontrada</h2></Container>;
  return (
    <Container className="py-4">
      <Card>
        <Card.Header><h3>Boleta {orden.id}</h3></Card.Header>
        <Card.Body>
          <p><strong>Fecha:</strong> {orden.fecha}</p>
          <p><strong>Cliente:</strong> {orden.cliente}</p>
          <p><strong>Email:</strong> {orden.email}</p>
          <p><strong>Dirección:</strong> {orden.direccion}</p>
          <p><strong>Estado:</strong> <Badge bg={colorEstado(orden.estado)}>{orden.estado}</Badge></p>
          <Table striped>
            <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th></tr></thead>
            <tbody>
              {(orden.items ?? orden.productos ?? []).map((p, i) => (
                <tr key={i}><td>{p.nombre}</td><td>{p.cantidad}</td><td>{formatoCLP(p.precio * p.cantidad)}</td></tr>
              ))}
            </tbody>
          </Table>
          {error && <Alert variant="danger">{error}</Alert>}
          <h4>Total: {formatoCLP(orden.total)}</h4>
          <div className="d-flex gap-2">
            <Link to="/admin/ordenes" className="btn btn-secondary">Volver</Link>
            <Button
              variant="outline-danger"
              disabled={esDevuelta(orden.estado) || procesando}
              onClick={handleDevolver}
            >
              {procesando ? "Devolviendo..." : "Devolver productos"}
            </Button>
            <Button
              variant="danger"
              disabled={procesando}
              onClick={handleEliminar}
            >
              Eliminar orden
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}

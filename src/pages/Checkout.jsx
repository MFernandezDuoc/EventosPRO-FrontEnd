import { Alert, Button, Card, Col, Container, Form, Row, Table } from "react-bootstrap";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useSesion } from "../context/SesionContext.jsx";
import { usePlataforma } from "../context/PlataformaContext.jsx";
import { useTienda } from "../context/TiendaContext.jsx";
import { formatoCLP } from "../utils/eventos.js";

function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario } = useSesion();
  const { productos, crearOrden } = useTienda();
  const { crearPago, crearNotificacion } = usePlataforma();

  const productoInicial = productos.find(
    (p) => String(p.id) === String(location.state?.productoId) || p.codigo === location.state?.productoId
  );

  const [form, setForm] = useState({
    nombre: usuario?.nombre ?? "",
    email: usuario?.email ?? "",
    direccion: "",
    ciudad: "",
    telefono: usuario?.telefono ?? "",
    metodoPago: "tarjeta"
  });
  const [carrito, setCarrito] = useState(() =>
    productoInicial ? { [productoInicial.codigo]: 1 } : {}
  );
  const [codigoNuevo, setCodigoNuevo] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const items = Object.entries(carrito)
    .map(([codigo, cantidad]) => {
      const producto = productos.find((p) => p.codigo === codigo);
      return producto ? { codigo, nombre: producto.nombre, cantidad, precio: producto.precio } : null;
    })
    .filter(Boolean);
  const total = items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const agregarProducto = () => {
    if (!codigoNuevo) return;
    setCarrito((prev) => ({ ...prev, [codigoNuevo]: (prev[codigoNuevo] ?? 0) + 1 }));
    setCodigoNuevo("");
    setError(null);
  };

  const cambiarCantidad = (codigo, delta) => {
    setCarrito((prev) => {
      const siguiente = { ...prev };
      const cantidad = (siguiente[codigo] ?? 0) + delta;
      if (cantidad <= 0) delete siguiente[codigo];
      else siguiente[codigo] = cantidad;
      return siguiente;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.nombre || !form.email || !form.direccion || items.length === 0) {
      setError("Completa tus datos y agrega al menos un producto.");
      return;
    }

    setEnviando(true);
    try {
      const orden = await crearOrden({
        fecha: hoyISO(),
        cliente: form.nombre.trim(),
        email: form.email.trim(),
        estado: "Pagado",
        direccion: [form.direccion.trim(), form.ciudad.trim()].filter(Boolean).join(", "),
        items
      });

      // Integración con pagos y notificaciones: si el usuario tiene sesión y los
      // servicios están disponibles se registran; si no, la compra continúa igual.
      await Promise.allSettled([
        crearPago({
          ordenId: orden.id,
          cliente: orden.cliente,
          monto: orden.total,
          metodo: form.metodoPago.toUpperCase(),
          estado: "PAGADO",
          referencia: `ORDEN-${orden.id}`,
          fecha: hoyISO()
        }),
        crearNotificacion({
          destinatario: form.email.trim(),
          canal: "EMAIL",
          asunto: `Compra confirmada ${orden.id}`,
          mensaje: `Gracias por tu compra. Total: ${formatoCLP(orden.total)}.`,
          estado: "ENVIADA",
          leida: false,
          fecha: new Date().toISOString().slice(0, 16)
        })
      ]);

      navigate("/pago-correcto", { state: { ordenId: orden.id, total: orden.total } });
    } catch (err) {
      setError(err.message || "No se pudo procesar la compra.");
      navigate("/pago-error", { state: { error: err.message } });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Container className="py-4">
      <h1 className="mb-4">Checkout - Datos de Envío</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      <Row>
        <Col md={8}>
          <Card className="mb-4">
            <Card.Body>
              <Card.Title>Productos</Card.Title>
              <Row className="g-2 align-items-end">
                <Col md={8}>
                  <Form.Group>
                    <Form.Label>Producto</Form.Label>
                    <Form.Select value={codigoNuevo} onChange={(e) => setCodigoNuevo(e.target.value)}>
                      <option value="">Seleccionar producto...</option>
                      {productos.map((p) => (
                        <option key={p.codigo} value={p.codigo}>{p.nombre} ({formatoCLP(p.precio)})</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Button variant="outline-primary" className="w-100" onClick={agregarProducto}>Agregar</Button>
                </Col>
              </Row>
              {items.length > 0 && (
                <Table striped bordered hover responsive className="mt-3 mb-0">
                  <thead><tr><th>Producto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th></th></tr></thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.codigo}>
                        <td>{item.nombre}</td>
                        <td>{formatoCLP(item.precio)}</td>
                        <td>
                          <Button size="sm" variant="secondary" onClick={() => cambiarCantidad(item.codigo, -1)}>-</Button>{" "}
                          {item.cantidad}{" "}
                          <Button size="sm" variant="secondary" onClick={() => cambiarCantidad(item.codigo, 1)}>+</Button>
                        </td>
                        <td>{formatoCLP(item.precio * item.cantidad)}</td>
                        <td><Button size="sm" variant="danger" onClick={() => cambiarCantidad(item.codigo, -item.cantidad)}>Quitar</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
          <Card>
            <Card.Body>
              <Form onSubmit={handleSubmit}>
                <Row className="mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Nombre Completo</Form.Label>
                      <Form.Control name="nombre" value={form.nombre} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Email</Form.Label>
                      <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Label>Dirección de Envío</Form.Label>
                  <Form.Control name="direccion" value={form.direccion} onChange={handleChange} required />
                </Form.Group>
                <Row className="mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Ciudad</Form.Label>
                      <Form.Control name="ciudad" value={form.ciudad} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Teléfono</Form.Label>
                      <Form.Control name="telefono" value={form.telefono} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Label>Método de Pago</Form.Label>
                  <Form.Select name="metodoPago" value={form.metodoPago} onChange={handleChange}>
                    <option value="tarjeta">Tarjeta de Crédito/Débito</option>
                    <option value="transferencia">Transferencia Bancaria</option>
                  </Form.Select>
                </Form.Group>
                <Button type="submit" variant="success" className="w-100" disabled={enviando}>
                  {enviando ? "Procesando..." : "Confirmar Compra"}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Body>
              <Card.Title>Resumen de Compra</Card.Title>
              <p><strong>Productos:</strong> {items.reduce((acc, i) => acc + i.cantidad, 0)}</p>
              <h3 className="text-success">{formatoCLP(total)}</h3>
              <p className="text-muted">El total definitivo es calculado por el backend.</p>
              <Link to="/productos" className="btn btn-outline-primary w-100">Seguir comprando</Link>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

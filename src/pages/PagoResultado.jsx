import { Button, Container } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";

import { formatoCLP } from "../utils/eventos.js";

export default function PagoCorrecto() {
  const { state } = useLocation();
  const ordenId = state?.ordenId ?? "No disponible";

  return (
    <Container className="py-5 text-center">
      <h1 className="text-success">¡Pago Correcto!</h1>
      <p className="fs-4">Tu compra ha sido procesada exitosamente</p>
      <p>Número de orden: {ordenId}</p>
      {state?.total != null && <p>Total pagado: {formatoCLP(state.total)}</p>}
      <Button as={Link} to="/" variant="primary" className="mt-3">Volver al Inicio</Button>
    </Container>
  );
}

export function PagoError() {
  const { state } = useLocation();

  return (
    <Container className="py-5 text-center">
      <h1 className="text-danger">Pago con Error</h1>
      <p className="fs-4">Hubo un problema al procesar tu pago</p>
      {state?.error && <p>{state.error}</p>}
      <p>Por favor, verifica tus datos e intenta nuevamente</p>
      <Button as={Link} to="/checkout" variant="warning" className="mt-3 me-2">Intentar Nuevamente</Button>
      <Button as={Link} to="/" variant="secondary" className="mt-3">Volver al Inicio</Button>
    </Container>
  );
}

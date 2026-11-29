import { useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Row } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

import { useSesion } from "../context/SesionContext.jsx";

export default function IniciarSesion() {
    const { login } = useSesion();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setEnviando(true);
        setError(null);
        try {
            await login(form.email, form.password);
            navigate("/");
        } catch (err) {
            setError(err.message || "No se pudo iniciar sesión.");
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Container className="py-4">
            <h1 className="mb-4">Iniciar Sesión</h1>
            <Row>
                <Col md={6}>
                    <Card>
                        <Card.Body>
                            {error && <Alert variant="danger">{error}</Alert>}
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Contraseña</Form.Label>
                                    <Form.Control type="password" name="password" value={form.password} onChange={handleChange} required />
                                </Form.Group>
                                <Button type="submit" variant="primary" disabled={enviando}>
                                    {enviando ? "Ingresando..." : "Iniciar Sesión"}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
}

export function RegistroUsuarioTienda() {
    const { registrar } = useSesion();
    const [form, setForm] = useState({ nombre: "", email: "", password: "", telefono: "" });
    const [error, setError] = useState(null);
    const [exito, setExito] = useState(null);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            await registrar({ ...form, rol: "CLIENTE" });
            setExito("Usuario registrado correctamente. Ya puedes iniciar sesión.");
            setTimeout(() => navigate("/login"), 1200);
        } catch (err) {
            setError(err.message || "No se pudo registrar el usuario.");
        }
    };

    return (
        <Container className="py-4">
            <h1 className="mb-4">Registro de Usuario</h1>
            <Row>
                <Col md={6}>
                    <Card>
                        <Card.Body>
                            {error && <Alert variant="danger">{error}</Alert>}
                            {exito && <Alert variant="success">{exito}</Alert>}
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nombre Completo</Form.Label>
                                    <Form.Control name="nombre" value={form.nombre} onChange={handleChange} required />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Contraseña</Form.Label>
                                    <Form.Control type="password" name="password" value={form.password} onChange={handleChange} required />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Teléfono</Form.Label>
                                    <Form.Control name="telefono" value={form.telefono} onChange={handleChange} />
                                </Form.Group>
                                <Button type="submit" variant="primary">Registrarse</Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
}

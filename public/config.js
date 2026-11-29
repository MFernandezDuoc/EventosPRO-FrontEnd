// Configuración en tiempo de ejecución para el despliegue en AWS EC2.
// En la instancia del frontend, edita este archivo dentro de dist/ y coloca
// la IP pública (o dominio) del API Gateway del backend, por ejemplo:
//   window.__EVENTOSPRO_CONFIG__ = { apiUrl: "http://3.15.24.10:8080" };
// Vacío = usa VITE_API_URL (si existe) o http://localhost:8080 en desarrollo.
window.__EVENTOSPRO_CONFIG__ = {
    apiUrl: ""
};

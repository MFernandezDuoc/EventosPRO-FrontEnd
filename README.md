# EventosPro — Frontend React (Evaluación Parcial 3)

SPA de React + Vite que consume la API REST del backend de microservicios a través del
**API Gateway**. El frontend no almacena datos de negocio: todos los eventos, salones,
servicios, productos, categorías, órdenes y reportes vienen del backend.

> La única información guardada en `localStorage` es la **sesión**: access token,
> refresh token y datos del usuario (`src/services/authStorage.js`).

---

## 1. Requisitos

- Node.js 20+ y npm.
- Backend levantado: `api-gateway` en `http://localhost:8080` y sus tres microservicios.
- Java 21 (JDK) y Maven Wrapper para el backend.

## 2. Configuración y ejecución

```bash
npm install
cp .env.example .env        # Windows: copiar y editar el archivo
# .env -> VITE_API_URL=http://localhost:8080
npm run dev                 # http://localhost:5173
npm run build               # genera dist/
npm run preview
npm run lint
npm test -- --run
```

En EC2, `VITE_API_URL` debe apuntar a la IP pública del backend (por ejemplo
`http://IP_BACKEND:8080`). El gateway aplica CORS global.

## 3. Arquitectura de la aplicación

```
src/
├── services/
│   ├── api.js            # fetch + Bearer token + refresh automático (401)
│   └── authStorage.js    # ÚNICO uso de localStorage (sesión JWT)
├── context/
│   ├── SesionContext.jsx   # login, registro, logout, /auth/me, refresh
│   ├── EventosContext.jsx  # eventos, salones, servicios, proveedores, reportes
│   └── TiendaContext.jsx   # productos, categorías, órdenes, usuarios, reportes
├── pages/                # Vistas (React Router)
├── components/           # Navbar, Footer, EstadoBadge, SalonCard
├── data/catalogos.js     # Solo constantes de presentación (estados, slug de proveedor)
└── utils/eventos.js      # Formato y cálculos auxiliares de UI
```

### Flujo de datos

1. `SesionContext` envía `email` y `password` a `POST /api/auth/login` y guarda los tokens.
2. `api.js` agrega `Authorization: Bearer <accessToken>` a cada petición protegida.
3. Si el access token expira (401), se llama a `POST /api/auth/refresh`, se guardan los
   tokens nuevos y se reintenta la petición original una vez.
4. `EventosContext` y `TiendaContext` cargan los datos desde la API y actualizan el estado
   con la respuesta del servidor. El backend recalcula totales y valida reglas de negocio.
5. `RutaProtegida` en `App.jsx` verifica el rol del usuario antes de mostrar una vista.

## 4. Roles y credenciales de prueba

| Email | Password | Rol | Acceso |
|---|---|---|---|
| `admin@eventospro.cl` | `Admin123!` | ADMIN | `/admin/*`, `/proveedores`, APIs ADMIN |
| `proveedor@eventospro.cl` | `Proveedor123!` | PROVEEDOR | `/proveedores` |
| `cliente@demo.cl` | `Cliente123!` | CLIENTE | Tienda pública |

El registro público (`/api/auth/register`) siempre crea usuarios `CLIENTE`.

## 5. Rutas principales

| Ruta | Vista | Acceso |
|---|---|---|
| `/`, `/home`, `/productos`, `/categorias`, `/ofertas` | Tienda | Público |
| `/catalogo`, `/reservar`, `/registro` | Catálogo y reservas | Público |
| `/login` | Login de la tienda | Público |
| `/checkout`, `/pago-correcto`, `/pago-error` | Compra y confirmación | Público |
| `/admin/login` | Login del panel | Público |
| `/admin/gestion`, `/admin/reportes`, `/admin/ordenes`, `/admin/productos`, `/admin/categorias`, `/admin/usuarios`, `/admin/dashboard`, `/admin/perfil` | Panel administrativo | ADMIN |
| `/proveedores` | Coordinación de proveedores | ADMIN o PROVEEDOR |

## 6. Funcionalidades

- Catálogo de salones y servicios obtenido desde `/api/eventos/salones` y `/api/eventos/servicios`.
- Reservas: el total y el estado los decide el backend; la doble reserva se valida en el
  servidor (mismo salón + fecha, ignorando eventos `Finalizado`).
- Gestión administrativa: avance de estado y anulación de eventos mediante REST.
- Reportes de eventos y tienda consumidos desde `/api/reportes/eventos` y `/api/reportes/tienda`.
- Portal de proveedores: confirmar/rechazar asignaciones mediante `PUT /api/proveedores/{id}/estado`.
- Checkout: crea una orden real con `POST /api/ordenes`; el ID y total mostrados son los
  devueltos por el backend.
- Sesión persistente al recargar la página, con renovación automática de tokens.
- Restablecer datos de demostración desde el panel de reportes (`POST /api/reportes/eventos/reiniciar`).

## 7. Responsive design

El layout usa `Container`, `Row` y `Col` de React Bootstrap con breakpoints `xs/sm/md/lg/xl/xxl`;
la barra de navegación se colapsa bajo 992px.

## 8. Despliegue en AWS (dos instancias EC2)

El frontend no puede apuntar a `localhost:8080` en AWS. Antes de compilar:

1. Edita `public/config.js` con la IP pública del API Gateway, o crea `.env` con
   `VITE_API_URL=http://IP_PUBLICA_BACKEND:8080`.
2. Ejecuta `npm run build`; se genera `dist/`.
3. Sirve `dist/` con nginx y habilita el fallback SPA
   (`location / { try_files $uri $uri/ /index.html; }`).
4. El gateway ya tiene CORS global (`*`), así que acepta peticiones desde otra IP.
5. Usa HTTP en ambos lados o TLS en los dos: si el frontend va por HTTPS y el
   backend por HTTP, el navegador bloquea las llamadas por *mixed content*.

Si la IP del backend cambia, basta con editar `dist/config.js` y recargar; no hay
que recompilar el bundle.

## 9. Documentación adicional

Contrato completo de endpoints, seeds, JWT y ejecución de los cuatro proyectos Java:
[EventosPRO-BackEnd / DOCUMENTACION_INTEGRACION.md](https://github.com/MFernandezDuoc/EventosPRO-BackEnd/blob/main/DOCUMENTACION_INTEGRACION.md).

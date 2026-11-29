# EventosPro â€” Frontend React (EvaluaciÃ³n Parcial 3)

SPA de React + Vite que consume la API REST del backend de microservicios a travÃ©s del
**API Gateway**. El frontend no almacena datos de negocio: todos los eventos, salones,
servicios, productos, categorÃ­as, Ã³rdenes y reportes vienen del backend.

> La Ãºnica informaciÃ³n guardada en `localStorage` es la **sesiÃ³n**: access token,
> refresh token y datos del usuario (`src/services/authStorage.js`).

---

## 1. Requisitos

- Node.js 20+ y npm.
- Backend levantado: `api-gateway` en `http://localhost:8080` y sus tres microservicios.
- Java 21 (JDK) y Maven Wrapper para el backend.

## 2. ConfiguraciÃ³n y ejecuciÃ³n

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

En EC2, `VITE_API_URL` debe apuntar a la IP pÃºblica del backend (por ejemplo
`http://IP_BACKEND:8080`). El gateway aplica CORS global.

## 3. Arquitectura de la aplicaciÃ³n

```
src/
â”œâ”€â”€ services/
â”‚   â”œâ”€â”€ api.js            # fetch + Bearer token + refresh automÃ¡tico (401)
â”‚   â””â”€â”€ authStorage.js    # ÃšNICO uso de localStorage (sesiÃ³n JWT)
â”œâ”€â”€ context/
â”‚   â”œâ”€â”€ SesionContext.jsx   # login, registro, logout, /auth/me, refresh
â”‚   â”œâ”€â”€ EventosContext.jsx  # eventos, salones, servicios, proveedores, reportes
â”‚   â””â”€â”€ TiendaContext.jsx   # productos, categorÃ­as, Ã³rdenes, usuarios, reportes
â”œâ”€â”€ pages/                # Vistas (React Router)
â”œâ”€â”€ components/           # Navbar, Footer, EstadoBadge, SalonCard
â”œâ”€â”€ data/catalogos.js     # Solo constantes de presentaciÃ³n (estados, slug de proveedor)
â””â”€â”€ utils/eventos.js      # Formato y cÃ¡lculos auxiliares de UI
```

### Flujo de datos

1. `SesionContext` envÃ­a `email` y `password` a `POST /api/auth/login` y guarda los tokens.
2. `api.js` agrega `Authorization: Bearer <accessToken>` a cada peticiÃ³n protegida.
3. Si el access token expira (401), se llama a `POST /api/auth/refresh`, se guardan los
   tokens nuevos y se reintenta la peticiÃ³n original una vez.
4. `EventosContext` y `TiendaContext` cargan los datos desde la API y actualizan el estado
   con la respuesta del servidor. El backend recalcula totales y valida reglas de negocio.
5. `RutaProtegida` en `App.jsx` verifica el rol del usuario antes de mostrar una vista.

## 4. Roles y credenciales de prueba

| Email | Password | Rol | Acceso |
|---|---|---|---|
| `admin@eventospro.cl` | `Admin123!` | ADMIN | `/admin/*`, `/proveedores`, APIs ADMIN |
| `proveedor@eventospro.cl` | `Proveedor123!` | PROVEEDOR | `/proveedores` |
| `cliente@demo.cl` | `Cliente123!` | CLIENTE | Tienda pÃºblica |

El registro pÃºblico (`/api/auth/register`) siempre crea usuarios `CLIENTE`.

## 5. Rutas principales

| Ruta | Vista | Acceso |
|---|---|---|
| `/`, `/home`, `/productos`, `/categorias`, `/ofertas` | Tienda | PÃºblico |
| `/catalogo`, `/reservar`, `/registro` | CatÃ¡logo y reservas | PÃºblico |
| `/login` | Login de la tienda | PÃºblico |
| `/checkout`, `/pago-correcto`, `/pago-error` | Compra y confirmaciÃ³n | PÃºblico |
| `/admin/login` | Login del panel | PÃºblico |
| `/admin/gestion`, `/admin/reportes`, `/admin/ordenes`, `/admin/productos`, `/admin/categorias`, `/admin/usuarios`, `/admin/dashboard`, `/admin/perfil` | Panel administrativo | ADMIN |
| `/proveedores` | CoordinaciÃ³n de proveedores | ADMIN o PROVEEDOR |

## 6. Funcionalidades

- CatÃ¡logo de salones y servicios obtenido desde `/api/eventos/salones` y `/api/eventos/servicios`.
- Reservas: el total y el estado los decide el backend; la doble reserva se valida en el
  servidor (mismo salÃ³n + fecha, ignorando eventos `Finalizado`).
- GestiÃ³n administrativa: avance de estado y anulaciÃ³n de eventos mediante REST.
- Reportes de eventos y tienda consumidos desde `/api/reportes/eventos` y `/api/reportes/tienda`.
- Portal de proveedores: confirmar/rechazar asignaciones mediante `PUT /api/proveedores/{id}/estado`.
- Checkout: crea una orden real con `POST /api/ordenes`; el ID y total mostrados son los
  devueltos por el backend.
- SesiÃ³n persistente al recargar la pÃ¡gina, con renovaciÃ³n automÃ¡tica de tokens.
- Restablecer datos de demostraciÃ³n desde el panel de reportes (`POST /api/reportes/eventos/reiniciar`).

## 7. Responsive design

El layout usa `Container`, `Row` y `Col` de React Bootstrap con breakpoints `xs/sm/md/lg/xl/xxl`;
la barra de navegaciÃ³n se colapsa bajo 992px.

## 8. DocumentaciÃ³n adicional

Contrato completo de endpoints, seeds, JWT y ejecuciÃ³n de los cuatro proyectos Java:
[EventosPRO-BackEnd / DOCUMENTACION_INTEGRACION.md](https://github.com/MFernandezDuoc/EventosPRO-BackEnd/blob/main/DOCUMENTACION_INTEGRACION.md).

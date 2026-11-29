# EventosPro ÔÇö Frontend React (Evaluaci├│n Parcial 3)

SPA de React + Vite que consume la API REST del backend de microservicios a trav├®s del
**API Gateway**. El frontend no almacena datos de negocio: todos los eventos, salones,
servicios, productos, categor├¡as, ├│rdenes y reportes vienen del backend.

> La ├║nica informaci├│n guardada en `localStorage` es la **sesi├│n**: access token,
> refresh token y datos del usuario (`src/services/authStorage.js`).

---

## 1. Requisitos

- Node.js 20+ y npm.
- Backend levantado: `api-gateway` en `http://localhost:8080` y sus tres microservicios.
- Java 21 (JDK) y Maven Wrapper para el backend.

## 2. Configuraci├│n y ejecuci├│n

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

En EC2, `VITE_API_URL` debe apuntar a la IP p├║blica del backend (por ejemplo
`http://IP_BACKEND:8080`). El gateway aplica CORS global.

## 3. Arquitectura de la aplicaci├│n

```
src/
Ôö£ÔöÇÔöÇ services/
Ôöé   Ôö£ÔöÇÔöÇ api.js            # fetch + Bearer token + refresh autom├ítico (401)
Ôöé   ÔööÔöÇÔöÇ authStorage.js    # ├ÜNICO uso de localStorage (sesi├│n JWT)
Ôö£ÔöÇÔöÇ context/
Ôöé   Ôö£ÔöÇÔöÇ SesionContext.jsx   # login, registro, logout, /auth/me, refresh
Ôöé   Ôö£ÔöÇÔöÇ EventosContext.jsx  # eventos, salones, servicios, proveedores, reportes
Ôöé   ÔööÔöÇÔöÇ TiendaContext.jsx   # productos, categor├¡as, ├│rdenes, usuarios, reportes
Ôö£ÔöÇÔöÇ pages/                # Vistas (React Router)
Ôö£ÔöÇÔöÇ components/           # Navbar, Footer, EstadoBadge, SalonCard
Ôö£ÔöÇÔöÇ data/catalogos.js     # Solo constantes de presentaci├│n (estados, slug de proveedor)
ÔööÔöÇÔöÇ utils/eventos.js      # Formato y c├ílculos auxiliares de UI
```

### Flujo de datos

1. `SesionContext` env├¡a `email` y `password` a `POST /api/auth/login` y guarda los tokens.
2. `api.js` agrega `Authorization: Bearer <accessToken>` a cada petici├│n protegida.
3. Si el access token expira (401), se llama a `POST /api/auth/refresh`, se guardan los
   tokens nuevos y se reintenta la petici├│n original una vez.
4. `EventosContext` y `TiendaContext` cargan los datos desde la API y actualizan el estado
   con la respuesta del servidor. El backend recalcula totales y valida reglas de negocio.
5. `RutaProtegida` en `App.jsx` verifica el rol del usuario antes de mostrar una vista.

## 4. Roles y credenciales de prueba

| Email | Password | Rol | Acceso |
|---|---|---|---|
| `admin@eventospro.cl` | `Admin123!` | ADMIN | `/admin/*`, `/proveedores`, APIs ADMIN |
| `proveedor@eventospro.cl` | `Proveedor123!` | PROVEEDOR | `/proveedores` |
| `cliente@demo.cl` | `Cliente123!` | CLIENTE | Tienda p├║blica |

El registro p├║blico (`/api/auth/register`) siempre crea usuarios `CLIENTE`.

## 5. Rutas principales

| Ruta | Vista | Acceso |
|---|---|---|
| `/`, `/home`, `/productos`, `/categorias`, `/ofertas` | Tienda | P├║blico |
| `/catalogo`, `/reservar`, `/registro` | Cat├ílogo y reservas | P├║blico |
| `/login` | Login de la tienda | P├║blico |
| `/checkout`, `/pago-correcto`, `/pago-error` | Compra y confirmaci├│n | P├║blico |
| `/admin/login` | Login del panel | P├║blico |
| `/admin/gestion`, `/admin/reportes`, `/admin/ordenes`, `/admin/productos`, `/admin/categorias`, `/admin/usuarios`, `/admin/dashboard`, `/admin/perfil` | Panel administrativo | ADMIN |
| `/proveedores` | Coordinaci├│n de proveedores | ADMIN o PROVEEDOR |

## 6. Funcionalidades

- Cat├ílogo de salones y servicios obtenido desde `/api/eventos/salones` y `/api/eventos/servicios`.
- Reservas: el total y el estado los decide el backend; la doble reserva se valida en el
  servidor (mismo sal├│n + fecha, ignorando eventos `Finalizado`).
- Gesti├│n administrativa: avance de estado y anulaci├│n de eventos mediante REST.
- Reportes de eventos y tienda consumidos desde `/api/reportes/eventos` y `/api/reportes/tienda`.
- Portal de proveedores: confirmar/rechazar asignaciones mediante `PUT /api/proveedores/{id}/estado`.
- Checkout: crea una orden real con `POST /api/ordenes`; el ID y total mostrados son los
  devueltos por el backend.
- Sesi├│n persistente al recargar la p├ígina, con renovaci├│n autom├ítica de tokens.
- Restablecer datos de demostraci├│n desde el panel de reportes (`POST /api/reportes/eventos/reiniciar`).

## 7. Responsive design

El layout usa `Container`, `Row` y `Col` de React Bootstrap con breakpoints `xs/sm/md/lg/xl/xxl`;
la barra de navegaci├│n se colapsa bajo 992px.

## 8. Documentaci├│n adicional

Contrato completo de endpoints, seeds, JWT y ejecuci├│n de los cuatro proyectos Java:
`../../DOCUMENTACION_INTEGRACION.md` (ra├¡z del repositorio).

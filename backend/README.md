# Backend Talleres UMG

## Requerimientos previos

- Node.js 18+
- PostgreSQL 14+

## Configuración inicial

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Define variables de entorno en `.env` (ver `.env.example`).
3. Ejecuta migraciones de Prisma:
   ```bash
   npx prisma migrate deploy
   ```
4. Inicia en modo desarrollo:
   ```bash
   npm run dev
   ```

## Scripts disponibles

- `npm run dev`: servidor en modo desarrollo.
- `npm run build`: compila TypeScript a JavaScript.
- `npm run start`: ejecuta la versión compilada.
- `npm run lint`: ejecuta ESLint.

## Estructura principal

- `src/config`: configuración de entorno, logger y Prisma.
- `src/controllers`: controladores HTTP.
- `src/middlewares`: middlewares de autenticación, validación y utilidades.
- `src/routes`: definición de rutas.
- `src/services`: lógica de negocio y acceso a datos.
- `src/validations`: esquemas Zod de validación.

## Migraciones

Para crear una nueva migración:

```bash
npx prisma migrate dev --name descripcion
```

## Documentación de API

| Endpoint                     | Método | Descripción                              |
|-----------------------------|--------|------------------------------------------|
| `/api/health`               | GET    | Comprueba estado del backend.            |
| `/api/auth/register`        | POST   | Crea cuenta y envía código de verificación. |
| `/api/auth/login`           | POST   | Autenticación, retorna tokens JWT.       |
| `/api/catalog`              | GET    | Lista talleres publicados.               |
| `/api/workshops`            | GET    | Gestión interna de talleres (auth).      |

> Para endpoints protegidos se requiere header `Authorization: Bearer <token>`.
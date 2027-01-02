# g5-library · Microservicio de Biblioteca

Micro de Biblioteca de G5 (Alejandro y Javier): libros del usuario, listas y préstamos.
Requisitos: `requirements/requirements-library.md` del repositorio `docs`.

Stack: Node.js + Express + MongoDB (mongoose). Puerto local **8000**, base de datos `buks_library`.

> **Estado:** funcionan las cinco rutas de `/books`, con Catálogo simulado. Las demás aplican la
> autenticación y los permisos, pero responden `501 NOT_IMPLEMENTED`.

## Arranque

Hace falta Node 22 o más reciente y Docker (para MongoDB).

```bash
docker compose up -d mongo
npm install
cp .env.example .env    # opcional; usa ENABLE_DEV_ENDPOINTS=true en local si necesitas /dev/events
npm run dev             # http://localhost:8000
npm test                # necesita MongoDB en marcha
```

Swagger: http://localhost:8000/api/v1/library/docs 

## Autenticación

- `Authorization: Bearer <token>`, con el JWT RS256 de Auth. Se comprueban firma, `exp`, `iss` y `aud`; el usuario es el `sub`.
- Clave pública: `JWT_PUBLIC_KEY` (producción) o, si está vacía, el JWKS de `JWT_JWKS_URL` (local).
- Con `ENV=local` o `ENV=ci` también vale `Bearer dummy-<userId>`. **En producción, `ENV=prod`.**
- Sin Docker, Auth y este micro usan el puerto 8000: cambia `PORT` en uno de los dos.
- Guía: `infrastructure/jwt-guide.md` del repositorio `docs`.

## Convenciones

- Plan (de prueba): `X-Plan: BASIC | MEDIUM | ADVANCED` (por defecto `BASIC`).
- Base `/api/v1/library`, sin barra final, JSON en camelCase.
- Paginación `?limit=20&offset=0` → `{"items", "total", "limit", "offset"}`.
- Errores `{"code", "message"}`; los de validación (400) añaden `details.fields`, con un mensaje
  por campo, salvo si el cuerpo no es un objeto JSON válido.
- Límites de cada plan: `src/config/plans.js`.

## Estructura

```
src/
  app.js, server.js   aplicación Express y arranque
  config/             variables de entorno y límites de cada plan
  routes/             definitions.js (todas las rutas) e index.js (router)
  middlewares/        autenticación (JWT) y errores
  controllers/        leen la petición y escriben la respuesta
  validators/         comprueban el cuerpo y los parámetros
  services/           reglas de negocio
  clients/            otros micros: Catálogo, simulado con data/books.json
  utils/              claves del JWT, errores, planes, paginación, eventos, ISBN, búsqueda de texto y datos mock
  models/             modelos de mongoose: Entry (libro del usuario); faltan listas y préstamos
  data/               datos de prueba de Catálogo y Autenticación
tests/
  in-process/         pruebas contra la aplicación en el mismo proceso
  out-of-process/     pruebas contra el servidor arrancado aparte
```

Para implementar una ruta: validador, servicio y controlador; añadir `handler` y su documentación en
`routes/definitions.js`, y probarla. `/books` sirve de ejemplo.

## Pendiente

- Catálogo está simulado: solo se pueden añadir los libros de `data/books.json`.
- `library.book.status_changed` solo se escribe en consola, y sus datos están por confirmar con G3.
- Al implementar préstamos y listas: no quitar un libro prestado ni su «lo tengo», y sacarlo de las listas al quitarlo.
- Los contratos de `api/v1/library/users/{userId}/...` son propuestas, sin acordar con las otras parejas.
- Importar y exportar (FREQ-023 y 024) quedan para después y no tienen ruta.
- `maxBooks` (total de libros) está descartado según la minuta del 2026-12-09: falta cambiar el límite.
- `requirements-library.md` conserva los límites antiguos.

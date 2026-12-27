# g5-library · Microservicio de Biblioteca

API dummy del micro de Biblioteca de G5 (Alejandro y Javier): libros del usuario, listas y préstamos.
Requisitos: `requirements/requirements-library.md` del repositorio `docs`.

Stack: Node.js + Express + MongoDB (mongoose). Puerto local **8000**, base de datos `buks_library`.

> **Estado: esqueleto.** Las rutas están registradas y aplican la autenticación y los permisos,
> pero responden `501 NOT_IMPLEMENTED`. Solo `/health`, `/ready`, `/openapi.json` y `/docs` funcionan del todo.

## Arranque

Hace falta Node 22 o más reciente y Docker (para MongoDB).

```bash
docker compose up -d mongo
npm install
cp .env.example .env    # opcional; usa ENABLE_DEV_ENDPOINTS=true en local si necesitas /dev/events
npm run dev             # http://localhost:8000
npm test                # no necesita MongoDB
```

Swagger: http://localhost:8000/api/v1/library/docs 

## Convenciones dummy

- Usuario: `Authorization: Bearer dummy-u_123`. Plan: `X-Plan: BASIC | MEDIUM | ADVANCED` (por defecto `BASIC`).
- Base `/api/v1/library`, sin barra final, JSON en camelCase.
- Paginación `?limit=20&offset=0`. Errores `{"code": "...", "message": "..."}`.
- Límites de cada plan: `src/config/plans.js`.

## Estructura

```
src/
  app.js, server.js   aplicación Express y arranque
  config/             variables de entorno y límites de cada plan
  routes/             definitions.js (todas las rutas) e index.js (router)
  middlewares/        autenticación dummy y errores
  utils/              errores, planes, paginación, eventos y datos mock
  models/             modelos de mongoose (por rellenar)
  data/               datos de prueba de Catálogo y Autenticación
tests/
  in-process/         pruebas contra la aplicación en el mismo proceso
  out-of-process/     pruebas contra el servidor arrancado aparte
```

Para implementar una ruta: modelo en `models/`, lógica en `services/`, añadir `handler` a la ruta en
`routes/definitions.js`, probarla y excluirla de `tests/in-process/routes.test.js`.

## Pendiente

- Los contratos de `api/v1/library/users/{userId}/...` son propuestas, sin acordar con las otras parejas.
- Importar y exportar (FREQ-023 y 024) quedan para después y no tienen ruta.
- `maxBooks` (total de libros) está descartado según la minuta del 2026-12-09: falta cambiar el límite.
- `requirements-library.md` conserva los límites antiguos.

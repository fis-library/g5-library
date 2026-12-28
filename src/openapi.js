// Documento OpenAPI generado a partir de las definiciones de rutas.
const error = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const operation = (d) => {
  const params = [...d.path.matchAll(/:(\w+)/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));
  const responses = {};
  if (d.access !== 'public') responses[401] = error('Falta el token o no es válido');
  if (d.access === 'sameUser') responses[403] = error('El token es de otro usuario');
  if (!d.handler) responses[501] = error('Pendiente de implementar');
  const pending = d.handler ? '' : ' **Pendiente de implementar** (responde 501).';
  return {
    tags: [d.tag],
    summary: d.summary,
    description: `Requisitos: ${d.requirements}.${pending}`,
    parameters: params,
    security: d.access === 'public' ? [] : [{ bearerAuth: [] }],
    responses,
  };
};

const internal = (summary) => ({
  get: { tags: ['Interna'], summary, security: [], responses: { 200: { description: 'Correcto' } } },
});

const buildOpenApi = (definitions) => {
  const paths = { '/health': internal('Liveness'), '/ready': internal('Readiness (comprueba MongoDB)') };
  paths['/ready'].get.responses[503] = error('MongoDB no responde');
  for (const d of definitions) {
    const path = d.path.replace(/:(\w+)/g, '{$1}');
    paths[path] = { ...paths[path], [d.method]: operation(d) };
  }
  return {
    openapi: '3.0.3',
    info: {
      title: 'API de Biblioteca (dummy)',
      version: '0.1.0',
      description:
        'Microservicio de Biblioteca (G5). Autenticación con el JWT de Auth (`Authorization: Bearer <token>`), ' +
        'plan con `X-Plan` (BASIC, MEDIUM, ADVANCED).',
    },
    servers: [{ url: '/api/v1/library' }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT de Auth. Fuera de producción también vale `dummy-<userId>`.',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['code', 'message'],
          properties: { code: { type: 'string' }, message: { type: 'string' } },
        },
      },
    },
  };
};

module.exports = buildOpenApi;

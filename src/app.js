const express = require('express');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const { routes, devRoutes } = require('./routes/definitions');
const buildRouter = require('./routes');
const buildOpenApi = require('./openapi');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const definitions = config.enableDevEndpoints ? [...routes, ...devRoutes] : routes;
const openapi = buildOpenApi(definitions);

const app = express();
app.use(express.json());
app.get('/api/v1/library/openapi.json', (req, res) => res.json(openapi));
app.use('/api/v1/library/docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.use('/api/v1/library', buildRouter(definitions));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
